import { canvasAgentBindingSchema, type AgentSession, type Node, type NativeProviderStatus } from '@nodus/domain'

/** Binds existing primitives to a local session. Creation never dispatches work. */
export class CanvasAgentBindingService {
  private readonly pending = new Set<string>()
  constructor(private readonly d: {
    node(id: string): Node | null
    liveShell(projectId: string, nodeId: string): boolean
    createSession(projectId: string, profileId: string): Promise<AgentSession>
    apiStatus(projectId: string, nodeId: string): readonly NativeProviderStatus[]
    createConversation(projectId: string, nodeId: string, provider: 'OPENAI' | 'ANTHROPIC' | 'GEMINI'): void
    configure(node: Node, patch: Readonly<Record<string, unknown>>): void
  }) {}
  async bind(input: unknown): Promise<Node> {
    const value = canvasAgentBindingSchema.parse(input)
    if (this.pending.has(value.nodeId)) throw Error('Agent creation is already pending')
    this.pending.add(value.nodeId)
    try {
      const node = this.d.node(value.nodeId)
      if (!node || node.projectId !== value.projectId || node.type !== (value.kind === 'CLI' ? 'TERMINAL' : 'CONVERSATION')) throw Error('Agent block not found in project')
      if (node.configuration['canvasAgentKind']) throw Error('This block already has an agent')
      if (value.kind === 'CLI') {
        if (this.d.liveShell(value.projectId, value.nodeId)) throw Error('A running Shell cannot be replaced by an agent')
        const session = await this.d.createSession(value.projectId, value.profileId)
        if (session.projectId !== value.projectId) throw Error('Agent session scope mismatch')
        const current = this.d.node(value.nodeId)
        if (!current || current.projectId !== value.projectId || current.configuration['canvasAgentKind']) throw Error('Agent block changed during creation')
        this.d.configure(current, { canvasAgentKind: 'CLI', agentSessionId: session.id, executorId: session.configuration.executorId, canvasAgentSetup: false, title: current.configuration['canvasAgentSetup']===true ? current.configuration['title'] : session.agentType === 'CODEX' ? 'Codex' : 'Claude Code' })
      } else {
        const status = this.d.apiStatus(value.projectId, value.nodeId).find(item => item.provider === value.provider)
        if (!status?.model || !status.credentialConfigured || !status.secureStorageAvailable) throw Error('Configure this API provider and protected key first')
        this.d.createConversation(value.projectId, value.nodeId, value.provider)
        this.d.configure(node, { canvasAgentKind: 'API', title: 'API · ' + (value.provider === 'ANTHROPIC' ? 'Claude' : value.provider === 'GEMINI' ? 'Gemini' : 'OpenAI'), apiProvider: value.provider })
      }
      return this.d.node(value.nodeId)!
    } finally { this.pending.delete(value.nodeId) }
  }
}
