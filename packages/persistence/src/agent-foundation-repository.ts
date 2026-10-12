import { agentSessionSchema, agentResponseSchema, executionContractSchema, type AgentSession, type AgentResponse, type PreparedExecutionContract } from '@nodus/domain'
import type { NodusDatabase } from './database.js'

/** No legacy backfill. Reads and reservations never launch an executor. */
export class AgentFoundationRepository {
  constructor(private readonly database: NodusDatabase) {}
  session(id: string): AgentSession | null {
    const row = this.database.sqlite.prepare('SELECT record FROM agent_sessions WHERE id=?').get(id)
    return row ? agentSessionSchema.parse(JSON.parse(String(row['record']))) : null
  }
  sessions(projectId: string): AgentSession[] {
    return this.database.sqlite.prepare("SELECT record FROM agent_sessions WHERE project_id=? ORDER BY json_extract(record,'$.createdAt'),id").all(projectId).map(row => agentSessionSchema.parse(JSON.parse(String(row['record']))))
  }
  insertSession(value: AgentSession): void {
    const session = agentSessionSchema.parse(value)
    this.database.sqlite.prepare('INSERT INTO agent_sessions(id,project_id,record) VALUES(?,?,?)').run(session.id, session.projectId, JSON.stringify(session))
  }
  updateSession(value: AgentSession, expectedUpdatedAt: string): void {
    const session = agentSessionSchema.parse(value)
    const result = this.database.sqlite.prepare("UPDATE agent_sessions SET record=? WHERE id=? AND json_extract(record,'$.updatedAt')=?").run(JSON.stringify(session), session.id, expectedUpdatedAt)
    if (result.changes !== 1) throw new Error('AgentSession changed concurrently; prepare again')
  }
  insertContract(value: PreparedExecutionContract): void {
    const contract = executionContractSchema.parse(value.contract)
    this.database.sqlite.prepare('INSERT INTO execution_contracts(id,project_id,agent_session_id,handoff_id,sha256,record) VALUES(?,?,?,?,?,?)').run(contract.id, contract.project.id, contract.agent.sessionId, contract.provenance.handoffId, value.sha256, JSON.stringify(contract))
  }
  contract(id: string): PreparedExecutionContract | null {
    const row = this.database.sqlite.prepare('SELECT record,sha256 FROM execution_contracts WHERE id=?').get(id)
    return row ? { contract: executionContractSchema.parse(JSON.parse(String(row['record']))), sha256: String(row['sha256']) } : null
  }
  insertResponse(value: AgentResponse): void {
    const response = agentResponseSchema.parse(value)
    this.database.sqlite.prepare('INSERT INTO agent_responses(id,project_id,agent_session_id,run_id,record) VALUES(?,?,?,?,?)').run(response.id, response.projectId, response.agentSessionId, response.runId, JSON.stringify(response))
  }
  response(runId: string): AgentResponse | null {
    const row = this.database.sqlite.prepare('SELECT record FROM agent_responses WHERE run_id=?').get(runId)
    return row ? agentResponseSchema.parse(JSON.parse(String(row['record']))) : null
  }
}
