import {
  entityIdSchema,
  createSurfaceHandoffInputSchema,
  type CreateSurfaceHandoffInput,
  saveDiagramInputSchema,
  saveNoteInputSchema,
  setFileSelectionInputSchema,
  toggleChecklistItemInputSchema,
  type Diagram,
  type FileSelection,
  type Note,
  type SaveDiagramInput,
  type SaveNoteInput,
  type SetFileSelectionInput,
  type ToggleChecklistItemInput,
  type WorkspaceEntry,
} from '@nodus/domain'
import type { ContextSelection } from '@nodus/orchestration'
import { z } from 'zod'

export const contextIpcChannels = Object.freeze({
  filesSnapshot: 'nodus:context:files-snapshot',
  setFileSelection: 'nodus:context:set-file-selection',
  getNote: 'nodus:context:get-note',
  saveNote: 'nodus:context:save-note',
  toggleChecklistItem: 'nodus:context:toggle-checklist-item',
  getDiagram: 'nodus:context:get-diagram',
  saveDiagram: 'nodus:context:save-diagram',
  contextForNode: 'nodus:context:for-node',
  createHandoff: 'nodus:context:create-handoff',
})

const nodeScopeSchema = z.object({ projectId: entityIdSchema, nodeId: entityIdSchema })
const nodeContextSchema = nodeScopeSchema.extend({ ordinal: z.number().int().nonnegative().default(0) })

export interface ContextIpcMain {
  handle(channel: string, handler: (event: unknown, input?: unknown) => unknown): void
  removeHandler(channel: string): void
}

export interface ContextIpcServices {
  filesSnapshot(projectId: string, nodeId: string): readonly WorkspaceEntry[] | Promise<readonly WorkspaceEntry[]>
  setFileSelection(input: SetFileSelectionInput): readonly FileSelection[] | Promise<readonly FileSelection[]>
  getNote(projectId: string, nodeId: string): Note | null | Promise<Note | null>
  saveNote(input: SaveNoteInput): Note | Promise<Note>
  toggleChecklistItem(input: ToggleChecklistItemInput): Note | Promise<Note>
  getDiagram(projectId: string, nodeId: string): Diagram | null | Promise<Diagram | null>
  saveDiagram(input: SaveDiagramInput): Diagram | Promise<Diagram>
  contextForNode(projectId: string, nodeId: string, ordinal: number): readonly ContextSelection[] | Promise<readonly ContextSelection[]>
}

export function registerContextIpc(
  ipcMain: ContextIpcMain,
  services: ContextIpcServices,
  isTrustedSender: (event: unknown) => boolean,
  createHandoff: (input: CreateSurfaceHandoffInput) => unknown,
): () => void {
  const authorize = (event: unknown) => {
    if (!isTrustedSender(event)) throw new Error('Untrusted context IPC sender')
  }
  const parse = <Output>(schema: z.ZodType<Output>, input: unknown, message: string): Output => {
    const result = schema.safeParse(input)
    if (!result.success) throw new Error(message)
    return result.data
  }
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [contextIpcChannels.createHandoff, (event, input) => {
      authorize(event); return createHandoff(parse(createSurfaceHandoffInputSchema, input, 'Invalid context Handoff input'))
    }],
    [contextIpcChannels.filesSnapshot, (event, input) => {
      authorize(event); const value = parse(nodeScopeSchema, input, 'Invalid context node scope')
      return services.filesSnapshot(value.projectId, value.nodeId)
    }],
    [contextIpcChannels.setFileSelection, (event, input) => {
      authorize(event); return services.setFileSelection(parse(setFileSelectionInputSchema, input, 'Invalid file selection input'))
    }],
    [contextIpcChannels.getNote, (event, input) => {
      authorize(event); const value = parse(nodeScopeSchema, input, 'Invalid context node scope')
      return services.getNote(value.projectId, value.nodeId)
    }],
    [contextIpcChannels.saveNote, (event, input) => {
      authorize(event); return services.saveNote(parse(saveNoteInputSchema, input, 'Invalid Note input'))
    }],
    [contextIpcChannels.toggleChecklistItem, (event, input) => {
      authorize(event); return services.toggleChecklistItem(parse(toggleChecklistItemInputSchema, input, 'Invalid checklist input'))
    }],
    [contextIpcChannels.getDiagram, (event, input) => {
      authorize(event); const value = parse(nodeScopeSchema, input, 'Invalid context node scope')
      return services.getDiagram(value.projectId, value.nodeId)
    }],
    [contextIpcChannels.saveDiagram, (event, input) => {
      authorize(event); return services.saveDiagram(parse(saveDiagramInputSchema, input, 'Invalid Diagram input'))
    }],
    [contextIpcChannels.contextForNode, (event, input) => {
      authorize(event); const value = parse(nodeContextSchema, input, 'Invalid context node scope')
      return services.contextForNode(value.projectId, value.nodeId, value.ordinal)
    }],
  ]
  for (const [channel, handler] of handlers) ipcMain.handle(channel, handler)
  return () => { for (const [channel] of handlers) ipcMain.removeHandler(channel) }
}
