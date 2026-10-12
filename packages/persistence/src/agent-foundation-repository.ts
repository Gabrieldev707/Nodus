import { agentSessionSchema, agentResponseSchema, executionContractSchema, type AgentSession, type AgentResponse, type PreparedExecutionContract } from '@nodus/domain'
import { executionPresentationSchema, type ExecutionPresentation } from '@nodus/domain'
import type { NodusDatabase } from './database.js'

/** No legacy backfill. Reads and reservations never launch an executor. */
export class AgentFoundationRepository {
  constructor(private readonly database: NodusDatabase) {}
  presentation(id: string): ExecutionPresentation | null {
    const row = this.database.sqlite.prepare('SELECT record FROM execution_presentation WHERE id=?').get(id)
    return row ? executionPresentationSchema.parse(JSON.parse(String(row['record']))) : null
  }
  presentations(projectId: string): ExecutionPresentation[] {
    return this.database.sqlite.prepare('SELECT record FROM execution_presentation WHERE project_id=?').all(projectId).map(row => executionPresentationSchema.parse(JSON.parse(String(row['record']))))
  }
  savePresentation(value: ExecutionPresentation): void {
    const record = executionPresentationSchema.parse(value)
    this.database.sqlite.prepare('INSERT INTO execution_presentation(id,project_id,record) VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET record=excluded.record WHERE execution_presentation.project_id=excluded.project_id').run(record.id, record.projectId, JSON.stringify(record))
  }
  workspacePreferences(projectId: string): { selectedId: string | null; preferredProfileId: string | null } {
    const row = this.database.sqlite.prepare('SELECT selected_id,preferred_profile_id FROM execution_workspace_preferences WHERE project_id=?').get(projectId)
    return { selectedId: row?.['selected_id'] ? String(row['selected_id']) : null, preferredProfileId: row?.['preferred_profile_id'] ? String(row['preferred_profile_id']) : null }
  }
  saveWorkspacePreferences(projectId: string, selectedId: string | null, preferredProfileId: string | null): void {
    this.database.sqlite.prepare('INSERT INTO execution_workspace_preferences VALUES(?,?,?) ON CONFLICT(project_id) DO UPDATE SET selected_id=excluded.selected_id,preferred_profile_id=excluded.preferred_profile_id').run(projectId, selectedId, preferredProfileId)
  }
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
