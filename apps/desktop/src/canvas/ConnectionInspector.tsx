import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { useState } from 'react'
import type { ContextItemType } from '@nodus/domain'
import { useEditor, useEditorSlice } from './EditorContext.js'
import { canConnect, deleteConnection, saveConnection } from './connection-actions.js'
import { userMessage } from '../i18n/user-message.js'

const policies: readonly [ContextItemType, string][] = [['USER_INSTRUCTION', 'Instruction'], ['CONVERSATION_SELECTION', 'Selected messages and decisions'], ['NOTE', 'Notes'], ['FILE', 'File content'], ['FILE_REFERENCE', 'File references'], ['GIT_STATUS', 'Git status'], ['GIT_DIFF', 'Git diff'], ['RUN_RESULT', 'Previous results'], ['DIAGRAM_EXPORT', 'Diagram']]

export function NodeConnections({ projectId, nodeId, flush }: { projectId: string; nodeId: string; flush: () => Promise<void> }) {
  useLocale()

  const editor = useEditor(); const nodes = useEditorSlice(state => state.nodes); const edges = useEditorSlice(state => state.edges); const editing = useEditorSlice(state => state.mode === 'EDIT')
  const [target, setTarget] = useState(''); const [pending, setPending] = useState(false); const [error, setError] = useState('')
  const targets = nodes.filter(node => node.type === 'nodus' && canConnect(editor, nodeId, node.id))
  const value = targets.some(node => node.id === target) ? target : targets[0]?.id ?? ''
  return <section className="connection-inspector" aria-label={t("ui.node_connections_b79c27")}><h3>{t("ui.connections_dc2731")}</h3>
    {edges.filter(edge => edge.source === nodeId || edge.target === nodeId).map(edge => <Button variant="secondary" key={edge.id} type="button" onClick={() => editor.selectInspector(edge.id)}>{t("ui.inspect_e0723a")}{' '}{edge.source === nodeId ? t("ui.outgoing_connection_to_88a28e") : t("ui.incoming_connection_from_a7a5c0")} {nodes.find(node => node.id === (edge.source === nodeId ? edge.target : edge.source))?.data.title ?? 'Node'}</Button>)}
    <label>{t("ui.destination_293d40")}<select aria-label={t("ui.connection_destination_08d694")} disabled={!editing || pending} value={value} onChange={event => setTarget(event.target.value)}><option value="" disabled>{t("ui.choose_destination_5853e2")}</option>{targets.map(node => <option value={node.id} key={node.id}>{node.data.title} · {node.id.slice(0, 8)}</option>)}</select></label>
    <Button variant="secondary" actionIcon="connect" type="button" disabled={!editing || !value || pending} onClick={() => { setPending(true); setError(''); void saveConnection(editor, projectId, nodeId, value, flush).catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.connection_failed_596c52"))).finally(() => setPending(false)) }}>{t("ui.connect_destination_485bcc")}</Button>
    {!editing ? <p>{t("ui.switch_to_edit_to_change_connections_acfc6d")}</p> : null}{error ? <p role="alert">{error}</p> : null}
  </section>
}

export function ConnectionSettings({ projectId, edgeId }: { projectId: string; edgeId: string }) {
  useLocale()

  const editor = useEditor(); const edge = useEditorSlice(state => state.edges.find(edge => edge.id === edgeId)); const editing = useEditorSlice(state => state.mode === 'EDIT')
  const connection = edge?.data?.connection
  const [routing, setRouting] = useState(() => String(connection?.contextPolicy['routing'] ?? 'SMOOTH'))
  const [eligible, setEligible] = useState<ContextItemType[]>(() => Array.isArray(connection?.contextPolicy['eligibleContextTypes']) ? connection.contextPolicy['eligibleContextTypes'] as ContextItemType[] : policies.map(([type]) => type))
  const [pending, setPending] = useState(false); const [message, setMessage] = useState('')
  if (!edge || !connection) return <p>{t("ui.connection_is_unavailable_23d61f")}</p>
  const save = async () => {
    setPending(true); setMessage('')
    try {
      const updated = await window.nodus!.canvas.updateConnection({ projectId, connectionId: edgeId, routing: routing as 'SMOOTH' | 'STRAIGHT' | 'STEP', eligibleContextTypes: eligible })
      editor.updateEdge({ ...edge, data: { state: updated.state, direction: updated.direction, connection: updated } }); setMessage('Connection saved locally.')
    } catch (cause) { setMessage(cause instanceof Error ? userMessage(cause) : t("ui.connection_save_failed_41b6ae")) }
    finally { setPending(false) }
  }
  const remove = async () => {
    setPending(true); setMessage('')
    try { await deleteConnection(editor, projectId, edgeId) }
    catch (cause) { setMessage(cause instanceof Error ? userMessage(cause) : t("ui.connection_deletion_failed_a753ba")) }
    finally { setPending(false) }
  }
  return <section className="connection-inspector" aria-label={t("ui.connection_settings_b4ddb3")}><p>{connection.capabilities.join(' / ')} · {connection.state.toLowerCase()}</p><p>{t("ui.direction_value_95c259", { value0: connection.direction.toLowerCase() })}</p>
    <fieldset disabled={!editing || pending}><legend>{t("ui.routing_and_context_policy_fd2bfd")}</legend><label>{t("ui.routing_bcba69")}<select aria-label={t("ui.connection_routing_94dfdf")} value={routing} onChange={event => setRouting(event.target.value)}><option value="SMOOTH">{t("ui.smooth_da5193")}</option><option value="STRAIGHT">{t("ui.straight_dc8130")}</option><option value="STEP">{t("ui.step_8e6a6c")}</option></select></label>
    {policies.map(([type, label]) => <label className="canvas-toggle" key={type}><input type="checkbox" checked={eligible.includes(type)} onChange={event => setEligible(prior => event.target.checked ? [...prior, type] : prior.filter(item => item !== type))} />{label}</label>)}
    <Button variant="primary" actionIcon="save" type="button" onClick={() => void save()}>{t("ui.save_connection_df24ef")}</Button><Button variant="destructive" actionIcon="remove" type="button" onClick={() => void remove()}>{t("ui.delete_connection_e96065")}</Button></fieldset><p>{t("ui.eligibility_only_review_the_actual_saved_context_in_handoff__6ead0e")}</p><Button variant="ghost" type="button" onClick={() => editor.selectInspector(connection.sourceNodeId)}>{t("ui.open_source_and_handoff_preview_497964")}</Button>{message ? <p role="status">{message}</p> : null}</section>
}
