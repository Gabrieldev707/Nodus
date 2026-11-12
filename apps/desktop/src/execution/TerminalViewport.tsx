import { useEffect, useRef, useState } from 'react'
import type { Terminal } from '@xterm/xterm'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import '@xterm/xterm/css/xterm.css'
import './terminal-viewport.css'

type Output = { sequence: number; data: string }
export function TerminalViewport({ projectId, nodeId, sessionId, live, readSnapshot, onError, label }: {
  projectId: string; nodeId: string | null; sessionId: string; live: boolean
  readSnapshot: () => Promise<{ scrollback: string | null; sequence?: number }>
  onError: (error: string) => void; label: string
}) {
  useLocale()
  const tabNavigation = useRef(false), [tabMovesFocus, setTabMovesFocus] = useState(false)
  const toggleTabNavigation = () => { tabNavigation.current = !tabNavigation.current; setTabMovesFocus(tabNavigation.current) }
  const host = useRef<HTMLDivElement>(null), instance = useRef<Terminal | null>(null), latest = useRef({ live, readSnapshot, onError })
  latest.current = { live, readSnapshot, onError }
  useEffect(() => { instance.current?.textarea?.setAttribute('aria-label', label) }, [label])
  useEffect(() => { if (instance.current) { instance.current.options.disableStdin = !live; instance.current.options.cursorBlink = live } }, [live])
  useEffect(() => {
    let disposed = false, attached = false, ready = false, cursor = 0, frame = 0
    let cleanup = () => {}
    const buffered: Output[] = [], api = window.nodus!, scope = { projectId, nodeId, sessionId }, subscription = { ...scope, subscriptionId: crypto.randomUUID() }
    const fail = (error: unknown) => { if (!disposed) latest.current.onError(error instanceof Error ? userMessage(error) : String(error)) }
    const consume = (event: Output) => { if (event.sequence <= cursor) return; cursor = event.sequence; instance.current?.write(event.data) }
    const unsubscribe = api.terminal.onOutput(event => { if (disposed || event.sessionId !== sessionId || event.subscriptionId !== subscription.subscriptionId) return; if (ready) consume(event); else buffered.push(event) })
    void (async () => {
      const { Terminal } = await import('@xterm/xterm')
      if (disposed || !host.current) return
      if (latest.current.live) { await api.terminal.attach(subscription); attached = true }
      const snapshot = await latest.current.readSnapshot()
      if (disposed || !host.current) { if (attached) { attached = false; await api.terminal.detach(subscription) } return }
      const appearance = () => {
        const style = getComputedStyle(host.current!), light = document.documentElement.dataset.theme === 'light'
        return { background: style.getPropertyValue('--background').trim() || '#ffffff', foreground: style.getPropertyValue('--text').trim() || '#171717', cursor: style.getPropertyValue('--text').trim(), selectionBackground: style.getPropertyValue('--selected').trim(), ...(light ? { black:'#171717',brightBlack:'#666666',red:'#b02e35',brightRed:'#a41c23',green:'#28753e',brightGreen:'#227037',yellow:'#805610',brightYellow:'#805610',blue:'#30649c',brightBlue:'#245a91',magenta:'#76529e',brightMagenta:'#76529e',cyan:'#166d77',brightCyan:'#166d77',white:'#525252',brightWhite:'#171717' } : {}) }
      }
      const term = new Terminal({ disableStdin: !latest.current.live, cursorBlink: latest.current.live, fontFamily: getComputedStyle(host.current).getPropertyValue('--font-mono').trim(), fontSize: 13, lineHeight: 1.2, scrollback: 10000, theme: appearance() })
      instance.current = term; term.open(host.current)
      term.textarea?.setAttribute('aria-label', label)
      // Keep shell completion available, with an explicit escape from xterm's Tab capture.
      term.attachCustomKeyEventHandler(event => {
        if (event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey && event.key.toLowerCase() === 'm') {
          if (event.type === 'keydown') { event.preventDefault(); toggleTabNavigation() }
          return false
        }
        return !(event.key === 'Tab' && (tabNavigation.current || !latest.current.live))
      })
      let replaying = true
      const fit = () => {
        // xterm parses writes asynchronously: resizing mid-replay would lay the history out at the wrong size.
        if (replaying || !host.current || disposed || host.current.closest('[inert]')) return
        const screen = host.current.querySelector<HTMLElement>('.xterm-screen'), width = screen?.offsetWidth ?? 0, height = screen?.offsetHeight ?? 0
        if (!width || !height || !host.current.clientWidth || !host.current.clientHeight) return
        const columns = Math.max(20, Math.min(240, Math.floor((host.current.clientWidth - 18) / (width / term.cols))))
        const rows = Math.max(4, Math.min(80, Math.floor(host.current.clientHeight / (height / term.rows))))
        if (columns === term.cols && rows === term.rows) return
        term.resize(columns, rows)
        if (latest.current.live) void api.terminal.resize({ ...scope, columns, rows }).catch(fail)
      }
      const scheduleFit = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(fit) }
      const input = term.onData(data => { if (latest.current.live) void api.terminal.write({ ...scope, data }).catch(fail) })
      const resize = new ResizeObserver(scheduleFit); resize.observe(host.current)
      const theme = new MutationObserver(() => { term.options.theme = appearance(); term.options.fontFamily = getComputedStyle(host.current!).getPropertyValue('--font-mono').trim(); scheduleFit() })
      theme.observe(document.documentElement, { attributes: true, attributeFilter: ['style','data-theme','data-mono-font'] })
      cleanup = () => { ready = false; cancelAnimationFrame(frame); resize.disconnect(); theme.disconnect(); input.dispose(); term.dispose(); instance.current = null }
      cursor = snapshot.sequence ?? 0
      // Register output first, attach, then read the authoritative cursor. Never replay a byte twice.
      // Windows ConPTY repaints with absolute cursor positions for the current size, and each resize is recorded as
      // ESC[8;rows;cols t. Replaying everything at xterm's default 80×24 scrambles the text, so each stretch of history
      // is written at the size it was drawn for; fit() reflows to the panel once the replay is done.
      const history = snapshot.scrollback ?? '', sizes = [...history.matchAll(new RegExp(String.raw`\u001b\[8;(\d{1,3});(\d{1,3})t`, 'gu'))]
      const sizeOf = (match: RegExpMatchArray) => [Math.max(20, Math.min(240, Number(match[2]))), Math.max(4, Math.min(80, Number(match[1])))] as const
      if (sizes[0]) term.resize(...sizeOf(sizes[0]))
      let offset = 0
      for (const match of sizes) {
        await new Promise<void>(resolve => term.write(history.slice(offset, match.index), resolve))
        if (disposed) return
        term.resize(...sizeOf(match)); offset = match.index + match[0].length
      }
      await new Promise<void>(resolve => term.write(history.slice(offset), resolve))
      if (disposed) return
      replaying = false
      for (const event of buffered.splice(0)) consume(event)
      ready = true; scheduleFit()
      void document.fonts.ready.then(() => { if (!disposed) scheduleFit() })
      if (document.hasFocus() && (document.activeElement === document.body || host.current.contains(document.activeElement))) term.focus()
    })().catch(fail)
    return () => { disposed = true; unsubscribe(); cleanup(); if (attached) { attached = false; void api.terminal.detach(subscription).catch(() => undefined) } }
  }, [projectId, nodeId, sessionId])
  return <div className="terminal-viewport nodrag nopan nowheel" data-canvas-keyboard-owner onKeyDown={event => event.stopPropagation()}>
    <Button variant="ghost" className="terminal-tab-navigation" type="button" aria-pressed={tabMovesFocus} onClick={toggleTabNavigation}>{t('terminal.tabNavigation')} · Ctrl+M</Button>
    <div className="terminal-viewport__screen" aria-label={label} ref={host} onPointerDown={event => { event.stopPropagation(); instance.current?.focus() }} />
  </div>
}

import { userMessage } from '../i18n/user-message.js'
