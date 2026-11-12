import { canvasNodeScopeSchema, entityIdSchema, NODE_MIN_SIZE, type CanvasDocument, type Node } from '@nodus/domain'
import type { CanvasStructureService } from '@nodus/orchestration'
import type { CanvasTrashRepository, NodeRepository, ProjectRepository } from '@nodus/persistence'

export interface CanvasTrashEntry { readonly id: string; readonly type: Node['type']; readonly title: string; readonly blocker: 'ACTIVE' | 'REFERENCED' | 'HISTORY' | null }

export class CanvasTrashService {
  constructor(private readonly d: { nodes: NodeRepository; projects: ProjectRepository; canvas: CanvasStructureService; store: CanvasTrashRepository; isActive(node: Node): boolean; clock: () => string }) {}
  private hidden(projectId: string, nodeId: string): Node {
    canvasNodeScopeSchema.parse({ projectId, nodeId })
    const node = this.d.nodes.get(nodeId)
    if (!node || node.projectId !== projectId) throw new Error('TRASH_NODE_NOT_FOUND')
    if (this.d.canvas.snapshot(projectId).structure.nodes.some(item => item.id === nodeId)) throw new Error('TRASH_NODE_VISIBLE')
    return node
  }
  list(projectId: string): CanvasTrashEntry[] {
    entityIdSchema.parse(projectId)
    if (!this.d.projects.get(projectId)) throw new Error('TRASH_PROJECT_NOT_FOUND')
    const visible = new Set(this.d.canvas.snapshot(projectId).structure.nodes.map(node => node.id))
    return this.d.nodes.listByProject(projectId).filter(node => !visible.has(node.id)).map(node => ({ id: node.id, type: node.type, title: String(node.configuration['title'] ?? node.type), blocker: this.d.isActive(node) ? 'ACTIVE' : this.d.store.blocker(projectId, node.id) }))
  }
  restore(projectId: string, nodeId: string): CanvasDocument {
    const node = this.hidden(projectId, nodeId), document = this.d.canvas.snapshot(projectId)
    const bottom = Math.max(0, ...document.structure.nodes.map(item => item.position.y + item.size.height), ...document.structure.frames.map(item => item.position.y + item.size.height))
    return this.d.canvas.commit({ projectId, expectedVersion: document.version, structure: { ...document.structure, nodes: [...document.structure.nodes, { id: node.id, type: node.type, position: { x: 0, y: bottom + 80 }, size: { width: Math.max(node.size.width, NODE_MIN_SIZE[node.type].width), height: Math.max(node.size.height, NODE_MIN_SIZE[node.type].height) }, frameId: null }] } })
  }
  purge(projectId: string, nodeId: string): void {
    this.d.store.purge(projectId, nodeId, this.d.clock(), () => {
      const node = this.hidden(projectId, nodeId)
      if (this.d.isActive(node)) throw new Error('TRASH_ACTIVE_PROCESS')
    })
  }
}
