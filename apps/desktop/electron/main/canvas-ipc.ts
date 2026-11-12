import {
  updateCanvasConnectionInputSchema,
  type UpdateCanvasConnectionInput,
  createCanvasConnectionInputSchema,
  deleteCanvasConnectionInputSchema,
  createCanvasNodeInputSchema,
  entityIdSchema,
  updateCanvasNodeGeometryInputSchema,
  type Connection,
  type CreateCanvasConnectionInput,
  type DeleteCanvasConnectionInput,
  type CreateCanvasNodeInput,
  type Node,
  type Project,
  type UpdateCanvasNodeGeometryInput,
} from '@nodus/domain'
import type { CanvasSnapshot } from '@nodus/orchestration'

export const canvasIpcChannels = Object.freeze({
  listProjects: 'nodus:projects:list',
  openProject: 'nodus:projects:open',
  snapshot: 'nodus:canvas:snapshot',
  createNode: 'nodus:canvas:create-node',
  updateNodeGeometry: 'nodus:canvas:update-node-geometry',
  createConnection: 'nodus:canvas:create-connection',
  deleteConnection: 'nodus:canvas:delete-connection',
  updateConnection: 'nodus:canvas:update-connection',
})

export interface CanvasIpcMain {
  handle(channel: string, handler: (event: unknown, input?: unknown) => unknown): void
  removeHandler(channel: string): void
}

export interface CanvasIpcServices {
  listProjects(): readonly Project[] | Promise<readonly Project[]>
  openProject(): Project | null | Promise<Project | null>
  snapshot(projectId: string): CanvasSnapshot | Promise<CanvasSnapshot>
  createNode(input: CreateCanvasNodeInput): Node | Promise<Node>
  updateNodeGeometry(input: UpdateCanvasNodeGeometryInput): Node | Promise<Node>
  createConnection(input: CreateCanvasConnectionInput): Connection | Promise<Connection>
  deleteConnection(input: DeleteCanvasConnectionInput): boolean | Promise<boolean>
  updateConnection?(input: UpdateCanvasConnectionInput): Connection | Promise<Connection>
}

export function registerCanvasIpc(
  ipcMain: CanvasIpcMain,
  services: CanvasIpcServices,
  isTrustedSender: (event: unknown) => boolean,
): () => void {
  const authorize = (event: unknown) => {
    if (!isTrustedSender(event)) throw new Error('Untrusted Canvas IPC sender')
  }
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [canvasIpcChannels.updateConnection, (event, input) => {
      authorize(event)
      const parsed = updateCanvasConnectionInputSchema.safeParse(input)
      if (!parsed.success) throw new Error('Invalid Canvas connection settings')
      if (!services.updateConnection) throw new Error('Connection settings unavailable')
      return services.updateConnection(parsed.data)
    }],
    [canvasIpcChannels.listProjects, (event, input) => { authorize(event); if (input !== undefined) throw new Error('Project list input is not accepted'); return services.listProjects() }],
    [canvasIpcChannels.openProject, (event, input) => { authorize(event); if (input !== undefined) throw new Error('Project folder input is not accepted'); return services.openProject() }],
    [canvasIpcChannels.snapshot, (event, input) => {
      authorize(event)
      const parsed = entityIdSchema.safeParse(input)
      if (!parsed.success) throw new Error('Invalid Canvas project id')
      return services.snapshot(parsed.data)
    }],
    [canvasIpcChannels.createNode, (event, input) => {
      authorize(event)
      const parsed = createCanvasNodeInputSchema.safeParse(input)
      if (!parsed.success) throw new Error('Invalid Canvas node input')
      return services.createNode(parsed.data)
    }],
    [canvasIpcChannels.updateNodeGeometry, (event, input) => {
      authorize(event)
      const parsed = updateCanvasNodeGeometryInputSchema.safeParse(input)
      if (!parsed.success) throw new Error('Invalid Canvas geometry input')
      return services.updateNodeGeometry(parsed.data)
    }],
    [canvasIpcChannels.createConnection, (event, input) => {
      authorize(event)
      const parsed = createCanvasConnectionInputSchema.safeParse(input)
      if (!parsed.success) throw new Error('Invalid Canvas connection input')
      return services.createConnection(parsed.data)
    }],
    [canvasIpcChannels.deleteConnection, (event, input) => {
      authorize(event)
      const parsed = deleteCanvasConnectionInputSchema.safeParse(input)
      if (!parsed.success) throw new Error('Invalid Canvas connection deletion')
      return services.deleteConnection(parsed.data)
    }],
  ]
  for (const [channel, handler] of handlers) ipcMain.handle(channel, handler)
  return () => { for (const [channel] of handlers) ipcMain.removeHandler(channel) }
}
