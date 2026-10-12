import type {
  ActivityEvent,
  BrowserSessionStatus,
  ConnectionDirection,
  ConnectionState,
  ContextItemType,
  HandoffStatus,
  Handoff,
  HandoffContextItem,
  ExecutionProfile,
  ExecutableNoteConfig,
  ExecutableChecklistItem,
  Source,
  DiagramElement,
  DiagramEdge,
  NodeType,
  PermissionStatus,
  PermissionCapability,
  PermissionDecision,
  PermissionScope,
  RecoverySummary,
  RunStatus,
  RunExecutionConfigSnapshot,
  TerminalSessionStatus,
  NotificationDeepLink,
  NotificationPreferences,
  NotificationSeverity,
  BundleReference,
} from '@nodus/domain'
import { integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const projects = sqliteTable('projects', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  workspacePath: text('workspace_path').notNull(),
  repository: text('repository', { mode: 'json' }).$type<Readonly<{ root: string; isGit: boolean }> | null>(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const nodes = sqliteTable('nodes', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type').$type<NodeType>().notNull(), position: text('position', { mode: 'json' }).notNull(),
  size: text('size', { mode: 'json' }).notNull(), configuration: text('configuration', { mode: 'json' }).notNull(),
  visualState: text('visual_state', { mode: 'json' }).notNull(), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const connections = sqliteTable('connections', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  sourceNodeId: text('source_node_id').notNull().references(() => nodes.id, { onDelete: 'cascade' }),
  targetNodeId: text('target_node_id').notNull().references(() => nodes.id, { onDelete: 'cascade' }),
  direction: text('direction').$type<ConnectionDirection>().notNull(), contextPolicy: text('context_policy', { mode: 'json' }).notNull(),
  capabilities: text('capabilities', { mode: 'json' }).notNull(), lastHandoffId: text('last_handoff_id'),
  state: text('state').$type<ConnectionState>().notNull(), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const conversationSessions = sqliteTable('conversation_sessions', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').notNull().references(() => nodes.id, { onDelete: 'cascade' }), providerId: text('provider_id').notNull(),
  state: text('state').notNull(), metadata: text('metadata', { mode: 'json' }).notNull(), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const terminalSessions = sqliteTable('terminal_sessions', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').references(() => nodes.id, { onDelete: 'set null' }), status: text('status').$type<TerminalSessionStatus>().notNull(),
  cwd: text('cwd').notNull(), processId: integer('process_id'), logPath: text('log_path'), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const browserSessions = sqliteTable('browser_sessions', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').references(() => nodes.id, { onDelete: 'set null' }), status: text('status').$type<BrowserSessionStatus>().notNull(),
  partition: text('partition').notNull(), currentUrl: text('current_url'), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const handoffs = sqliteTable('handoffs', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  source: text('source', { mode: 'json' }).$type<Handoff['source']>().notNull(),
  destination: text('destination', { mode: 'json' }).$type<Handoff['destination']>().notNull(),
  instruction: text('instruction').notNull(), status: text('status').$type<HandoffStatus>().notNull(), createdAt: text('created_at').notNull(),
  sentAt: text('sent_at'), metadata: text('metadata', { mode: 'json' }).$type<Handoff['metadata']>().notNull(),
})

export const browserPolicies = sqliteTable('browser_policies', {
  sessionId: text('session_id').primaryKey().references(() => browserSessions.id, { onDelete: 'cascade' }),
  allowedOrigins: text('allowed_origins', { mode: 'json' }).$type<readonly string[]>().notNull(),
})

export const browserObservations = sqliteTable('browser_observations', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  sessionId: text('session_id').notNull().references(() => browserSessions.id, { onDelete: 'cascade' }),
  runId: text('run_id').references(() => runs.id, { onDelete: 'set null' }),
  actor: text('actor').$type<'LOCAL_USER'>().notNull(),
  url: text('url').notNull(), title: text('title').notNull(), content: text('content').notNull(),
  truncated: integer('truncated', { mode: 'boolean' }).notNull(), observedAt: text('observed_at').notNull(),
})

export const handoffContextItems = sqliteTable('handoff_context_items', {
  id: text('id').primaryKey(), handoffId: text('handoff_id').notNull().references(() => handoffs.id, { onDelete: 'cascade' }),
  type: text('type').$type<ContextItemType>().notNull(), ordinal: integer('ordinal').notNull(),
  source: text('source', { mode: 'json' }).$type<HandoffContextItem['source']>().notNull(),
  content: text('content').notNull(), characters: integer('characters').notNull(), bytes: integer('bytes').notNull(),
  estimatedTokens: integer('estimated_tokens'), createdAt: text('created_at').notNull(),
  contentArtifact: text('content_artifact'), contentSha256: text('content_sha256'),
})

export const runs = sqliteTable('runs', {
  agentSessionId: text('agent_session_id'),
  executionContractId: text('execution_contract_id'),
  executionContractSha256: text('execution_contract_sha256'),
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  terminalSessionId: text('terminal_session_id').notNull().references(() => terminalSessions.id),
  handoffId: text('handoff_id').references(() => handoffs.id, { onDelete: 'set null' }), adapterId: text('adapter_id').notNull(),
  status: text('status').$type<RunStatus>().notNull(), startedAt: text('started_at'), completedAt: text('completed_at'),
  exitCode: integer('exit_code'), logPath: text('log_path').notNull(),
  metadata: text('metadata', { mode: 'json' }).$type<Readonly<Record<string, unknown>>>().notNull(),
  executionConfig: text('execution_config', { mode: 'json' }).$type<RunExecutionConfigSnapshot | null>(),
  createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const executionProfiles = sqliteTable('execution_profiles', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), kind: text('kind').$type<ExecutionProfile['kind']>().notNull(),
  executorId: text('executor_id').notNull(), model: text('model'), reasoningMode: text('reasoning_mode'),
  sandboxMode: text('sandbox_mode'), permissionMode: text('permission_mode'),
  isDefault: integer('is_default', { mode: 'boolean' }).notNull(), version: integer('version').notNull(),
  createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const runResults = sqliteTable('run_results', {
  agentResponseId: text('agent_response_id'),
  id: text('id').primaryKey(), runId: text('run_id').notNull().unique().references(() => runs.id, { onDelete: 'cascade' }),
  status: text('status').notNull(), changedFiles: text('changed_files', { mode: 'json' }).notNull(), diffArtifact: text('diff_artifact'),
  testResults: text('test_results', { mode: 'json' }), durationMs: integer('duration_ms').notNull(), exitCode: integer('exit_code'),
  sourcesConsulted: text('sources_consulted', { mode: 'json' }).notNull(), artifacts: text('artifacts', { mode: 'json' }).notNull(), createdAt: text('created_at').notNull(),
})

export const activityEvents = sqliteTable('activity_events', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type').notNull(), summary: text('summary').notNull(), entityType: text('entity_type').notNull(), entityId: text('entity_id'),
  metadata: text('metadata', { mode: 'json' }).$type<ActivityEvent['metadata']>().notNull(), occurredAt: text('occurred_at').notNull(),
})

export const permissionRequests = sqliteTable('permission_requests', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  runId: text('run_id').references(() => runs.id, { onDelete: 'set null' }), sessionId: text('session_id').references(() => terminalSessions.id, { onDelete: 'set null' }),
  workSessionId: text('work_session_id'), nodeId: text('node_id').references(() => nodes.id, { onDelete: 'set null' }),
  capability: text('capability').$type<PermissionCapability>().notNull(), resource: text('resource').notNull(), action: text('action').notNull(), reason: text('reason').notNull(), intentKey: text('intent_key'),
  status: text('status').$type<PermissionStatus>().notNull(), decisionScope: text('decision_scope').$type<PermissionScope>(), resolvedByRuleId: text('resolved_by_rule_id'), createdAt: text('created_at').notNull(), resolvedAt: text('resolved_at'),
})

export const permissionRules = sqliteTable('permission_rules', {
  id: text('id').primaryKey(), capability: text('capability').$type<PermissionCapability>().notNull(), decision: text('decision').$type<PermissionDecision>().notNull(),
  scope: text('scope').$type<PermissionScope>().notNull(), scopeId: text('scope_id'), scopeKey: text('scope_key').notNull(), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const recoveryState = sqliteTable('recovery_state', {
  id: integer('id').primaryKey(), epoch: integer('epoch').notNull(), state: text('state').$type<'RUNNING' | 'CLEAN'>().notNull(),
  startedAt: text('started_at').notNull(), cleanAt: text('clean_at'), summary: text('summary', { mode: 'json' }).$type<RecoverySummary | null>(),
})

export const resourceSamples = sqliteTable('resource_samples', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  sessionId: text('session_id').references(() => terminalSessions.id, { onDelete: 'set null' }), processId: integer('process_id'),
  runtimeMs: integer('runtime_ms').notNull(), ramBytes: integer('ram_bytes'), cpuPercent: real('cpu_percent'), sampledAt: text('sampled_at').notNull(),
})

export const projectSettings = sqliteTable('project_settings', {
  projectId: text('project_id').primaryKey().references(() => projects.id, { onDelete: 'cascade' }),
  values: text('values', { mode: 'json' }).notNull(), updatedAt: text('updated_at').notNull(),
})

export const providerSettings = sqliteTable('provider_settings', {
  id: text('id').primaryKey(), projectId: text('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  providerId: text('provider_id').notNull(), values: text('values', { mode: 'json' }).notNull(), updatedAt: text('updated_at').notNull(),
})

export const fileSelections = sqliteTable('file_selections', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').notNull().references(() => nodes.id, { onDelete: 'cascade' }),
  path: text('path').notNull(),
  createdAt: text('created_at').notNull(),
}, (table) => [uniqueIndex('file_selections_scope_path_idx').on(table.projectId, table.nodeId, table.path)])

export const bundleReferences = sqliteTable('bundle_references', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').notNull().references(() => nodes.id, { onDelete: 'cascade' }),
  kind: text('kind').$type<BundleReference['kind']>().notNull(),
  classification: text('classification').$type<BundleReference['classification']>().notNull(),
  path: text('path'), externalLabel: text('external_label'),
  relinkRequired: integer('relink_required', { mode: 'boolean' }).notNull(),
})

export const notes = sqliteTable('notes', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').references(() => nodes.id, { onDelete: 'set null' }),
  markdown: text('markdown').notNull(),
  version: integer('version').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => [uniqueIndex('notes_project_node_idx').on(table.projectId, table.nodeId)])

export const executableNoteConfigs = sqliteTable('executable_note_configs', {
  noteId: text('note_id').primaryKey().references(() => notes.id, { onDelete: 'cascade' }),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  enabled: integer('enabled', { mode: 'boolean' }).notNull(), profileId: text('profile_id').references(() => executionProfiles.id, { onDelete: 'set null' }),
  advancePolicy: text('advance_policy').$type<ExecutableNoteConfig['advancePolicy']>().notNull(), updatedAt: text('updated_at').notNull(),
})

export const executableChecklistItems = sqliteTable('executable_checklist_items', {
  id: text('id').primaryKey(), noteId: text('note_id').notNull().references(() => notes.id, { onDelete: 'cascade' }),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }), identityKey: text('identity_key').notNull(),
  ordinal: integer('ordinal').notNull(), text: text('text').notNull(), status: text('status').$type<ExecutableChecklistItem['status']>().notNull(),
  active: integer('active', { mode: 'boolean' }).notNull(), runId: text('run_id').references(() => runs.id, { onDelete: 'set null' }),
  handoffId: text('handoff_id').references(() => handoffs.id, { onDelete: 'set null' }), lastReason: text('last_reason'),
  createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
}, (table) => [uniqueIndex('executable_items_note_identity_idx').on(table.noteId, table.identityKey)])

export const diagrams = sqliteTable('diagrams', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').notNull().references(() => nodes.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  elements: text('elements', { mode: 'json' }).$type<readonly DiagramElement[]>().notNull(),
  edges: text('edges', { mode: 'json' }).$type<readonly DiagramEdge[]>().notNull(),
  formatVersion: integer('format_version').notNull().default(1),
  version: integer('version').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => [uniqueIndex('diagrams_project_node_idx').on(table.projectId, table.nodeId)])

export const sources = sqliteTable('sources', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  type: text('type').$type<Source['type']>().notNull(), origin: text('origin').notNull(), identityKey: text('identity_key').notNull(),
  locator: text('locator', { mode: 'json' }).$type<Source['locator']>().notNull(),
  metadata: text('metadata', { mode: 'json' }).$type<Source['metadata']>().notNull(),
  trust: text('trust').$type<Source['trust']>().notNull(), referenceMode: text('reference_mode').$type<Source['referenceMode']>().notNull(),
  selected: integer('selected', { mode: 'boolean' }).notNull(), payload: text('payload'), payloadArtifact: text('payload_artifact'),
  payloadSha256: text('payload_sha256'), payloadBytes: integer('payload_bytes'), baselineSha256: text('baseline_sha256'), baselineBytes: integer('baseline_bytes'),
  createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
}, (table) => [uniqueIndex('sources_project_identity_idx').on(table.projectId, table.identityKey)])

export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  severity: text('severity').$type<NotificationSeverity>().notNull(),
  title: text('title').notNull(), body: text('body').notNull(), readAt: text('read_at'),
  groupKey: text('group_key').notNull(), groupCount: integer('group_count').notNull(),
  deepLink: text('deep_link', { mode: 'json' }).$type<NotificationDeepLink>().notNull(),
  sourceEventType: text('source_event_type').notNull(), sourceEventFingerprint: text('source_event_fingerprint').notNull(),
  occurredAt: text('occurred_at').notNull(), updatedAt: text('updated_at').notNull(), presentedAt: text('presented_at'),
})

export const notificationSources = sqliteTable('notification_sources', {
  fingerprint: text('fingerprint').primaryKey(),
  notificationId: text('notification_id').notNull().references(() => notifications.id, { onDelete: 'cascade' }),
  eventType: text('event_type').notNull(), occurredAt: text('occurred_at').notNull(),
})

export const notificationSettings = sqliteTable('notification_settings', {
  scopeKey: text('scope_key').primaryKey(), projectId: text('project_id').references(() => projects.id, { onDelete: 'cascade' }),
  value: text('value', { mode: 'json' }).$type<NotificationPreferences>().notNull(), updatedAt: text('updated_at').notNull(),
})

export const schema = {
  projects, nodes, connections, conversationSessions, terminalSessions, browserSessions, handoffs,
  handoffContextItems, runs, runResults, activityEvents, permissionRequests, resourceSamples,
  projectSettings, providerSettings, fileSelections, bundleReferences, notes, diagrams, sources, browserPolicies, browserObservations,
  executionProfiles, executableNoteConfigs, executableChecklistItems,
  notifications, notificationSources, notificationSettings,
  permissionRules, recoveryState,
}
