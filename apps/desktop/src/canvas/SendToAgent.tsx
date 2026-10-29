import { Button } from '../appearance/Button.js'
import { t, useLocale, enumLabel } from '../i18n/i18n.js'
import type { Handoff, Source } from '@nodus/domain'
import { useEffect, useRef, useState } from 'react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { userMessage } from '../i18n/user-message.js'

/** Local command UI. Remote provider content has no access to this boundary. */
export function SendToAgent({ projectId, nodeId, providerId, selectedText, instruction: initialInstruction, onClose, onPrepared, sourceIds = [] }: { projectId: string; nodeId: string; providerId: string; selectedText: string; instruction: string; onClose: () => void; onPrepared?: (handoff: Handoff) => void; sourceIds?: readonly string[] }) {
  useLocale()

  const [sources, setSources] = useState<readonly Source[]>([]), [selected, setSelected] = useState<string[]>([...sourceIds]), [instruction, setInstruction] = useState(initialInstruction)
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null), guard = useRef(false)
  useEffect(() => { let active = true; void window.nodus!.context.listSources(projectId).then(value => { if (active) setSources(value) }).catch(() => { if (active) setError(t("ui.sources_could_not_be_loaded_76c01d")) }); return () => { active = false } }, [projectId])
  const prepare = async () => {
    if (guard.current || !instruction.trim()) return
    guard.current = true; setPending(true); setError(null)
    try {
      const result = await window.nodus!.conversation.propose({ projectId, nodeId, providerId: ['chatgpt', 'claude', 'gemini'].includes(providerId) ? providerId : 'manual', instruction, selectedText, sourceIds: selected })
      if (onPrepared) onPrepared(result.handoff)
      else window.dispatchEvent(new CustomEvent('nodus:execute-request', { detail: { projectId, source: { kind: 'HANDOFF', id: result.handoff.id }, instruction: result.handoff.instruction, label: t("ui.conversation_handoff_value_21a89e", { value0: result.handoff.id.slice(0, 8) }) } }))
      onClose()
    } catch (cause) { guard.current = false; setError(cause instanceof Error ? userMessage(cause) : t("ui.handoff_could_not_be_compiled_nothing_was_executed_53c17e")) }
    finally { setPending(false) }
  }
  return <NavigationDialog critical size="M" family="execution" title={t("uc.reviewExecute")} onClose={() => { if (!pending) onClose() }}><p>{t("ui.creates_an_immutable_local_handoff_from_this_excerpt_and_the_969761")}</p><label>{t("ui.instruction_112f3c")}<textarea placeholder={t('placeholder.SendToAgent_25_0')} aria-label={t("ui.agent_instruction_29d636")} value={instruction} disabled={pending} onChange={event => setInstruction(event.target.value)} /></label><details><summary>{t("ui.conversation_excerpt_explicit_selection_d377cd")}</summary><pre tabIndex={0}>{selectedText}</pre></details><fieldset><legend>{t("ui.include_sources_aa7be1")}</legend>{sources.map(source => <label key={source.id}><input type="checkbox" checked={selected.includes(source.id)} disabled={pending} onChange={event => setSelected(event.target.checked ? [...selected, source.id] : selected.filter(id => id !== source.id))} />{enumLabel(source.type)} · {source.locator.path ?? source.locator.url ?? (typeof source.locator.runId === 'string' ? source.locator.runId.slice(0, 8) : source.id.slice(0, 8))}</label>)}{!sources.length ? <p>{t("ui.no_additional_sources_the_explicit_excerpt_is_sufficient_4f6e05")}</p> : null}</fieldset><p>{t("ui.other_conversations_unchosen_sources_and_external_accounts_a_566a1d")}</p><Button variant="primary" type="button" disabled={pending || !instruction.trim()} onClick={() => void prepare()}>{pending ? t("ui.compiling_f255af") : t("ui.prepare_handoff_600b74")}</Button><Button variant="ghost" type="button" disabled={pending} onClick={onClose}>{t("ui.cancel_19766e")}</Button>{error ? <p role="alert">{error}</p> : null}</NavigationDialog>
}
