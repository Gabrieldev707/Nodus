import type { Node } from '@nodus/domain'
import { useEffect, useState } from 'react'

export function ContextHandoff({ projectId, nodeId }: { readonly projectId: string; readonly nodeId: string }) {
  const [destinations, setDestinations] = useState<readonly Node[]>([])
  const [destination, setDestination] = useState('')
  const [instruction, setInstruction] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['context']['createHandoff']>> | null>(null)
  useEffect(() => {
    if (!window.nodus) return
    void window.nodus.canvas.snapshot(projectId).then((snapshot) => {
      const ids = new Set(snapshot.connections.flatMap((connection) => {
        if (!connection.capabilities.includes('HANDOFF') || connection.contextPolicy['explicit'] !== true) return []
        if (connection.sourceNodeId === nodeId && connection.direction !== 'REVERSE') return [connection.targetNodeId]
        if (connection.targetNodeId === nodeId && connection.direction !== 'FORWARD') return [connection.sourceNodeId]
        return []
      }))
      const targets = snapshot.nodes.filter((node) => ids.has(node.id))
      setDestinations(targets); setDestination(targets[0]?.id ?? '')
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Connections unavailable'))
  }, [nodeId, projectId])
  const create = async () => {
    if (!window.nodus || pending) return
    setPending(true); setError(null)
    try {
      setResult(await window.nodus.context.createHandoff({ projectId, nodeId, destinationNodeId: destination, instruction }))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Handoff could not be created') }
    finally { setPending(false) }
  }
  return <section className="context-handoff" aria-label="Context Handoff">
    <h3>Handoff</h3>
    <p className="inspector-hint">Capture saved context only. Nothing is sent or executed.</p>
    {destinations.length ? <>
      <label className="field-label">Destination<select value={destination} onChange={(event) => setDestination(event.target.value)}>
        {destinations.map((node) => <option key={node.id} value={node.id}>{node.type.toLowerCase()} · {node.id.slice(0, 8)}</option>)}
      </select></label>
      <label className="field-label">Instruction<textarea aria-label="Handoff instruction" value={instruction} onChange={(event) => setInstruction(event.target.value)} /></label>
      <button className="inspector-primary" disabled={pending || !instruction.trim()} onClick={() => void create()} type="button">{pending ? 'Capturing' : 'Create local Handoff'}</button>
    </> : <p className="inspector-hint">Connect this node to a destination to prepare a Handoff.</p>}
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    {result ? <div className="handoff-receipt" role="status">
      <strong>Local snapshot ready · {result.snapshot.items.length} items</strong>
      <code>{result.handoff.id}</code>
      <details><summary>Inspect captured context</summary><pre>{result.snapshot.serialization}</pre></details>
    </div> : null}
  </section>
}
