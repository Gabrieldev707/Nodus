import { useState } from 'react'
import type { ContextItemType } from '@nodus/domain'
import { useEditor, useEditorSlice } from './EditorContext.js'
import { canConnect, deleteConnection, saveConnection } from './connection-actions.js'

const policies: readonly [ContextItemType, string][] = [['USER_INSTRUCTION', 'Instruction'], ['CONVERSATION_SELECTION', 'Selected messages and decisions'], ['NOTE', 'Notes'], ['FILE', 'File content'], ['FILE_REFERENCE', 'File references'], ['GIT_STATUS', 'Git status'], ['GIT_DIFF', 'Git diff'], ['RUN_RESULT', 'Previous results'], ['DIAGRAM_EXPORT', 'Diagram']]

export function NodeConnections({ projectId, nodeId, flush }: { projectId: string; nodeId: string; flush: () => Promise<void> }) {
  const editor = useEditor(); const nodes = useEditorSlice(state => state.nodes); const edges = useEditorSlice(state => state.edges); const editing = useEditorSlice(state => state.mode === 'EDIT')
  const [target, setTarget] = useState(''); const [pending, setPending] = useState(false); const [error, setError] = useState('')
  const targets = nodes.filter(node => node.type === 'nodus' && canConnect(editor, nodeId, node.id))
  const value = targets.some(node => node.id === target) ? target : targets[0]?.id ?? ''
  return <section className="connection-inspector" aria-label="Node connections"><h3>Connections</h3>
    {edges.filter(edge => edge.source === nodeId || edge.target === nodeId).map(edge => <button key={edge.id} type="button" onClick={() => editor.selectInspector(edge.id)}>Inspect {edge.source === nodeId ? 'outgoing connection to' : 'incoming connection from'} {nodes.find(node => node.id === (edge.source === nodeId ? edge.target : edge.source))?.data.title ?? 'Node'}</button>)}
    <label>Destination<select aria-label="Connection destination" disabled={!editing || pending} value={value} onChange={event => setTarget(event.target.value)}><option value="" disabled>Choose destination</option>{targets.map(node => <option value={node.id} key={node.id}>{node.data.title} · {node.id.slice(0, 8)}</option>)}</select></label>
    <button type="button" disabled={!editing || !value || pending} onClick={() => { setPending(true); setError(''); void saveConnection(editor, projectId, nodeId, value, flush).catch(cause => setError(cause instanceof Error ? cause.message : 'Connection failed')).finally(() => setPending(false)) }}>Connect destination</button>
    {!editing ? <p>Switch to Edit to change connections.</p> : null}{error ? <p role="alert">{error}</p> : null}
  </section>
}

export function ConnectionSettings({ projectId, edgeId }: { projectId: string; edgeId: string }) {
  const editor = useEditor(); const edge = useEditorSlice(state => state.edges.find(edge => edge.id === edgeId)); const editing = useEditorSlice(state => state.mode === 'EDIT')
  const connection = edge?.data?.connection
  const [routing, setRouting] = useState(() => String(connection?.contextPolicy['routing'] ?? 'SMOOTH'))
  const [eligible, setEligible] = useState<ContextItemType[]>(() => Array.isArray(connection?.contextPolicy['eligibleContextTypes']) ? connection.contextPolicy['eligibleContextTypes'] as ContextItemType[] : policies.map(([type]) => type))
  const [pending, setPending] = useState(false); const [message, setMessage] = useState('')
  if (!edge || !connection) return <p>Connection is unavailable.</p>
  const save = async () => {
    setPending(true); setMessage('')
    try {
      const updated = await window.nodus!.canvas.updateConnection({ projectId, connectionId: edgeId, routing: routing as 'SMOOTH' | 'STRAIGHT' | 'STEP', eligibleContextTypes: eligible })
      editor.updateEdge({ ...edge, data: { state: updated.state, direction: updated.direction, connection: updated } }); setMessage('Connection saved locally.')
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Connection save failed') }
    finally { setPending(false) }
  }
  const remove = async () => {
    setPending(true); setMessage('')
    try { await deleteConnection(editor, projectId, edgeId) }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Connection deletion failed') }
    finally { setPending(false) }
  }
  return <section className="connection-inspector" aria-label="Connection settings"><p>{connection.capabilities.join(' / ')} · {connection.state.toLowerCase()}</p><p>Direction: {connection.direction.toLowerCase()}</p>
    <fieldset disabled={!editing || pending}><legend>Routing and context policy</legend><label>Routing<select aria-label="Connection routing" value={routing} onChange={event => setRouting(event.target.value)}><option value="SMOOTH">Smooth</option><option value="STRAIGHT">Straight</option><option value="STEP">Step</option></select></label>
    {policies.map(([type, label]) => <label className="canvas-toggle" key={type}><input type="checkbox" checked={eligible.includes(type)} onChange={event => setEligible(prior => event.target.checked ? [...prior, type] : prior.filter(item => item !== type))} />{label}</label>)}
    <button type="button" onClick={() => void save()}>Save connection</button><button type="button" onClick={() => void remove()}>Delete connection</button></fieldset><p>Eligibility only. Review the actual saved context in Handoff Preview before creating a local Handoff. No automatic dispatch.</p><button type="button" onClick={() => editor.selectInspector(connection.sourceNodeId)}>Open source and Handoff Preview</button>{message ? <p role="status">{message}</p> : null}</section>
}
