import { createHash } from 'node:crypto'
import { redactContextContent } from '@nodus/orchestration'
import { builtInRecipes, composeStepTask, libraryText, flowOrder, stepUnblocked, upstreamOf, type FlowGraph, type FlowRun, type FlowStepMode, type FlowStepState, type LibraryPath, type Node } from '@nodus/domain'

type Locale = 'en' | 'pt-BR'

export interface FlowRunDependencies {
  readonly store: { path(id: string): LibraryPath | null; paths(projectId: string): LibraryPath[]; savePath(value: LibraryPath): void }
  readonly nodes: { get(id: string): Node | null }
  readonly connections: { get(id: string): { readonly sourceNodeId: string; readonly targetNodeId: string } | null }
  readonly notes: { getByNode(projectId: string, nodeId: string): { readonly markdown: string; readonly version?: number } | null }
  readonly diagrams: { getByNode(projectId: string, nodeId: string): { readonly elements: ReadonlyArray<{ readonly id: string; readonly label: string; readonly kind: string }>; readonly edges: ReadonlyArray<{ readonly sourceId: string; readonly targetId: string; readonly label: string }> } | null }
  readonly selections: { list(projectId: string, nodeId: string): ReadonlyArray<{ readonly path: string }> }
  readonly conversations: {
    selected(projectId: string, nodeId: string): string | null
    messages(id: string, before?: number, limit?: number): { readonly messages: ReadonlyArray<{ readonly role: string; readonly text: string }> }
  }
  readonly clock: () => string
}

export interface FlowStepView {
  readonly nodeId: string
  readonly title: string
  readonly type: Node['type']
  readonly mode: FlowStepMode
  readonly status: FlowStepState['status']
  readonly output: string | null
  readonly inputs: readonly string[]
  /** A note still holding the text the flow was created with: it waits for the user to edit it or keep it as is. */
  readonly template: boolean
  /** Done, but something a previous step delivered has changed since: its result may no longer hold. */
  readonly stale: boolean
  readonly interrupted: boolean
}

const OUTPUT_LIMIT = 200_000

// Step outputs are stored with English structural labels; a pt-BR task shows them in Portuguese.
const ptLabels: ReadonlyArray<readonly [RegExp, string]> = [[/^Selected files:$/gmu, 'Arquivos selecionados:'], [/^Elements:$/gmu, 'Elementos:'], [/^Relationships:$/gmu, 'Relações:'], [/^USER: /gmu, 'Você: '], [/^ASSISTANT: /gmu, 'Assistente: ']]
const portugueseLabels = (output: string) => ptLabels.reduce((text, [pattern, label]) => text.replace(pattern, label), output)

/** Runs a Library Path like an n8n workflow: outputs flow along connections; agents wait for approval. */
export class FlowRunService {
  constructor(private readonly d: FlowRunDependencies) {}

  /** A restarted process cannot keep owning an in-flight flow step. Never replay it. */
  reconcileRestart(projectId: string): number {
    let recovered = 0
    for (const path of this.d.store.paths(projectId)) {
      if (!path.run || !Object.values(path.run.steps).some(step => step.status === 'RUNNING')) continue
      const now = this.d.clock(), steps = { ...path.run.steps }
      for (const [id, step] of Object.entries(steps)) if (step.status === 'RUNNING') {
        steps[id] = { ...step, status: 'WAITING_APPROVAL', interrupted: true, updatedAt: now }; recovered++
      }
      this.save(path, { ...path.run, steps, updatedAt: now })
    }
    return recovered
  }

  state(projectId: string, pathId: string): { readonly startedAt: string | null; readonly steps: readonly FlowStepView[]; readonly edges: ReadonlyArray<{ readonly id: string; readonly source: string; readonly target: string }> } {
    const path = this.path(projectId, pathId), graph = this.graph(path), steps = path.run?.steps ?? {}
    return {
      startedAt: path.run?.startedAt ?? null,
      edges: path.connectionIds.flatMap(id => { const edge = this.d.connections.get(id); return edge && graph.nodeIds.includes(edge.sourceNodeId) && graph.nodeIds.includes(edge.targetNodeId) ? [{ id, source: edge.sourceNodeId, target: edge.targetNodeId }] : [] }),
      steps: flowOrder(graph).map(nodeId => {
        const node = this.node(projectId, nodeId), state = path.run?.steps[nodeId]
        return { nodeId, title: this.title(node), type: node.type, mode: this.mode(node), status: state?.status ?? 'PENDING', output: state?.output ?? null, inputs: upstreamOf(graph, nodeId), template: this.template(projectId, node), interrupted: state?.interrupted ?? false, stale: Boolean(state?.status === 'DONE' && state.basis && state.basis !== this.basis(projectId, graph, steps, nodeId)) }
      }),
    }
  }

  /** Recomputes every step that reads the Canvas and advances as far as the flow can go without the user. */
  run(projectId: string, pathId: string) {
    const path = this.path(projectId, pathId), graph = this.graph(path), now = this.d.clock()
    const steps: Record<string, FlowStepState> = { ...(path.run?.steps ?? {}) }
    for (const nodeId of flowOrder(graph)) {
      const current = steps[nodeId], node = this.node(projectId, nodeId), mode = this.mode(node)
      if (current?.status === 'SKIPPED') continue
      if (!stepUnblocked(graph, steps, nodeId)) {
        if (mode === 'AUTO' || !current || current.status !== 'DONE') steps[nodeId] = { status: 'PENDING', output: mode === 'AUTO' ? null : current?.output ?? null, updatedAt: now }
        continue
      }
      if (mode === 'AUTO') {
        const output = this.read(projectId, node)
        // An untouched template is not an output: it counts only once the user edits it or keeps it on purpose.
        const unconfirmed = output !== null && this.template(projectId, node) && current?.status !== 'DONE'
        steps[nodeId] = { status: output && !unconfirmed ? 'DONE' : 'NEEDS_INPUT', output: unconfirmed ? null : output, updatedAt: now }
      } else if (!current || (current.status !== 'DONE' && current.status !== 'RUNNING')) {
        steps[nodeId] = { status: mode === 'APPROVAL' ? 'WAITING_APPROVAL' : 'NEEDS_INPUT', output: null, updatedAt: now }
      }
    }
    this.save(path, { startedAt: path.run?.startedAt ?? now, updatedAt: now, steps })
    return this.state(projectId, pathId)
  }

  /** Approving builds the agent task from every upstream output; the step is then RUNNING until completed. */
  approve(projectId: string, pathId: string, nodeId: string, locale: Locale = 'en'): { readonly task: string; readonly agentSessionId: string | null; readonly executorId: string | null } {
    const path = this.path(projectId, pathId), graph = this.graph(path), steps = path.run?.steps ?? {}
    if (steps[nodeId]?.status !== 'WAITING_APPROVAL') throw new Error('FLOW_NOT_WAITING: This step is not waiting for approval')
    if (!stepUnblocked(graph, steps, nodeId)) throw new Error('FLOW_BLOCKED: Finish the previous steps first')
    const node = this.node(projectId, nodeId)
    const recipe = builtInRecipes.find(item => item.id === node.configuration['recipeId'])
    // An agent needs the whole chain that led here (rules, findings, decision), not only the last step.
    const ancestors = new Set<string>(), queue = upstreamOf(graph, nodeId)
    while (queue.length) { const id = queue.shift()!; if (!ancestors.has(id)) { ancestors.add(id); queue.push(...upstreamOf(graph, id)) } }
    const inputs = flowOrder(graph).filter(id => ancestors.has(id)).flatMap(source => {
      const output = steps[source]?.output
      return output ? [{ title: libraryText(this.title(this.node(projectId, source)), locale), output: locale === 'pt-BR' ? portugueseLabels(output) : output }] : []
    })
    // The execution recipe's guidance describes the Canvas UI, not the work; the step title is the goal.
    const guidance = recipe && recipe.id !== 'execution' ? recipe.guidance : ''
    const task = redactContextContent(composeStepTask({ title: libraryText(this.title(node), locale), guidance: libraryText(guidance, locale), objective: path.objective }, inputs.map(input => ({ title: redactContextContent(input.title).content, output: redactContextContent(input.output).content })), locale)).content
    const now = this.d.clock()
    this.save(path, { ...path.run!, updatedAt: now, steps: { ...steps, [nodeId]: { status: 'RUNNING', output: null, updatedAt: now } } })
    const session = node.configuration['agentSessionId'], executor = node.configuration['executorId']
    return { task, agentSessionId: typeof session === 'string' ? session : null, executorId: typeof executor === 'string' ? executor : null }
  }

  /** Records what a step delivered (agent result, pasted text) and lets the flow continue. */
  complete(projectId: string, pathId: string, nodeId: string, output: string) {
    const path = this.path(projectId, pathId), status = path.run?.steps[nodeId]?.status
    if (status !== 'RUNNING' && status !== 'NEEDS_INPUT' && status !== 'WAITING_APPROVAL') throw new Error('FLOW_NOT_ACTIVE: This step cannot be completed now')
    // Completing a note step without text keeps the note as written (e.g. its template).
    const node = this.node(projectId, nodeId), text = output.trim() || (node.type === 'NOTE' ? this.read(projectId, node) ?? '' : '')
    if (!text) throw new Error('FLOW_EMPTY_OUTPUT: Describe what this step delivered')
    const now = this.d.clock()
    const basis = this.mode(node) === 'AUTO' ? {} : { basis: this.basis(projectId, this.graph(path), path.run!.steps, nodeId) }
    this.save(path, { ...path.run!, updatedAt: now, steps: { ...path.run!.steps, [nodeId]: { status: 'DONE', output: text.slice(0, OUTPUT_LIMIT), updatedAt: now, ...basis } } })
    return this.run(projectId, pathId)
  }

  /** Opens a completed step again, with every step after it, so the flow redoes them from current inputs. */
  reopen(projectId: string, pathId: string, nodeId: string) {
    const path = this.path(projectId, pathId), graph = this.graph(path), now = this.d.clock()
    if (!graph.nodeIds.includes(nodeId)) throw new Error('FLOW_UNKNOWN_STEP: Step not found in this flow')
    const reset = new Set<string>([nodeId]), queue = [nodeId]
    while (queue.length) { const id = queue.shift()!; for (const edge of graph.edges) if (edge.source === id && !reset.has(edge.target)) { reset.add(edge.target); queue.push(edge.target) } }
    const steps = Object.fromEntries(Object.entries(path.run?.steps ?? {}).filter(([id]) => !reset.has(id)))
    this.save(path, { startedAt: path.run?.startedAt ?? now, updatedAt: now, steps })
    return this.run(projectId, pathId)
  }

  skip(projectId: string, pathId: string, nodeId: string) {
    const path = this.path(projectId, pathId), now = this.d.clock()
    if (!this.graph(path).nodeIds.includes(nodeId)) throw new Error('FLOW_UNKNOWN_STEP: Step not found in this flow')
    const run: FlowRun = path.run ?? { startedAt: now, updatedAt: now, steps: {} }
    this.save(path, { ...run, updatedAt: now, steps: { ...run.steps, [nodeId]: { status: 'SKIPPED', output: null, updatedAt: now } } })
    return this.run(projectId, pathId)
  }

  reset(projectId: string, pathId: string) {
    const path = this.path(projectId, pathId)
    const rest: LibraryPath = { ...path, updatedAt: this.d.clock() }
    delete (rest as { run?: unknown }).run
    this.d.store.savePath(rest)
    return this.state(projectId, pathId)
  }

  private read(projectId: string, node: Node): string | null {
    if (node.type === 'NOTE') return this.d.notes.getByNode(projectId, node.id)?.markdown.trim() || null
    if (node.type === 'FILES') {
      const files = this.d.selections.list(projectId, node.id).map(item => `- ${item.path}`)
      return files.length ? `Selected files:\n${files.join('\n')}` : null
    }
    if (node.type === 'DIAGRAM') {
      const diagram = this.d.diagrams.getByNode(projectId, node.id)
      if (!diagram?.elements.length) return null
      const label = new Map(diagram.elements.map(element => [element.id, element.label || element.kind]))
      return ['Elements:', ...diagram.elements.map(element => `- ${element.label || element.kind}`), ...(diagram.edges.length ? ['Relationships:', ...diagram.edges.map(edge => `- ${label.get(edge.sourceId) ?? '?'} -> ${label.get(edge.targetId) ?? '?'}${edge.label ? ` (${edge.label})` : ''}`)] : [])].join('\n')
    }
    if (node.type === 'CONVERSATION') {
      const id = this.d.conversations.selected(projectId, node.id)
      const messages = id ? this.d.conversations.messages(id, undefined, 20).messages : []
      return messages.length ? messages.map(message => `${message.role}: ${message.text}`).join('\n\n') : null
    }
    return null
  }

  /** Fingerprint of everything before a step, reading Canvas-backed steps live so an edit shows up without a rerun. */
  private basis(projectId: string, graph: FlowGraph, steps: Readonly<Record<string, FlowStepState>>, nodeId: string): string {
    const ancestors = new Set<string>(), queue = upstreamOf(graph, nodeId)
    while (queue.length) { const id = queue.shift()!; if (!ancestors.has(id)) { ancestors.add(id); queue.push(...upstreamOf(graph, id)) } }
    const hash = createHash('sha256')
    for (const id of flowOrder(graph).filter(item => ancestors.has(item))) {
      const node = this.node(projectId, id), state = steps[id]
      hash.update(id).update('\0').update(state?.status === 'SKIPPED' ? '' : this.mode(node) === 'AUTO' ? this.read(projectId, node) ?? '' : state?.output ?? '').update('\0')
    }
    return hash.digest('hex')
  }

  private template(projectId: string, node: Node): boolean {
    if (node.type !== 'NOTE') return false
    const note = this.d.notes.getByNode(projectId, node.id)
    return Boolean(note?.markdown.trim()) && note?.version === 1
  }

  private mode(node: Node): FlowStepMode {
    if (node.type === 'TERMINAL' && (node.configuration['canvasAgentKind'] === 'CLI' || node.configuration['recipeId'] === 'execution')) return 'APPROVAL'
    if (node.type === 'NOTE' || node.type === 'FILES' || node.type === 'DIAGRAM' || node.type === 'CONVERSATION') return 'AUTO'
    return 'MANUAL'
  }

  private title(node: Node): string { return String(node.configuration['title'] ?? node.type) }

  private path(projectId: string, pathId: string): LibraryPath {
    const path = this.d.store.path(pathId)
    if (!path || path.projectId !== projectId) throw new Error('FLOW_NOT_FOUND: Flow not found in this project')
    return path
  }

  private node(projectId: string, id: string): Node {
    const node = this.d.nodes.get(id)
    if (!node || node.projectId !== projectId) throw new Error('FLOW_MISSING_STEP: A step of this flow was removed from the Canvas')
    return node
  }

  private graph(path: LibraryPath): FlowGraph {
    const edges = path.connectionIds.flatMap(id => {
      const edge = this.d.connections.get(id)
      return edge && path.nodeIds.includes(edge.sourceNodeId) && path.nodeIds.includes(edge.targetNodeId) ? [{ source: edge.sourceNodeId, target: edge.targetNodeId }] : []
    })
    return { nodeIds: path.nodeIds.filter(id => this.d.nodes.get(id)), edges }
  }

  private save(path: LibraryPath, run: FlowRun) { this.d.store.savePath({ ...path, run, updatedAt: run.updatedAt }) }
}
