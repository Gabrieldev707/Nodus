import type {
  ActivityEvent,
  BrowserSessionStatus,
  ConnectionDirection,
  ConnectionState,
  ContextItemType,
  HandoffStatus,
  Handoff,
  HandoffContextItem,
  DiagramElement,
  DiagramEdge,
  NodeType,
  PermissionStatus,
  RunStatus,
  TerminalSessionStatus,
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
})

export const runs = sqliteTable('runs', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  terminalSessionId: text('terminal_session_id').notNull().references(() => terminalSessions.id),
  handoffId: text('handoff_id').references(() => handoffs.id, { onDelete: 'set null' }), adapterId: text('adapter_id').notNull(),
  status: text('status').$type<RunStatus>().notNull(), startedAt: text('started_at'), completedAt: text('completed_at'),
  exitCode: integer('exit_code'), logPath: text('log_path').notNull(),
  metadata: text('metadata', { mode: 'json' }).$type<Readonly<Record<string, unknown>>>().notNull(),
  createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
})

export const runResults = sqliteTable('run_results', {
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
  capability: text('capability').notNull(), resource: text('resource').notNull(), reason: text('reason').notNull(),
  status: text('status').$type<PermissionStatus>().notNull(), createdAt: text('created_at').notNull(), resolvedAt: text('resolved_at'),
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

export const notes = sqliteTable('notes', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').references(() => nodes.id, { onDelete: 'set null' }),
  markdown: text('markdown').notNull(),
  version: integer('version').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => [uniqueIndex('notes_project_node_idx').on(table.projectId, table.nodeId)])

export const diagrams = sqliteTable('diagrams', {
  id: text('id').primaryKey(),
  projectId: text('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  nodeId: text('node_id').notNull().references(() => nodes.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  elements: text('elements', { mode: 'json' }).$type<readonly DiagramElement[]>().notNull(),
  edges: text('edges', { mode: 'json' }).$type<readonly DiagramEdge[]>().notNull(),
  version: integer('version').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
}, (table) => [uniqueIndex('diagrams_project_node_idx').on(table.projectId, table.nodeId)])

export const schema = {
  projects, nodes, connections, conversationSessions, terminalSessions, browserSessions, handoffs,
  handoffContextItems, runs, runResults, activityEvents, permissionRequests, resourceSamples,
  projectSettings, providerSettings, fileSelections, notes, diagrams, browserPolicies, browserObservations,
}
