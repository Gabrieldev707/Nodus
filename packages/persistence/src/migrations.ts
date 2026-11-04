import type { NodusDatabase } from './database.js'

const foundationMigration = {
  id: '0000_gate_1_foundation',
  sql: `
CREATE TABLE projects (id TEXT PRIMARY KEY, name TEXT NOT NULL, workspace_path TEXT NOT NULL, repository TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE nodes (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, type TEXT NOT NULL, position TEXT NOT NULL, size TEXT NOT NULL, configuration TEXT NOT NULL, visual_state TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE connections (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, source_node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, target_node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, direction TEXT NOT NULL, context_policy TEXT NOT NULL, capabilities TEXT NOT NULL, last_handoff_id TEXT, state TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE conversation_sessions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, provider_id TEXT NOT NULL, state TEXT NOT NULL, metadata TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE terminal_sessions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT REFERENCES nodes(id) ON DELETE SET NULL, status TEXT NOT NULL, cwd TEXT NOT NULL, process_id INTEGER, log_path TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE browser_sessions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT REFERENCES nodes(id) ON DELETE SET NULL, status TEXT NOT NULL, partition TEXT NOT NULL, current_url TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE handoffs (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, source TEXT NOT NULL, destination TEXT NOT NULL, instruction TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, sent_at TEXT, metadata TEXT NOT NULL);
CREATE TABLE handoff_context_items (id TEXT PRIMARY KEY, handoff_id TEXT NOT NULL REFERENCES handoffs(id) ON DELETE CASCADE, type TEXT NOT NULL, ordinal INTEGER NOT NULL, source TEXT NOT NULL, content TEXT NOT NULL, characters INTEGER NOT NULL, bytes INTEGER NOT NULL, estimated_tokens INTEGER, created_at TEXT NOT NULL, UNIQUE(handoff_id, ordinal));
CREATE TABLE runs (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, terminal_session_id TEXT NOT NULL REFERENCES terminal_sessions(id), handoff_id TEXT REFERENCES handoffs(id) ON DELETE SET NULL, adapter_id TEXT NOT NULL, status TEXT NOT NULL, started_at TEXT, completed_at TEXT, exit_code INTEGER, log_path TEXT NOT NULL, metadata TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE run_results (id TEXT PRIMARY KEY, run_id TEXT NOT NULL UNIQUE REFERENCES runs(id) ON DELETE CASCADE, status TEXT NOT NULL, changed_files TEXT NOT NULL, diff_artifact TEXT, test_results TEXT, duration_ms INTEGER NOT NULL, exit_code INTEGER, sources_consulted TEXT NOT NULL, artifacts TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE activity_events (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, type TEXT NOT NULL, summary TEXT NOT NULL, entity_type TEXT NOT NULL, entity_id TEXT, metadata TEXT NOT NULL, occurred_at TEXT NOT NULL);
CREATE TABLE permission_requests (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, run_id TEXT REFERENCES runs(id) ON DELETE SET NULL, session_id TEXT REFERENCES terminal_sessions(id) ON DELETE SET NULL, capability TEXT NOT NULL, resource TEXT NOT NULL, reason TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL, resolved_at TEXT);
CREATE TABLE resource_samples (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, session_id TEXT REFERENCES terminal_sessions(id) ON DELETE SET NULL, process_id INTEGER, runtime_ms INTEGER NOT NULL, ram_bytes INTEGER, cpu_percent REAL, sampled_at TEXT NOT NULL);
CREATE TABLE project_settings (project_id TEXT PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE, "values" TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE provider_settings (id TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE CASCADE, provider_id TEXT NOT NULL, "values" TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX activity_project_time_idx ON activity_events(project_id, occurred_at, id);
CREATE INDEX runs_project_time_idx ON runs(project_id, created_at, id);
`,
} as const

const contextSurfacesMigration = {
  id: '0001_gate_7_context_surfaces',
  sql: `
CREATE TABLE file_selections (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, path TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE UNIQUE INDEX file_selections_scope_path_idx ON file_selections(project_id, node_id, path);
CREATE TABLE notes (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT REFERENCES nodes(id) ON DELETE SET NULL, markdown TEXT NOT NULL, version INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX notes_project_node_idx ON notes(project_id, node_id);
CREATE TABLE diagrams (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, title TEXT NOT NULL, elements TEXT NOT NULL, edges TEXT NOT NULL, version INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX diagrams_project_node_idx ON diagrams(project_id, node_id);
`,
} as const

const browserRuntimeMigration = {
  id: '0002_gate_8_browser_runtime',
  sql: `
CREATE TABLE browser_policies (session_id TEXT PRIMARY KEY REFERENCES browser_sessions(id) ON DELETE CASCADE, allowed_origins TEXT NOT NULL);
CREATE TABLE browser_observations (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, session_id TEXT NOT NULL REFERENCES browser_sessions(id) ON DELETE CASCADE, run_id TEXT REFERENCES runs(id) ON DELETE SET NULL, actor TEXT NOT NULL, url TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, truncated INTEGER NOT NULL, observed_at TEXT NOT NULL);
`,
}
const navigationMigration = {
  id: '0003_ev2_navigation_continuity',
  sql: `
CREATE TABLE work_sessions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), title TEXT NOT NULL, pinned INTEGER NOT NULL, version INTEGER NOT NULL, visual TEXT NOT NULL, run_ids TEXT NOT NULL, handoff_ids TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, last_opened_at TEXT NOT NULL);
CREATE INDEX work_sessions_recent_idx ON work_sessions(last_opened_at, id);
CREATE TABLE navigation_state (id INTEGER PRIMARY KEY CHECK(id = 1), value TEXT NOT NULL);
CREATE TABLE hidden_projects (project_id TEXT PRIMARY KEY REFERENCES projects(id));
`,
}
const canvasStructureMigration = {
  id: '0004_ev3_canvas_structure',
  sql: `CREATE TABLE canvas_documents (project_id TEXT PRIMARY KEY REFERENCES projects(id), version INTEGER NOT NULL, structure TEXT NOT NULL, updated_at TEXT NOT NULL);`,
}
const diagramWhiteboardMigration = {
  id: '0005_ev6_diagram_whiteboard',
  sql: `ALTER TABLE diagrams ADD COLUMN format_version INTEGER NOT NULL DEFAULT 1;`,
}
const evolutionContextSourcesMigration = {
  id: '0006_ev7_context_sources',
  sql: `
ALTER TABLE handoff_context_items ADD COLUMN content_artifact TEXT;
ALTER TABLE handoff_context_items ADD COLUMN content_sha256 TEXT;
CREATE TABLE sources (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  origin TEXT NOT NULL,
  identity_key TEXT NOT NULL,
  locator TEXT NOT NULL,
  metadata TEXT NOT NULL,
  trust TEXT NOT NULL,
  reference_mode TEXT NOT NULL,
  selected INTEGER NOT NULL,
  payload TEXT,
  payload_artifact TEXT,
  payload_sha256 TEXT,
  payload_bytes INTEGER,
  baseline_sha256 TEXT,
  baseline_bytes INTEGER,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE UNIQUE INDEX sources_project_identity_idx ON sources(project_id, identity_key);
CREATE INDEX sources_project_created_idx ON sources(project_id, created_at, id);
`,
}
const executionProfilesMigration = {
  id: '0007_ev8_execution_profiles_notes',
  sql: `
ALTER TABLE runs ADD COLUMN execution_config TEXT;
CREATE TABLE execution_profiles (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, name TEXT NOT NULL, kind TEXT NOT NULL, executor_id TEXT NOT NULL, model TEXT, reasoning_mode TEXT, sandbox_mode TEXT, permission_mode TEXT, is_default INTEGER NOT NULL, version INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE INDEX execution_profiles_project_idx ON execution_profiles(project_id, name, id);
CREATE UNIQUE INDEX execution_profiles_default_idx ON execution_profiles(project_id) WHERE is_default = 1;
CREATE TABLE executable_note_configs (note_id TEXT PRIMARY KEY REFERENCES notes(id) ON DELETE CASCADE, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, enabled INTEGER NOT NULL, profile_id TEXT REFERENCES execution_profiles(id) ON DELETE SET NULL, advance_policy TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE TABLE executable_checklist_items (id TEXT PRIMARY KEY, note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, identity_key TEXT NOT NULL, ordinal INTEGER NOT NULL, text TEXT NOT NULL, status TEXT NOT NULL, active INTEGER NOT NULL, run_id TEXT REFERENCES runs(id) ON DELETE SET NULL, handoff_id TEXT REFERENCES handoffs(id) ON DELETE SET NULL, last_reason TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(note_id, identity_key));
CREATE INDEX executable_items_note_idx ON executable_checklist_items(note_id, active, ordinal, id);
`,
}
const notificationMigration = {
  id: '0008_ev10_notifications',
  sql: `
CREATE TABLE notifications (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, severity TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL, read_at TEXT, group_key TEXT NOT NULL, group_count INTEGER NOT NULL, deep_link TEXT NOT NULL, source_event_type TEXT NOT NULL, source_event_fingerprint TEXT NOT NULL, occurred_at TEXT NOT NULL, updated_at TEXT NOT NULL, presented_at TEXT);
CREATE INDEX notifications_project_updated_idx ON notifications(project_id, updated_at, id);
CREATE INDEX notifications_unread_idx ON notifications(read_at, updated_at, id);
CREATE INDEX notifications_group_idx ON notifications(project_id, group_key, updated_at, id);
CREATE TABLE notification_sources (fingerprint TEXT PRIMARY KEY, notification_id TEXT NOT NULL REFERENCES notifications(id) ON DELETE CASCADE, event_type TEXT NOT NULL, occurred_at TEXT NOT NULL);
CREATE INDEX notification_sources_notification_idx ON notification_sources(notification_id, occurred_at);
CREATE TABLE notification_settings (scope_key TEXT PRIMARY KEY, project_id TEXT REFERENCES projects(id) ON DELETE CASCADE, value TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX notification_settings_project_idx ON notification_settings(project_id) WHERE project_id IS NOT NULL;
`,
}
const permissionsRecoveryMigration = {
  id: '0009_ev12_permissions_recovery',
  sql: `
ALTER TABLE permission_requests ADD COLUMN work_session_id TEXT;
ALTER TABLE permission_requests ADD COLUMN node_id TEXT REFERENCES nodes(id) ON DELETE SET NULL;
ALTER TABLE permission_requests ADD COLUMN action TEXT NOT NULL DEFAULT 'Requested action';
ALTER TABLE permission_requests ADD COLUMN intent_key TEXT;
ALTER TABLE permission_requests ADD COLUMN decision_scope TEXT;
ALTER TABLE permission_requests ADD COLUMN resolved_by_rule_id TEXT;
CREATE UNIQUE INDEX permission_requests_pending_intent_idx ON permission_requests(intent_key) WHERE status = 'PENDING' AND intent_key IS NOT NULL;
CREATE INDEX permission_requests_project_created_idx ON permission_requests(project_id, created_at, id);
CREATE TABLE permission_rules (id TEXT PRIMARY KEY, capability TEXT NOT NULL, decision TEXT NOT NULL, scope TEXT NOT NULL, scope_id TEXT, scope_key TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(capability, scope_key));
CREATE INDEX permission_rules_scope_idx ON permission_rules(scope, scope_id, capability);
CREATE TABLE recovery_state (id INTEGER PRIMARY KEY CHECK(id = 1), epoch INTEGER NOT NULL, state TEXT NOT NULL, started_at TEXT NOT NULL, clean_at TEXT, summary TEXT);
`,
}
const bundleReferencesMigration = {
  id: '0010_ev12_bundle_references',
  sql: `
CREATE TABLE bundle_references (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, kind TEXT NOT NULL, classification TEXT NOT NULL, path TEXT, external_label TEXT, relink_required INTEGER NOT NULL);
CREATE INDEX bundle_references_project_idx ON bundle_references(project_id, node_id, id);
`,
}
const conversationArchiveMigration = {
  id: '0011_ev15_conversation_archive',
  sql: `
CREATE TABLE conversation_archive (id TEXT PRIMARY KEY, request_id TEXT NOT NULL UNIQUE, project_id TEXT NOT NULL REFERENCES projects(id), title TEXT NOT NULL, source_kind TEXT NOT NULL, provider_id TEXT, captured_at TEXT NOT NULL, content TEXT NOT NULL, record TEXT NOT NULL, pinned INTEGER NOT NULL DEFAULT 0, metadata_version INTEGER NOT NULL DEFAULT 1);
CREATE INDEX conversation_archive_project_time_idx ON conversation_archive(project_id,captured_at DESC,id);
CREATE INDEX conversation_archive_source_idx ON conversation_archive(source_kind,provider_id);
CREATE TABLE archive_capture_policy (id INTEGER PRIMARY KEY CHECK(id=1), policy TEXT NOT NULL CHECK(policy IN ('OFF','ASK','ALWAYS')));
INSERT INTO archive_capture_policy VALUES (1,'OFF');
CREATE TABLE archive_metadata_audit (archive_id TEXT NOT NULL, metadata_version INTEGER NOT NULL, pinned INTEGER NOT NULL, changed_at TEXT NOT NULL, PRIMARY KEY(archive_id,metadata_version));
CREATE TRIGGER conversation_archive_immutable BEFORE UPDATE OF id,request_id,project_id,title,source_kind,provider_id,captured_at,content,record ON conversation_archive BEGIN SELECT RAISE(ABORT,'Captured transcript is immutable'); END;
`,
}
const libraryMigration = {
  id: '0012_post_ev15_c_library',
  sql: `
CREATE TABLE library_blueprints (id TEXT NOT NULL, version INTEGER NOT NULL CHECK(version>0), record TEXT NOT NULL, deleted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(id,version));
CREATE TABLE library_favorites (blueprint_id TEXT PRIMARY KEY);
CREATE TABLE library_paths (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), created_at TEXT NOT NULL, record TEXT NOT NULL);
CREATE INDEX library_paths_project_idx ON library_paths(project_id,created_at,id);
CREATE TABLE library_drafts (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), updated_at TEXT NOT NULL, record TEXT NOT NULL);
CREATE INDEX library_drafts_project_idx ON library_drafts(project_id,updated_at DESC,id);
CREATE TRIGGER library_blueprints_immutable BEFORE UPDATE OF id,version,record ON library_blueprints BEGIN SELECT RAISE(ABORT,'Blueprint version is immutable'); END;
`,
}
const agentFoundationMigration = {
  id: '0013_agent_session_foundation',
  sql: `
CREATE TABLE agent_sessions (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), record TEXT NOT NULL);
CREATE INDEX agent_sessions_project_idx ON agent_sessions(project_id,id);
CREATE TABLE execution_contracts (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), agent_session_id TEXT NOT NULL REFERENCES agent_sessions(id), handoff_id TEXT NOT NULL REFERENCES handoffs(id), sha256 TEXT NOT NULL, record TEXT NOT NULL);
CREATE TABLE agent_responses (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), agent_session_id TEXT REFERENCES agent_sessions(id), run_id TEXT NOT NULL UNIQUE REFERENCES runs(id), record TEXT NOT NULL);
ALTER TABLE runs ADD COLUMN agent_session_id TEXT REFERENCES agent_sessions(id);
ALTER TABLE runs ADD COLUMN execution_contract_id TEXT REFERENCES execution_contracts(id);
ALTER TABLE runs ADD COLUMN execution_contract_sha256 TEXT;
ALTER TABLE run_results ADD COLUMN agent_response_id TEXT REFERENCES agent_responses(id);
CREATE INDEX runs_agent_session_idx ON runs(agent_session_id,created_at,id);
CREATE TRIGGER execution_contracts_immutable BEFORE UPDATE ON execution_contracts BEGIN SELECT RAISE(ABORT,'Reviewed ExecutionContract is immutable'); END;
CREATE TRIGGER agent_responses_immutable BEFORE UPDATE ON agent_responses BEGIN SELECT RAISE(ABORT,'AgentResponse is immutable'); END;
`,
}
const executionWorkspaceMigration = {
  id: '0014_terminal_agent_productization',
  sql: `CREATE TABLE execution_presentation (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), record TEXT NOT NULL);
CREATE INDEX execution_presentation_project_idx ON execution_presentation(project_id,id);
CREATE TABLE execution_workspace_preferences (project_id TEXT PRIMARY KEY REFERENCES projects(id), selected_id TEXT, preferred_profile_id TEXT);`,
}
const nativeConversationMigration = {
 id:'0015_native_conversation_hybrid',
 sql:`CREATE TABLE native_conversations(id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),node_id TEXT NOT NULL,updated_at TEXT NOT NULL,record TEXT NOT NULL);
CREATE INDEX native_conversations_owner ON native_conversations(project_id,node_id,updated_at);
CREATE TABLE native_conversation_messages(id TEXT PRIMARY KEY,conversation_id TEXT NOT NULL REFERENCES native_conversations(id),project_id TEXT NOT NULL REFERENCES projects(id),node_id TEXT NOT NULL,ordinal INTEGER NOT NULL,request_id TEXT NOT NULL,role TEXT NOT NULL,record TEXT NOT NULL,UNIQUE(conversation_id,ordinal),UNIQUE(conversation_id,request_id,role));
CREATE TABLE native_conversation_selection(node_id TEXT PRIMARY KEY,project_id TEXT NOT NULL REFERENCES projects(id),selected_id TEXT REFERENCES native_conversations(id));`,
}
const canvasTrashMigration = {
  id: '0016_canvas_trash',
  sql: 'CREATE TABLE purged_canvas_nodes (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id), purged_at TEXT NOT NULL);',
}
const migrations = [foundationMigration, contextSurfacesMigration, browserRuntimeMigration, navigationMigration, canvasStructureMigration, diagramWhiteboardMigration, evolutionContextSourcesMigration, executionProfilesMigration, notificationMigration, permissionsRecoveryMigration, bundleReferencesMigration, conversationArchiveMigration, libraryMigration, agentFoundationMigration, executionWorkspaceMigration,nativeConversationMigration,canvasTrashMigration] as const
export const migrationIds: readonly string[] = migrations.map(migration => migration.id)

export function migrate(database: NodusDatabase): void {
  database.sqlite.exec(
    'CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL)',
  )
  for (const migration of migrations) {
    const applied = database.sqlite.prepare('SELECT id FROM schema_migrations WHERE id = ?').get(migration.id)
    if (applied) continue
    database.sqlite.exec('BEGIN IMMEDIATE')
    try {
      database.sqlite.exec(migration.sql)
      database.sqlite
        .prepare('INSERT INTO schema_migrations (id, applied_at) VALUES (?, ?)')
        .run(migration.id, new Date().toISOString())
      database.sqlite.exec('COMMIT')
    } catch (error) {
      database.sqlite.exec('ROLLBACK')
      throw error
    }
  }
}
