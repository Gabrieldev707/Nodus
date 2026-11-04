import type { AgentSession, TerminalSession } from '@nodus/domain'
import type { ProcessCommand, ProcessManager } from '@nodus/terminal-runtime'

/** An interactive CLI is a separately authorized PTY, never a structured Run. */
export class InteractiveAgentTerminals {
  private readonly sessions = new Map<string, string>()
  private readonly pending = new Map<string, { cancelled: boolean; promise: Promise<string>; approvalId: string | undefined }>()
  constructor(private readonly d: {
    requireAgent(projectId: string, agentId: string): AgentSession
    launch(agent: AgentSession): Promise<ProcessCommand>
    authorize(projectId: string, agentId: string, approvalId?: string): Promise<void>
    cancelPermission(projectId: string, agentId: string): Promise<void>
    terminals: Pick<ProcessManager, 'spawn'|'listLive'|'terminate'>
    persist(session: TerminalSession, agent: AgentSession): void
  }) {}
  snapshot(projectId: string, agentId: string): { sessionId: string | null; starting: boolean } {
    this.d.requireAgent(projectId, agentId)
    return { sessionId: this.sessions.get(agentId) ?? null, starting: this.pending.has(agentId) }
  }
  start(projectId: string, agentId: string, approvalId?: string): Promise<string> {
    const agent = this.d.requireAgent(projectId, agentId)
    const pending = this.pending.get(agentId)
    if (pending) return pending.approvalId === approvalId ? pending.promise : Promise.reject(new Error('This agent is already waiting for another approval'))
    const current = this.sessions.get(agentId)
    if (current && this.d.terminals.listLive().some(session => session.id === current)) return Promise.resolve(current)
    if (agent.activeRunId || agent.reservationId) return Promise.reject(new Error('Stop the active task before opening the interactive CLI'))
    const record = { cancelled: false, promise: Promise.resolve(''), approvalId }
    const check = () => {
      const fresh = this.d.requireAgent(projectId, agentId)
      if (record.cancelled) throw new Error('Interactive CLI launch cancelled')
      if (fresh.activeRunId || fresh.reservationId || JSON.stringify(fresh.configuration) !== JSON.stringify(agent.configuration) || fresh.cwd !== agent.cwd) throw new Error('Agent settings changed; open the CLI again')
    }
    record.promise = (async () => {
      // Set pending synchronously before allowing any external action.
      await Promise.resolve()
      try {
        await this.d.authorize(projectId, agentId, approvalId)
        check()
        const command = await this.d.launch(agent)
        check()
        const session = this.d.terminals.spawn({ projectId, cwd: agent.cwd, nodeId: null, columns: 100, rows: 30 }, command)
        try { this.d.persist(session, agent); this.sessions.set(agentId, session.id) }
        catch (error) { this.d.terminals.terminate(session.id); throw error }
        return session.id
      } finally { if (this.pending.get(agentId) === record) this.pending.delete(agentId) }
    })()
    this.pending.set(agentId, record)
    return record.promise
  }
  async cancel(projectId: string, agentId: string): Promise<void> {
    this.d.requireAgent(projectId, agentId)
    const record = this.pending.get(agentId)
    if (!record) return
    record.cancelled = true
    await this.d.cancelPermission(projectId, agentId)
  }
  isLive(agentId: string): boolean {
    const id = this.sessions.get(agentId)
    return this.pending.has(agentId) || Boolean(id && this.d.terminals.listLive().some(session => session.id === id))
  }
}
