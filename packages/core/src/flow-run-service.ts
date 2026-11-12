import { createHash, randomUUID } from 'node:crypto'
import { redactContextContent } from '@nodus/orchestration'
import type { StructuredRunPreview, StructuredRunHandle, StructuredRunDetail } from '@nodus/orchestration'
import { builtInRecipes, engineeringRecommendations, type EngineeringRecommendation, engineeringMethod, engineeringMethodSchema, composeStepTask, libraryText, flowOrder, stepUnblocked, upstreamOf, type EngineeringMethod, type FlowExecution, type FlowGraph, type FlowRun, type FlowStepMode, type FlowStepState, type LibraryPath, type Node } from '@nodus/domain'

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
  readonly fileEvidence?: (projectId: string, paths: readonly string[]) => string | null
  readonly execution?: {
    preview(projectId: string, node: Node, instruction: string, profileId: string | null, purpose: 'ANALYZE' | 'IMPLEMENT'): Promise<StructuredRunPreview>
    start(projectId: string, previewId: string, beforeDispatch: (run: { id: string; handoffId: string | null; terminalSessionId: string }) => void): Promise<StructuredRunHandle>
    detail(projectId: string, runId: string): StructuredRunDetail | null
    saveNote(projectId: string, nodeId: string, markdown: string, expectedVersion: number | null): Promise<unknown>
  }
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
  readonly qualification: 'RECORDED' | 'EXECUTED' | null
  readonly execution: FlowExecution | null
  readonly method: EngineeringMethod | null
}

const OUTPUT_LIMIT = 200_000

// Step outputs are stored with English structural labels; a pt-BR task shows them in Portuguese.
const ptLabels: ReadonlyArray<readonly [RegExp, string]> = [[/^Selected files:$/gmu, 'Arquivos selecionados:'], [/^Elements:$/gmu, 'Elementos:'], [/^Relationships:$/gmu, 'Relações:'], [/^USER: /gmu, 'Você: '], [/^ASSISTANT: /gmu, 'Assistente: ']]
const portugueseLabels = (output: string) => ptLabels.reduce((text, [pattern, label]) => text.replace(pattern, label), output)

/** Runs a Library Path like an n8n workflow: outputs flow along connections; agents wait for approval. */
export class FlowRunService {
  private reconciling = false
  constructor(private readonly d: FlowRunDependencies) {}

  /** A restarted process cannot keep owning an in-flight flow step. Never replay it. */
  reconcileRestart(projectId: string): number {
    this.reconcile(projectId)
    let recovered = 0
    for (const path of this.d.store.paths(projectId)) {
      if (!path.run || !Object.values(path.run.steps).some(step => step.status === 'RUNNING')) continue
      const now = this.d.clock(), steps = { ...path.run.steps }
      for (const [id, step] of Object.entries(steps)) if (step.status === 'RUNNING') {
        steps[id] = { ...step, status: this.d.nodes.get(id)?.type === 'TERMINAL' ? 'WAITING_APPROVAL' : 'NEEDS_INPUT', interrupted: true, updatedAt: now, ...(step.execution ? { execution: { ...step.execution, status: 'INTERRUPTED', failure: 'INTERRUPTED' } } : {}) }; recovered++
      }
      this.save(path, { ...path.run, steps, updatedAt: now })
    }
    return recovered
  }

  state(projectId: string, pathId: string): { readonly startedAt: string | null; readonly recommendations: readonly EngineeringRecommendation[]; readonly steps: readonly FlowStepView[]; readonly edges: ReadonlyArray<{ readonly id: string; readonly source: string; readonly target: string }> } {
    this.reconcile(projectId)
    const path = this.path(projectId, pathId), graph = this.graph(path), steps = path.run?.steps ?? {}, evidence = new Map<string, string | null>()
    return {
      startedAt: path.run?.startedAt ?? null,
      recommendations: engineeringRecommendations({ objective: path.objective ?? '', originId: path.originBlueprintId, completedExecution: Object.values(steps).some(step => step.execution?.purpose === 'IMPLEMENT' && step.execution.status === 'COMPLETED'), changedFiles: Object.values(steps).flatMap(step => step.execution?.purpose === 'IMPLEMENT' && step.execution.status === 'COMPLETED' ? step.execution.changedFiles ?? [] : []), existingBlueprintIds: this.d.store.paths(projectId).flatMap(other => other.id !== pathId && other.originBlueprintId ? [other.originBlueprintId] : []) }),
      edges: path.connectionIds.flatMap(id => { const edge = this.d.connections.get(id); return edge && graph.nodeIds.includes(edge.sourceNodeId) && graph.nodeIds.includes(edge.targetNodeId) ? [{ id, source: edge.sourceNodeId, target: edge.targetNodeId }] : [] }),
      steps: flowOrder(graph).map(nodeId => {
        const node = this.node(projectId, nodeId), state = path.run?.steps[nodeId]
        return { nodeId, title: this.title(node), type: node.type, mode: this.mode(node), status: state?.status ?? 'PENDING', output: state?.output ?? null, inputs: upstreamOf(graph, nodeId), template: this.template(projectId, node), interrupted: state?.interrupted ?? false, qualification: state?.qualification ?? (state?.status === 'DONE' ? 'RECORDED' : null), execution: state?.execution ?? null, method: this.method(node), stale: Boolean(state?.status === 'DONE' && this.mode(node) !== 'AUTO' && (!state.basis || state.basis !== this.basis(projectId, graph, steps, nodeId, evidence))) }
      }),
    }
  }

  /** Recomputes every step that reads the Canvas and advances as far as the flow can go without the user. */
  run(projectId: string, pathId: string) {
    const path = this.path(projectId, pathId), graph = this.graph(path), now = this.d.clock()
    const steps: Record<string, FlowStepState> = { ...(path.run?.steps ?? {}) }
    for (const nodeId of flowOrder(graph)) {
      const current = steps[nodeId], node = this.node(projectId, nodeId), mode = this.mode(node)
      if (current?.execution && ['STARTING', 'RUNNING'].includes(current.execution.status)) continue
      if (current?.status === 'SKIPPED') continue
      if (!stepUnblocked(graph, steps, nodeId)) {
        if (mode === 'AUTO' || !current || current.status !== 'DONE') steps[nodeId] = { ...current, status: 'PENDING', output: mode === 'AUTO' ? null : current?.output ?? null, updatedAt: now }
        continue
      }
      if (mode === 'AUTO') {
        const output = this.read(projectId, node)
        // An untouched template is not an output: it counts only once the user edits it or keeps it on purpose.
        const unconfirmed = output !== null && this.template(projectId, node) && current?.status !== 'DONE'
        steps[nodeId] = { ...current, status: output && !unconfirmed ? 'DONE' : 'NEEDS_INPUT', output: unconfirmed ? null : output, updatedAt: now, qualification: 'RECORDED' }
      } else if (!current || (current.status !== 'DONE' && current.status !== 'RUNNING')) {
        steps[nodeId] = { ...current, status: mode === 'APPROVAL' ? 'WAITING_APPROVAL' : 'NEEDS_INPUT', output: null, updatedAt: now }
      }
    }
    this.save(path, { startedAt: path.run?.startedAt ?? now, updatedAt: now, steps })
    return this.state(projectId, pathId)
  }

  /** Approving builds the agent task from every upstream output; the step is then RUNNING until completed. */
  approve(projectId: string, pathId: string, nodeId: string, locale: Locale = 'en'): { readonly task: string; readonly agentSessionId: string | null; readonly executorId: string | null } {
    return this.plan(projectId, pathId, nodeId, locale, 'IMPLEMENT', true)
  }

  private plan(projectId: string, pathId: string, nodeId: string, locale: Locale, purpose: 'ANALYZE' | 'IMPLEMENT', record: boolean) {
    const path = this.path(projectId, pathId), graph = this.graph(path), steps = path.run?.steps ?? {}
    this.assertIdle(path)
    if (!graph.nodeIds.includes(nodeId)) throw new Error('FLOW_UNKNOWN_STEP')
    if (purpose === 'IMPLEMENT' && steps[nodeId]?.status !== 'WAITING_APPROVAL') throw new Error('FLOW_NOT_WAITING: This step is not waiting for approval')
    if (purpose === 'IMPLEMENT' && !stepUnblocked(graph, steps, nodeId)) throw new Error('FLOW_BLOCKED: Finish the previous steps first')
    const node = this.node(projectId, nodeId)
    const recipe = builtInRecipes.find(item => item.id === node.configuration['recipeId'])
    // An agent needs the whole chain that led here (rules, findings, decision), not only the last step.
    const ancestors = new Set<string>(), queue = upstreamOf(graph, nodeId)
    while (queue.length) { const id = queue.shift()!; if (!ancestors.has(id)) { ancestors.add(id); queue.push(...upstreamOf(graph, id)) } }
    if (purpose === 'ANALYZE') ancestors.add(nodeId)
    const inputs = flowOrder(graph).filter(id => ancestors.has(id)).flatMap(source => {
      const sourceNode = this.node(projectId, source)
      const output = this.mode(sourceNode) === 'AUTO' ? this.read(projectId, sourceNode) : steps[source]?.output
      return output ? [{ nodeId: source, title: libraryText(this.title(this.node(projectId, source)), locale), output: locale === 'pt-BR' ? portugueseLabels(output) : output }] : []
    })
    // The execution recipe's guidance describes the Canvas UI, not the work; the step title is the goal.
    const method = this.method(node)
    const guidance = [purpose === 'ANALYZE' ? (locale === 'pt-BR' ? 'Faça uma análise de engenharia somente leitura desta etapa. Examine evidências atuais, explicite hipóteses e lacunas, compare alternativas e entregue uma recomendação com critérios verificáveis. Não edite arquivos, não execute correções e não declare verificação que não ocorreu. O resultado será revisado pela pessoa antes de ser usado.' : 'Perform a read-only engineering analysis of this step. Examine current evidence, state assumptions and gaps, compare options and deliver a recommendation with verifiable criteria. Do not edit files, implement changes, or claim checks that were not performed. A person will review the result before using it.') : '', method ? [method.question[locale], method.delivery[locale], method.acceptance[locale]].join('\n\n') : '', recipe && recipe.id !== 'execution' ? libraryText(recipe.guidance, locale) : ''].filter(Boolean).join('\n\n')
    const task = redactContextContent(composeStepTask({ title: libraryText(this.title(node), locale), guidance: libraryText(guidance, locale), objective: path.objective }, inputs.map(input => ({ nodeId: input.nodeId, title: redactContextContent(input.title).content, output: redactContextContent(input.output).content })), locale)).content
    const now = this.d.clock()
    const basis = this.basis(projectId, graph, steps, nodeId, undefined, purpose === 'ANALYZE')
    if (record) this.save(path, { ...path.run!, updatedAt: now, steps: { ...steps, [nodeId]: { status: 'RUNNING', output: null, updatedAt: now, ...(basis ? { basis } : {}) } } })
    const session = node.configuration['agentSessionId'], executor = node.configuration['executorId']
    return { task, basis, agentSessionId: typeof session === 'string' ? session : null, executorId: typeof executor === 'string' ? executor : null }
  }

  /** Records what a step delivered (agent result, pasted text) and lets the flow continue. */
  complete(projectId: string, pathId: string, nodeId: string, output: string) {
    const path = this.path(projectId, pathId), status = path.run?.steps[nodeId]?.status
    this.assertIdle(path)
    if (status !== 'RUNNING' && status !== 'NEEDS_INPUT' && status !== 'WAITING_APPROVAL') throw new Error('FLOW_NOT_ACTIVE: This step cannot be completed now')
    // Completing a note step without text keeps the note as written (e.g. its template).
    const node = this.node(projectId, nodeId), text = output.trim() || (node.type === 'NOTE' ? this.read(projectId, node) ?? '' : '')
    if (!text) throw new Error('FLOW_EMPTY_OUTPUT: Describe what this step delivered')
    const now = this.d.clock()
    const fingerprint = path.run!.steps[nodeId]?.basis ?? this.basis(projectId, this.graph(path), path.run!.steps, nodeId)
    const basis = this.mode(node) === 'AUTO' || !fingerprint ? {} : { basis: fingerprint }
    this.save(path, { ...path.run!, updatedAt: now, steps: { ...path.run!.steps, [nodeId]: { ...path.run!.steps[nodeId], status: 'DONE', output: text.slice(0, OUTPUT_LIMIT), updatedAt: now, qualification: 'RECORDED', ...basis } } })
    return this.run(projectId, pathId)
  }

  /** Opens a completed step again, with every step after it, so the flow redoes them from current inputs. */
  reopen(projectId: string, pathId: string, nodeId: string) {
    const path = this.path(projectId, pathId), graph = this.graph(path), now = this.d.clock()
    this.assertIdle(path)
    if (!graph.nodeIds.includes(nodeId)) throw new Error('FLOW_UNKNOWN_STEP: Step not found in this flow')
    const reset = new Set<string>([nodeId]), queue = [nodeId]
    while (queue.length) { const id = queue.shift()!; for (const edge of graph.edges) if (edge.source === id && !reset.has(edge.target)) { reset.add(edge.target); queue.push(edge.target) } }
    const steps = Object.fromEntries(Object.entries(path.run?.steps ?? {}).filter(([id]) => !reset.has(id)))
    this.save(path, { startedAt: path.run?.startedAt ?? now, updatedAt: now, steps })
    return this.run(projectId, pathId)
  }

  skip(projectId: string, pathId: string, nodeId: string) {
    const path = this.path(projectId, pathId), now = this.d.clock()
    this.assertIdle(path)
    if (!this.graph(path).nodeIds.includes(nodeId)) throw new Error('FLOW_UNKNOWN_STEP: Step not found in this flow')
    const run: FlowRun = path.run ?? { startedAt: now, updatedAt: now, steps: {} }
    this.save(path, { ...run, updatedAt: now, steps: { ...run.steps, [nodeId]: { status: 'SKIPPED', output: null, updatedAt: now } } })
    return this.run(projectId, pathId)
  }

  reset(projectId: string, pathId: string) {
    const path = this.path(projectId, pathId)
    this.assertIdle(path)
    const rest: LibraryPath = { ...path, updatedAt: this.d.clock() }
    delete (rest as { run?: unknown }).run
    this.d.store.savePath(rest)
    return this.state(projectId, pathId)
  }

  async previewExecution(projectId: string, pathId: string, nodeId: string, profileId: string | null, locale: Locale, purpose: 'ANALYZE' | 'IMPLEMENT') {
    if (!this.d.execution) throw new Error('FLOW_EXECUTION_UNAVAILABLE')
    const plan = this.plan(projectId, pathId, nodeId, locale, purpose, false)
    const preview = await this.d.execution.preview(projectId, this.node(projectId, nodeId), plan.task, profileId, purpose)
    const path = this.path(projectId, pathId)
    this.assertIdle(path)
    if (plan.basis !== this.basis(projectId, this.graph(path), path.run?.steps ?? {}, nodeId, undefined, purpose === 'ANALYZE')) throw new Error('FLOW_INPUT_CHANGED')
    const now = this.d.clock(), previous = path.run?.steps[nodeId]
    const execution: FlowExecution = { attemptId: randomUUID(), previewId: preview.previewId, profileId: preview.executionConfig.profileId, purpose, status: 'PREPARED', inputBasis: plan.basis, expiresAt: preview.expiresAt, noteVersion: this.d.notes.getByNode(projectId, nodeId)?.version ?? null }
    this.save(path, { startedAt: path.run?.startedAt ?? now, updatedAt: now, steps: { ...path.run?.steps, [nodeId]: { status: previous?.status ?? 'NEEDS_INPUT', output: previous?.output ?? null, ...previous, updatedAt: now, execution } } })
    return preview
  }

  async startExecution(projectId: string, pathId: string, nodeId: string, previewId: string): Promise<StructuredRunHandle> {
    if (!this.d.execution) throw new Error('FLOW_EXECUTION_UNAVAILABLE')
    const path = this.path(projectId, pathId), step = path.run?.steps[nodeId], attempt = step?.execution
    this.assertIdle(path)
    if (!attempt || attempt.status !== 'PREPARED' || attempt.previewId !== previewId) throw new Error('FLOW_PREVIEW_CHANGED')
    const assertCurrent = () => {
      const current = this.path(projectId, pathId)
      if (current.run?.steps[nodeId]?.execution?.attemptId !== attempt.attemptId) throw new Error('FLOW_PREVIEW_CHANGED')
      if (Date.parse(attempt.expiresAt) <= Date.parse(this.d.clock())) throw new Error('FLOW_PREVIEW_EXPIRED')
      const basis = this.basis(projectId, this.graph(current), current.run!.steps, nodeId, undefined, attempt.purpose === 'ANALYZE')
      if (basis !== attempt.inputBasis || basis === null) throw new Error('FLOW_INPUT_CHANGED')
      return current
    }
    assertCurrent()
    this.save(path, { ...path.run!, updatedAt: this.d.clock(), steps: { ...path.run!.steps, [nodeId]: { ...step!, status: 'RUNNING', interrupted: false, updatedAt: this.d.clock(), execution: { ...attempt, status: 'STARTING' } } } })
    try {
      const handle = await this.d.execution.start(projectId, previewId, run => {
        const current = assertCurrent(), state = current.run!.steps[nodeId]!
        this.save(current, { ...current.run!, updatedAt: this.d.clock(), steps: { ...current.run!.steps, [nodeId]: { ...state, execution: { ...attempt, status: 'RUNNING', runId: run.id, ...(run.handoffId ? { handoffId: run.handoffId } : {}), terminalSessionId: run.terminalSessionId } } } })
      })
      const current = this.path(projectId, pathId), state = current.run!.steps[nodeId]!
      if (state.execution?.attemptId === attempt.attemptId && state.execution.status === 'STARTING') this.save(current, { ...current.run!, steps: { ...current.run!.steps, [nodeId]: { ...state, execution: { ...attempt, status: 'RUNNING', ...handle } } } })
      this.reconcile(projectId)
      return handle
    } catch (error) {
      const current = this.path(projectId, pathId), state = current.run!.steps[nodeId]!
      if (state.execution?.attemptId === attempt.attemptId && ['STARTING', 'RUNNING'].includes(state.execution.status)) this.save(current, { ...current.run!, updatedAt: this.d.clock(), steps: { ...current.run!.steps, [nodeId]: { ...state, status: attempt.purpose === 'IMPLEMENT' ? 'WAITING_APPROVAL' : 'NEEDS_INPUT', execution: { ...state.execution, status: 'FAILED', failure: 'START_FAILED' } } } })
      throw error
    }
  }

  /** Result ownership lives here; event delivery, UI polling and restart all use this same reconciliation. */
  reconcile(projectId: string): void {
    if (this.reconciling || !this.d.execution) return
    this.reconciling = true
    try {
      for (const path of this.d.store.paths(projectId)) {
        if (!path.run) continue
        let changed = false
        const steps = { ...path.run.steps }
        for (const [nodeId, step] of Object.entries(steps)) {
          const attempt = step.execution
          if (!attempt?.runId || !['STARTING', 'RUNNING'].includes(attempt.status)) continue
          const detail = this.d.execution.detail(projectId, attempt.runId)
          if (!detail?.result || !['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(detail.run.status)) continue
          const success = detail.run.status === 'COMPLETED'
          const output = redactContextContent([detail.agentResponse?.text ?? '', `Run: ${detail.run.id}\nStatus: ${detail.run.status}\nExit code: ${detail.result.exitCode ?? '?'}`, detail.result.changedFiles.length ? `Changed files:\n${detail.result.changedFiles.map(file => `- ${file}`).join('\n')}` : ''].filter(Boolean).join('\n\n')).content.slice(0, OUTPUT_LIMIT)
          const execution: FlowExecution = { ...attempt, changedFiles: detail.result.changedFiles.slice(0, 1000).map(file => file.slice(0, 4096)), status: success ? 'COMPLETED' : detail.run.status === 'INTERRUPTED' ? 'INTERRUPTED' : 'FAILED', output, ...(!success ? { failure: detail.run.status === 'INTERRUPTED' ? 'INTERRUPTED' : 'RUN_FAILED' } as const : {}) }
          steps[nodeId] = { ...step, status: success && attempt.purpose === 'IMPLEMENT' ? 'DONE' : attempt.purpose === 'IMPLEMENT' ? 'WAITING_APPROVAL' : 'NEEDS_INPUT', output: success && attempt.purpose === 'IMPLEMENT' ? output : step.output, qualification: success && attempt.purpose === 'IMPLEMENT' ? 'EXECUTED' : 'RECORDED', ...(attempt.inputBasis ? { basis: attempt.inputBasis } : {}), execution, interrupted: detail.run.status === 'INTERRUPTED', updatedAt: this.d.clock() }
          changed = true
        }
        if (changed) { this.save(path, { ...path.run, steps, updatedAt: this.d.clock() }); this.run(projectId, path.id) }
      }
    } finally { this.reconciling = false }
  }

  async applyAnalysis(projectId: string, pathId: string, nodeId: string): Promise<void> {
    const path = this.path(projectId, pathId), execution = path.run?.steps[nodeId]?.execution
    this.assertIdle(path)
    if (!this.d.execution || this.node(projectId, nodeId).type !== 'NOTE' || execution?.purpose !== 'ANALYZE' || execution.status !== 'COMPLETED' || !execution.output) throw new Error('FLOW_ANALYSIS_UNAVAILABLE')
    const basis = this.basis(projectId, this.graph(path), path.run!.steps, nodeId, undefined, true)
    if (!basis || basis !== execution.inputBasis) throw new Error('FLOW_INPUT_CHANGED')
    await this.d.execution.saveNote(projectId, nodeId, execution.output, execution.noteVersion ?? null)
    this.run(projectId, pathId)
  }

  private assertIdle(path: LibraryPath) {
    if (Object.values(path.run?.steps ?? {}).some(step => step.execution && ['STARTING', 'RUNNING'].includes(step.execution.status))) throw new Error('FLOW_EXECUTION_ACTIVE')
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
  private basis(projectId: string, graph: FlowGraph & { readonly objective?: string }, steps: Readonly<Record<string, FlowStepState>>, nodeId: string, evidence = new Map<string, string | null>(), includeSelf = false): string | null {
    const ancestors = new Set<string>(), queue = upstreamOf(graph, nodeId)
    while (queue.length) { const id = queue.shift()!; if (!ancestors.has(id)) { ancestors.add(id); queue.push(...upstreamOf(graph, id)) } }
    if (includeSelf) ancestors.add(nodeId)
    const target = this.node(projectId, nodeId)
    const hash = createHash('sha256').update('flow-evidence-v2\0').update(JSON.stringify({ objective: graph.objective, target: target.configuration })).update('\0')
    for (const id of flowOrder(graph).filter(item => ancestors.has(item))) {
      const node = this.node(projectId, id), state = steps[id]
      if (node.type === 'FILES' && state?.status !== 'SKIPPED') {
        if (!evidence.has(id)) evidence.set(id, this.d.fileEvidence?.(projectId, this.d.selections.list(projectId, id).map(item => item.path)) ?? null)
        const fingerprint = evidence.get(id)
        if (!fingerprint) return null
        hash.update(fingerprint).update('\0')
      }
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
  private method(node: Node): EngineeringMethod | null {
    const retained = engineeringMethodSchema.safeParse(node.configuration['engineeringMethod'])
    return retained.success ? retained.data : engineeringMethod(String(node.configuration['originBlueprintId'] ?? ''), this.title(node), String(node.configuration['recipeId'] ?? ''))
  }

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

  private graph(path: LibraryPath): FlowGraph & { readonly objective?: string } {
    const edges = path.connectionIds.flatMap(id => {
      const edge = this.d.connections.get(id)
      return edge && path.nodeIds.includes(edge.sourceNodeId) && path.nodeIds.includes(edge.targetNodeId) ? [{ source: edge.sourceNodeId, target: edge.targetNodeId }] : []
    })
    return { nodeIds: path.nodeIds.filter(id => this.d.nodes.get(id)), edges, ...(path.objective !== undefined ? { objective: path.objective } : {}) }
  }

  private save(path: LibraryPath, run: FlowRun) { this.d.store.savePath({ ...path, run, updatedAt: run.updatedAt }) }
}
