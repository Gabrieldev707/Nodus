-- Frozen EV1 schema fixture captured from the pre-EV2 backup; no user data.
CREATE TABLE schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL);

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

INSERT INTO schema_migrations VALUES ('0000_gate_1_foundation', '2026-09-06T00:00:00.000Z');


CREATE TABLE file_selections (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, path TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE UNIQUE INDEX file_selections_scope_path_idx ON file_selections(project_id, node_id, path);
CREATE TABLE notes (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT REFERENCES nodes(id) ON DELETE SET NULL, markdown TEXT NOT NULL, version INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX notes_project_node_idx ON notes(project_id, node_id);
CREATE TABLE diagrams (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, node_id TEXT NOT NULL REFERENCES nodes(id) ON DELETE CASCADE, title TEXT NOT NULL, elements TEXT NOT NULL, edges TEXT NOT NULL, version INTEGER NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
CREATE UNIQUE INDEX diagrams_project_node_idx ON diagrams(project_id, node_id);

INSERT INTO schema_migrations VALUES ('0001_gate_7_context_surfaces', '2026-09-06T00:00:00.000Z');


CREATE TABLE browser_policies (session_id TEXT PRIMARY KEY REFERENCES browser_sessions(id) ON DELETE CASCADE, allowed_origins TEXT NOT NULL);
CREATE TABLE browser_observations (id TEXT PRIMARY KEY, project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE, session_id TEXT NOT NULL REFERENCES browser_sessions(id) ON DELETE CASCADE, run_id TEXT REFERENCES runs(id) ON DELETE SET NULL, actor TEXT NOT NULL, url TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, truncated INTEGER NOT NULL, observed_at TEXT NOT NULL);

INSERT INTO schema_migrations VALUES ('0002_gate_8_browser_runtime', '2026-09-06T00:00:00.000Z');

