import { t } from '../i18n/i18n.js'
import { useEffect, useRef, useState } from 'react'
import type { NavigationCommand, NavigationPreferences, NavigationSnapshot, SessionRestore, SessionVisual, WorkSession } from '@nodus/domain'
import { SessionMutations } from './session-mutations.js'
import { SessionFlushers } from './session-flushers.js'

const api = () => {
  if (!window.nodus?.navigation) throw new Error('Reopen Nodus to load Navigation & Continuity. Save any active work first.')
  return window.nodus.navigation
}
export function useNavigation() {
  const [snapshot, setSnapshot] = useState<NavigationSnapshot | null>(null)
  const [current, setCurrent] = useState<SessionRestore | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const currentRef = useRef<SessionRestore | null>(null)
  const visual = useRef<SessionVisual | null>(null)
  const revision = useRef(0); const persisted = useRef(0)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const switching = useRef(false)
  const closing = useRef(false)
  const transitionDone = useRef<Promise<void>>(Promise.resolve())
  const mutations = useRef(new SessionMutations())
  const flushers = useRef(new SessionFlushers())
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const initialization = useRef<Promise<{ snapshot: NavigationSnapshot; restored: SessionRestore | null }> | null>(null)
  const adopt = (restored: SessionRestore | null) => {
    currentRef.current = restored; visual.current = restored?.session.visual ?? null; revision.current = 0; persisted.current = 0; setCurrent(restored)
  }
  useEffect(() => {
    let disposed = false
    initialization.current ??= (async () => {
      const initial = await api().snapshot()
      const selectedId = initial.preferences.activeSessionId ?? initial.sessions[0]?.id
      let restored: SessionRestore | null = null
      if (selectedId) restored = await api().command({ type: 'RESTORE', id: selectedId }) as SessionRestore
      else if (initial.projects[0]) { const created = await api().command({ type: 'CREATE', projectId: initial.projects[0].id }) as WorkSession; restored = await api().command({ type: 'RESTORE', id: created.id }) as SessionRestore }
      return { snapshot: await api().snapshot(), restored }
    })()
    void initialization.current.then(result => { if (!disposed) { setSnapshot(result.snapshot); adopt(result.restored) } }).catch(() => { if (!disposed) setError(window.nodus?.navigation ? 'Navigation could not be loaded. Reopen Nodus to retry; no work was replaced.' : 'Reopen Nodus to load Navigation & Continuity. Save any active work first.') })
    return () => { disposed = true }
  }, [])
  const serialize = <T,>(action: () => Promise<T>): Promise<T> => {
    const pending = queue.current.then(action, action)
    queue.current = pending.catch(() => undefined)
    return pending
  }
  const flush = () => {
    // An explicit durability boundary supersedes the queued debounce. A stale
    // timer must not split a Canvas gesture that starts after this checkpoint.
    if (timer.current) { clearTimeout(timer.current); timer.current = null }
    return serialize(async () => {
    await flushers.current.drain()
    await mutations.current.drain()
    const state = currentRef.current; const captured = visual.current; const rev = revision.current
    if (!state || !captured || rev === persisted.current) return
    try {
      const saved = await api().command({ type: 'SAVE', input: { id: state.session.id, expectedVersion: state.session.version, visual: captured } }) as WorkSession
      if (currentRef.current?.session.id === saved.id) { currentRef.current = { ...state, session: saved }; persisted.current = rev; setCurrent(currentRef.current) }
      setError(null)
    } catch { setError(t("ui.session_could_not_be_saved_your_draft_stays_open_switching_i_b7c47b")); throw new Error('Session persistence failed') }
    })
  }
  const changeVisual = (patch: Partial<SessionVisual>) => {
    if (!visual.current) return
    visual.current = { ...visual.current, ...patch }; revision.current++
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void flush().catch(() => undefined) }, 400)
  }
  const flushRef = useRef(flush)
  flushRef.current = flush
  useEffect(() => {
    const unsubscribe = window.nodus?.navigation?.onFlush(async () => {
      closing.current = true; document.documentElement.inert = true
      if (timer.current) clearTimeout(timer.current)
      // A past startup failure must not veto closing after successful recovery.
      // Current durable work, not that rejected promise, decides the close result.
      await initialization.current?.catch(() => undefined)
      await transitionDone.current
      do { await flushRef.current() } while (revision.current !== persisted.current)
    }, () => { closing.current = false; document.documentElement.inert = false; setError(t("ui.closing_was_cancelled_because_persistence_did_not_finish_you_b92ee0")) })
    return () => { unsubscribe?.(); if (timer.current) clearTimeout(timer.current) }
  }, [])
  const transition = async (command: NavigationCommand) => {
    if (switching.current || closing.current) return false
    switching.current = true; setBusy(true)
    let finish!: () => void
    transitionDone.current = new Promise<void>(done => { finish = done })
    try {
      // Drain edits that arrive while the previous save is in flight.
      do { await flush() } while (revision.current !== persisted.current)
      const result = await api().command(command)
      if ('session' in result) adopt(result)
      else if ('visual' in result) {
        if (command.type === 'CREATE') adopt(await api().command({ type: 'RESTORE', id: result.id }) as SessionRestore)
        else if (currentRef.current?.session.id === result.id) { currentRef.current = { ...currentRef.current, session: result }; setCurrent(currentRef.current) }
      } else if (command.type === 'HIDE_PROJECT' && currentRef.current?.session.projectId === command.id) adopt(null)
      setSnapshot(await api().snapshot()); setError(null); return true
    } catch (cause) { setError(cause instanceof Error && cause.message === 'Session persistence failed' ? t("ui.session_could_not_be_saved_switching_was_cancelled_retry_sav_48629f") : t("ui.navigation_change_could_not_be_saved_your_current_work_remai_164e06")); return false }
    finally { switching.current = false; setBusy(false); finish() }
  }
  const selectProject = async (projectId: string) => {
    return transition({ type: 'OPEN_PROJECT', projectId })
  }
  const preferences = (patch: Partial<NavigationPreferences>) => transition({ type: 'PREFERENCES', patch })
  return { snapshot, current, busy, error, transition, selectProject, preferences, flush, changeVisual, visual, getSessionId: () => currentRef.current?.session.id ?? null, beginMutation: () => mutations.current.begin(), registerFlush: (flush: () => Promise<void>) => flushers.current.register(flush) }
}
