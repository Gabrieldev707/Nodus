import {
  confirmSurfaceHandoffInputSchema,
  entityIdSchema,
  createSurfaceHandoffInputSchema,
  type CreateSurfaceHandoffInput,
  saveDiagramInputSchema,
  saveNoteInputSchema,
  setFileSelectionInputSchema,
  toggleChecklistItemInputSchema,
  type Diagram,
  type DiagramAssetReference,
  type FileSelection,
  type Handoff,
  type Note,
  type SaveDiagramInput,
  type SaveNoteInput,
  type SetFileSelectionInput,
  type ToggleChecklistItemInput,
  type WorkspaceEntry,
  createSourceInputSchema,
  compileSourcesInputSchema,
  setSourceSelectedInputSchema,
  sourceScopeSchema,
} from '@nodus/domain'
import type { ContextSelection, ContextSnapshot } from '@nodus/orchestration'
import type { ContextHandoffService } from '@nodus/orchestration'
import type { SourceService } from '@nodus/orchestration'
import type { ContextSurfaceService } from '@nodus/orchestration'
import { z } from 'zod'

export const contextIpcChannels = Object.freeze({
  filesSnapshot: 'nodus:context:files-snapshot',
  viewFile: 'nodus:context:view-file',
  fileDiff: 'nodus:context:file-diff',
  setFileSelection: 'nodus:context:set-file-selection',
  getNote: 'nodus:context:get-note',
  saveNote: 'nodus:context:save-note',
  toggleChecklistItem: 'nodus:context:toggle-checklist-item',
  getDiagram: 'nodus:context:get-diagram',
  dependencyDiagram: 'nodus:context:dependency-diagram',
  saveDiagram: 'nodus:context:save-diagram',
  chooseDiagramImage: 'nodus:context:choose-diagram-image',
  diagramAssetData: 'nodus:context:diagram-asset-data',
  contextForNode: 'nodus:context:for-node',
  createHandoff: 'nodus:context:create-handoff',
  previewHandoff: 'nodus:context:preview-handoff',
  confirmHandoff: 'nodus:context:confirm-handoff',
  listSources: 'nodus:context:list-sources',
  createSource: 'nodus:context:create-source',
  setSourceSelected: 'nodus:context:set-source-selected',
  removeSource: 'nodus:context:remove-source',
  inspectSource: 'nodus:context:inspect-source',
  compileSources: 'nodus:context:compile-sources',
  listHandoffs: 'nodus:context:list-handoffs',
  handoffSnapshot: 'nodus:context:handoff-snapshot',
})

const nodeScopeSchema = z.object({ projectId: entityIdSchema, nodeId: entityIdSchema })
const nodeContextSchema = nodeScopeSchema.extend({ ordinal: z.number().int().nonnegative().default(0) })
const fileViewSchema = nodeScopeSchema.extend({ path: z.string().min(1).max(4_096) }).strict()
const filesSnapshotSchema = nodeScopeSchema.extend({ directoryPath: z.string().min(1).max(4_096).optional() }).strict()
const diagramAssetSchema = nodeScopeSchema.extend({ artifactRef: z.string().trim().min(1).max(512) })

export interface ContextIpcMain {
  handle(channel: string, handler: (event: unknown, input?: unknown) => unknown): void
  removeHandler(channel: string): void
}

export interface ContextIpcServices {
  filesSnapshot(projectId: string, nodeId: string, directoryPath?: string): readonly WorkspaceEntry[] | Promise<readonly WorkspaceEntry[]>
  viewFile?: ContextSurfaceService['viewFile']
  fileDiff?: ContextSurfaceService['fileDiff']
  setFileSelection(input: SetFileSelectionInput): readonly FileSelection[] | Promise<readonly FileSelection[]>
  getNote(projectId: string, nodeId: string): Note | null | Promise<Note | null>
  saveNote(input: SaveNoteInput): Note | Promise<Note>
  toggleChecklistItem(input: ToggleChecklistItemInput): Note | Promise<Note>
  getDiagram(projectId: string, nodeId: string): Diagram | null | Promise<Diagram | null>
  dependencyDiagram?: ContextSurfaceService['dependencyDiagram']
  saveDiagram(input: SaveDiagramInput): Diagram | Promise<Diagram>
  importDiagramAsset?(projectId: string, nodeId: string, sourcePath: string): DiagramAssetReference | Promise<DiagramAssetReference>
  diagramAssetData?(projectId: string, nodeId: string, artifactRef: string): string | Promise<string>
  contextForNode(projectId: string, nodeId: string, ordinal: number): readonly ContextSelection[] | Promise<readonly ContextSelection[]>
}

export function registerContextIpc(
  ipcMain: ContextIpcMain,
  services: ContextIpcServices,
  isTrustedSender: (event: unknown) => boolean,
  createHandoff: (input: CreateSurfaceHandoffInput) => unknown,
  handoffs?: Pick<ContextHandoffService, 'preview' | 'confirm'>,
  chooseDiagramImage?: () => string | null | Promise<string | null>,
  sources?: Pick<SourceService, 'list' | 'create' | 'setSelected' | 'remove' | 'inspect' | 'compile'>,
  history?: { readonly list: (projectId: string) => readonly Handoff[] | Promise<readonly Handoff[]>; readonly snapshot: (projectId: string, handoffId: string) => ContextSnapshot | Promise<ContextSnapshot> },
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
    [contextIpcChannels.viewFile, (event, input) => {
      authorize(event); const value = parse(fileViewSchema, input, 'Invalid file view scope')
      if (!services.viewFile) throw new Error('Workspace viewer unavailable')
      return services.viewFile(value.projectId, value.nodeId, value.path)
    }],
    [contextIpcChannels.fileDiff, (event, input) => {
      authorize(event); const value = parse(fileViewSchema, input, 'Invalid file diff scope')
      if (!services.fileDiff) throw new Error('Workspace diff unavailable')
      return services.fileDiff(value.projectId, value.nodeId, value.path)
    }],
    [contextIpcChannels.listHandoffs, (event, input) => {
      authorize(event); const value = parse(z.object({ projectId: entityIdSchema }).strict(), input, 'Invalid Handoff project scope')
      if (!history) throw new Error('Handoff history unavailable')
      return history.list(value.projectId)
    }],
    [contextIpcChannels.handoffSnapshot, (event, input) => {
      authorize(event); const value = parse(z.object({ projectId: entityIdSchema, handoffId: entityIdSchema }).strict(), input, 'Invalid Handoff scope')
      if (!history) throw new Error('Handoff history unavailable')
      return history.snapshot(value.projectId, value.handoffId)
    }],
    [contextIpcChannels.listSources, (event, input) => {
      authorize(event); const value = parse(z.object({ projectId: entityIdSchema }).strict(), input, 'Invalid Source project scope')
      if (!sources) throw new Error('Source service unavailable')
      return sources.list(value.projectId)
    }],
    [contextIpcChannels.createSource, (event, input) => {
      authorize(event); if (!sources) throw new Error('Source service unavailable')
      return sources.create(parse(createSourceInputSchema, input, 'Invalid Source input'))
    }],
    [contextIpcChannels.setSourceSelected, (event, input) => {
      authorize(event); if (!sources) throw new Error('Source service unavailable')
      const value = parse(setSourceSelectedInputSchema, input, 'Invalid Source selection input')
      return sources.setSelected(value.projectId, value.sourceId, value.selected)
    }],
    [contextIpcChannels.removeSource, (event, input) => {
      authorize(event); if (!sources) throw new Error('Source service unavailable')
      const value = parse(sourceScopeSchema, input, 'Invalid Source scope')
      return sources.remove(value.projectId, value.sourceId)
    }],
    [contextIpcChannels.inspectSource, (event, input) => {
      authorize(event); if (!sources) throw new Error('Source service unavailable')
      const value = parse(sourceScopeSchema, input, 'Invalid Source scope')
      return sources.inspect(value.projectId, value.sourceId)
    }],
    [contextIpcChannels.compileSources, (event, input) => {
      authorize(event); if (!sources) throw new Error('Source service unavailable')
      const value = parse(compileSourcesInputSchema, input, 'Invalid Source compilation input')
      return sources.compile(value.projectId, value.sourceIds)
    }],
    [contextIpcChannels.previewHandoff, (event, input) => {
      authorize(event)
      const value = parse(createSurfaceHandoffInputSchema, input, 'Invalid context Handoff input')
      if (!handoffs) throw new Error('Handoff preview unavailable')
      return handoffs.preview(value)
    }],
    [contextIpcChannels.confirmHandoff, (event, input) => {
      authorize(event)
      const value = parse(confirmSurfaceHandoffInputSchema, input, 'Invalid Handoff confirmation input')
      if (!handoffs) throw new Error('Handoff preview unavailable')
      return handoffs.confirm(value)
    }],
    [contextIpcChannels.createHandoff, (event, input) => {
      authorize(event); return createHandoff(parse(createSurfaceHandoffInputSchema, input, 'Invalid context Handoff input'))
    }],
    [contextIpcChannels.filesSnapshot, (event, input) => {
      authorize(event); const value = parse(filesSnapshotSchema, input, 'Invalid context node scope')
      return value.directoryPath === undefined
        ? services.filesSnapshot(value.projectId, value.nodeId)
        : services.filesSnapshot(value.projectId, value.nodeId, value.directoryPath)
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
    [contextIpcChannels.dependencyDiagram, (event, input) => {
      authorize(event); const value = parse(nodeScopeSchema.strict(), input, 'Invalid dependency diagram scope')
      if (!services.dependencyDiagram) throw new Error('Dependency map unavailable')
      return services.dependencyDiagram(value.projectId, value.nodeId)
    }],
    [contextIpcChannels.saveDiagram, (event, input) => {
      authorize(event); return services.saveDiagram(parse(saveDiagramInputSchema, input, 'Invalid Diagram input'))
    }],
    [contextIpcChannels.chooseDiagramImage, async (event, input) => {
      authorize(event); const value = parse(nodeScopeSchema, input, 'Invalid context node scope')
      if (!chooseDiagramImage || !services.importDiagramAsset) throw new Error('Diagram image import unavailable')
      const sourcePath = await chooseDiagramImage()
      return sourcePath ? services.importDiagramAsset(value.projectId, value.nodeId, sourcePath) : null
    }],
    [contextIpcChannels.diagramAssetData, (event, input) => {
      authorize(event); const value = parse(diagramAssetSchema, input, 'Invalid Diagram artifact input')
      if (!services.diagramAssetData) throw new Error('Diagram image loading unavailable')
      return services.diagramAssetData(value.projectId, value.nodeId, value.artifactRef)
    }],
    [contextIpcChannels.contextForNode, (event, input) => {
      authorize(event); const value = parse(nodeContextSchema, input, 'Invalid context node scope')
      return services.contextForNode(value.projectId, value.nodeId, value.ordinal)
    }],
  ]
  for (const [channel, handler] of handlers) ipcMain.handle(channel, handler)
  return () => { for (const [channel] of handlers) ipcMain.removeHandler(channel) }
}
