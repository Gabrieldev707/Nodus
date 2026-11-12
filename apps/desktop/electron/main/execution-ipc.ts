import { canvasAgentBindingSchema, configureExecutableNoteInputSchema, entityIdSchema, saveExecutionProfileInputSchema, transitionExecutableItemInputSchema } from '@nodus/domain'
import type { ExecutionProfileService } from '@nodus/orchestration'
import { z } from 'zod'

export const executionIpcChannels = Object.freeze({
  workspace: 'nodus:execution:workspace', updatePresentation: 'nodus:execution:update-presentation', selectSession: 'nodus:execution:select-session', createShellSession: 'nodus:execution:create-shell-session', workspaceShell: 'nodus:execution:workspace-shell', prepareAgentTask: 'nodus:execution:prepare-agent-task',
  agentTerminal: 'nodus:execution:agent-terminal', startAgentTerminal: 'nodus:execution:start-agent-terminal', cancelAgentTerminal: 'nodus:execution:cancel-agent-terminal',
  catalog: 'nodus:execution:catalog', profiles: 'nodus:execution:profiles', saveProfile: 'nodus:execution:save-profile',
  deleteProfile: 'nodus:execution:delete-profile', note: 'nodus:execution:note', configureNote: 'nodus:execution:configure-note',
  transitionItem: 'nodus:execution:transition-item', previewItem: 'nodus:execution:preview-item', executeItem: 'nodus:execution:execute-item',
  previewRun: 'nodus:execution:preview-run', startRun: 'nodus:execution:start-run', runDetail: 'nodus:execution:run-detail',
  runDiff: 'nodus:execution:run-diff', formatRunResult: 'nodus:execution:format-run-result',
  addResult: 'nodus:execution:add-result',
  canvasApiProviders: 'nodus:execution:canvas-api-providers',
  bindCanvasAgent: 'nodus:execution:bind-canvas-agent',
  createAgentSession: 'nodus:execution:create-agent-session', listAgentSessions: 'nodus:execution:list-agent-sessions', agentSessionDetail: 'nodus:execution:agent-session-detail',
})
const project = z.object({ projectId: entityIdSchema }).strict()
const profile = z.object({ projectId: entityIdSchema, profileId: entityIdSchema }).strict()
const note = z.object({ projectId: entityIdSchema, noteId: entityIdSchema }).strict()
const item = note.extend({ itemId: entityIdSchema }).strict()
const confirmedItem = item.extend({ previewId: entityIdSchema }).strict()
const previewRun = z.object({
  projectId: entityIdSchema,
  profileId: entityIdSchema,
  source: z.object({ kind: z.enum(['PROJECT', 'NOTE', 'HANDOFF']), id: entityIdSchema }).strict(),
  instruction: z.string().trim().min(1).max(32_768),
  resumeRunId: entityIdSchema.optional(),
  agentSessionId: entityIdSchema.optional(),
}).strict()
const runPreview = z.object({ projectId: entityIdSchema, previewId: entityIdSchema }).strict()
const run = z.object({ projectId: entityIdSchema, runId: entityIdSchema }).strict()

export interface ExecutionIpcMain { handle(channel: string, handler: (event: unknown, input?: unknown) => unknown): void; removeHandler(channel: string): void }
export interface ExecutionIpcService {
  agentTerminal?(projectId:string,agentId:string):unknown
  startAgentTerminal?(projectId:string,agentId:string,approvalId?:string):unknown
  cancelAgentTerminal?(projectId:string,agentId:string):unknown
  canvasApiProviders?(projectId: string): unknown
  bindCanvasAgent?(input: unknown): unknown
  createAgentSession?(projectId: string, profileId: string): unknown
  listAgentSessions?(projectId: string): unknown
  agentSessionDetail?(projectId: string, sessionId: string): unknown
  workspace?(projectId: string): unknown
  updatePresentation?(input: { projectId: string; id: string; title?: string | null | undefined; draft?: string | undefined; hidden?: boolean | undefined }): unknown
  selectSession?(projectId: string, id: string | null): unknown
  createShellSession?(projectId: string): unknown
  workspaceShell?(projectId: string, id: string): unknown
  prepareAgentTask?(input: { projectId: string; sessionId: string; instruction: string; sourceIds: readonly string[]; includePreviousResult: boolean }): unknown
  catalog(): unknown
  listProfiles(projectId: string): ReturnType<ExecutionProfileService['list']>
  saveProfile(input: Parameters<ExecutionProfileService['save']>[0]): ReturnType<ExecutionProfileService['save']>
  deleteProfile(projectId: string, profileId: string): void
  note(projectId: string, noteId: string): unknown
  configureNote(projectId: string, noteId: string, enabled: boolean, profileId: string | null, advancePolicy: 'MANUAL' | 'ON_SUCCESS'): unknown
  transitionItem(projectId: string, noteId: string, itemId: string, status: 'TODO' | 'RUNNING' | 'DONE' | 'BLOCKED' | 'SKIPPED', reason?: string | null): unknown
  previewItem(projectId: string, noteId: string, itemId: string): unknown
  executeItem(projectId: string, noteId: string, itemId: string, previewId: string): unknown
  previewRun(input: z.infer<typeof previewRun>): unknown
  startRun(projectId: string, previewId: string): unknown
  runDetail(projectId: string, runId: string): unknown
  runDiff(projectId: string, runId: string): unknown
  formatRunResult(projectId: string, runId: string): unknown
  addResultToConversation?(projectId: string, runId: string, nodeId: string): unknown
}

export function registerExecutionIpc(ipc: ExecutionIpcMain, service: ExecutionIpcService, trusted: (event: unknown) => boolean): () => void {
  const parse = <T>(schema: z.ZodType<T>, value: unknown) => { const result = schema.safeParse(value); if (!result.success) throw new Error('Invalid execution input'); return result.data }
  const authorize = (event: unknown) => { if (!trusted(event)) throw new Error('Untrusted execution IPC sender') }
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [executionIpcChannels.catalog, (event, input) => { authorize(event); parse(z.undefined(), input); return service.catalog() }],
    [executionIpcChannels.profiles, (event, input) => { authorize(event); return service.listProfiles(parse(project, input).projectId) }],
    [executionIpcChannels.saveProfile, (event, input) => { authorize(event); return service.saveProfile(parse(saveExecutionProfileInputSchema, input)) }],
    [executionIpcChannels.deleteProfile, (event, input) => { authorize(event); const value = parse(profile, input); return service.deleteProfile(value.projectId, value.profileId) }],
    [executionIpcChannels.note, (event, input) => { authorize(event); const value = parse(note, input); return service.note(value.projectId, value.noteId) }],
    [executionIpcChannels.configureNote, (event, input) => { authorize(event); const value = parse(configureExecutableNoteInputSchema, input); return service.configureNote(value.projectId, value.noteId, value.enabled, value.profileId, value.advancePolicy) }],
    [executionIpcChannels.transitionItem, (event, input) => { authorize(event); const value = parse(transitionExecutableItemInputSchema, input); return service.transitionItem(value.projectId, value.noteId, value.itemId, value.status, value.reason) }],
    [executionIpcChannels.previewItem, (event, input) => { authorize(event); const value = parse(item, input); return service.previewItem(value.projectId, value.noteId, value.itemId) }],
    [executionIpcChannels.executeItem, (event, input) => { authorize(event); const value = parse(confirmedItem, input); return service.executeItem(value.projectId, value.noteId, value.itemId, value.previewId) }],
    [executionIpcChannels.previewRun, (event, input) => { authorize(event); return service.previewRun(parse(previewRun, input)) }],
    [executionIpcChannels.startRun, (event, input) => { authorize(event); const value = parse(runPreview, input); return service.startRun(value.projectId, value.previewId) }],
    [executionIpcChannels.runDetail, (event, input) => { authorize(event); const value = parse(run, input); return service.runDetail(value.projectId, value.runId) }],
    [executionIpcChannels.runDiff, (event, input) => { authorize(event); const value = parse(run, input); return service.runDiff(value.projectId, value.runId) }],
    [executionIpcChannels.formatRunResult, (event, input) => { authorize(event); const value = parse(run, input); return service.formatRunResult(value.projectId, value.runId) }],
  ]
  const canvasHandlers: [string, (event: unknown, input?: unknown) => unknown][] = []
  if (service.bindCanvasAgent) canvasHandlers.push([executionIpcChannels.bindCanvasAgent, (event, input) => { authorize(event); return service.bindCanvasAgent!(parse(canvasAgentBindingSchema, input)) }])
  for (const method of ['agentTerminal','cancelAgentTerminal'] as const) if(service[method]) canvasHandlers.push([executionIpcChannels[method],(event,input)=>{authorize(event);const value=parse(project.extend({agentId:entityIdSchema}).strict(),input);return service[method]!(value.projectId,value.agentId)}])
  if (service.startAgentTerminal) canvasHandlers.push([executionIpcChannels.startAgentTerminal, (event, input) => { authorize(event); const value = parse(project.extend({ agentId: entityIdSchema, approvalId: entityIdSchema.optional() }).strict(), input); return value.approvalId === undefined ? service.startAgentTerminal!(value.projectId, value.agentId) : service.startAgentTerminal!(value.projectId, value.agentId, value.approvalId) }])
  if (service.canvasApiProviders) canvasHandlers.push([executionIpcChannels.canvasApiProviders, (event, input) => { authorize(event); return service.canvasApiProviders!(parse(project, input).projectId) }])
  const sessionHandlers: typeof handlers = service.createAgentSession && service.listAgentSessions && service.agentSessionDetail ? [
    [executionIpcChannels.createAgentSession, (event, input) => { authorize(event); const value = parse(profile, input); return service.createAgentSession!(value.projectId, value.profileId) }],
    [executionIpcChannels.listAgentSessions, (event, input) => { authorize(event); return service.listAgentSessions!(parse(project, input).projectId) }],
    [executionIpcChannels.agentSessionDetail, (event, input) => { authorize(event); const value = parse(project.extend({ sessionId: entityIdSchema }).strict(), input); return service.agentSessionDetail!(value.projectId, value.sessionId) }],
  ] : []
  const workspaceHandlers: typeof handlers = service.workspace && service.updatePresentation && service.selectSession && service.createShellSession && service.workspaceShell && service.prepareAgentTask ? [
    [executionIpcChannels.workspace, (event,input) => { authorize(event); return service.workspace!(parse(project,input).projectId) }],
    [executionIpcChannels.updatePresentation, (event,input) => { authorize(event); return service.updatePresentation!(parse(project.extend({ id: entityIdSchema, title: z.string().trim().min(1).max(80).nullable().optional(), draft: z.string().max(32768).optional(), hidden: z.boolean().optional() }).strict(),input)) }],
    [executionIpcChannels.selectSession, (event,input) => { authorize(event); const value = parse(project.extend({ id: entityIdSchema.nullable() }).strict(),input); return service.selectSession!(value.projectId,value.id) }],
    [executionIpcChannels.createShellSession, (event,input) => { authorize(event); return service.createShellSession!(parse(project,input).projectId) }],
    [executionIpcChannels.workspaceShell, (event,input) => { authorize(event); const value = parse(project.extend({ id: entityIdSchema }).strict(),input); return service.workspaceShell!(value.projectId,value.id) }],
    [executionIpcChannels.prepareAgentTask, (event,input) => { authorize(event); return service.prepareAgentTask!(parse(project.extend({ sessionId: entityIdSchema, instruction: z.string().trim().min(1).max(32768), sourceIds: z.array(entityIdSchema).max(100), includePreviousResult: z.boolean() }).strict(),input)) }],
  ] : []
  for (const [channel, handler] of [...handlers, ...canvasHandlers, ...sessionHandlers, ...workspaceHandlers]) ipc.handle(channel, handler)
  if (service.addResultToConversation) ipc.handle(executionIpcChannels.addResult, (event, input) => { authorize(event); const value = parse(run.extend({ nodeId: entityIdSchema }).strict(), input); return service.addResultToConversation!(value.projectId, value.runId, value.nodeId) })
  return () => { for (const [channel] of [...handlers, ...canvasHandlers, ...sessionHandlers, ...workspaceHandlers]) ipc.removeHandler(channel); if (service.addResultToConversation) ipc.removeHandler(executionIpcChannels.addResult) }
}
