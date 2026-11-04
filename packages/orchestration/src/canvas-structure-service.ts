import { canvasCommitInputSchema, canvasNodeScopeSchema, defaultCanvasPreferences, entityIdSchema, NODE_MIN_SIZE, type Node, type CanvasCommitInput, type CanvasDocument, type CanvasRuntimeItem } from '@nodus/domain'
import type { CanvasStructureRepository, NodeRepository, ProjectRepository } from '@nodus/persistence'

export class CanvasStructureService {
  constructor(private readonly d: { store: CanvasStructureRepository; nodes: NodeRepository; projects: ProjectRepository; clock: () => string; runtime: (projectId: string) => CanvasRuntimeItem[]; stop: (projectId: string, nodeId: string) => Promise<void>; isPurged?: (id: string) => boolean }) {}
  private project(projectId: string) { const project = this.d.projects.get(entityIdSchema.parse(projectId)); if (!project) throw new Error('Canvas project not found'); return project }
  snapshot(projectId: string): CanvasDocument {
    const project = this.project(projectId)
    return this.d.store.get(projectId) ?? { projectId, version: 0, updatedAt: project.updatedAt, structure: {
      nodes: this.d.nodes.listByProject(projectId).map(node => ({ id: node.id, type: node.type, position: node.position, size: { width: Math.max(node.size.width, NODE_MIN_SIZE[node.type].width), height: Math.max(node.size.height, NODE_MIN_SIZE[node.type].height) }, frameId: null })), frames: [], preferences: defaultCanvasPreferences(),
    } }
  }
  commit(input: CanvasCommitInput): CanvasDocument {
    const value = canvasCommitInputSchema.parse(input); this.project(value.projectId)
    return this.d.store.transaction(() => {
      const current = this.snapshot(value.projectId)
      if (current.version !== value.expectedVersion) throw new Error('Canvas version conflict; current local work must not be overwritten')
      for (const frame of value.structure.frames) if (this.d.nodes.get(frame.id)) throw new Error('Frame identity collides with a retained node')
      const priorFrameIds = new Set(current.structure.frames.map(frame => frame.id))
      if (value.structure.nodes.some(node => priorFrameIds.has(node.id))) throw new Error('Node identity collides with a Frame')
      const now = this.d.clock()
      for (const item of value.structure.nodes) {
        if (this.d.isPurged?.(item.id)) throw new Error('TRASH_PERMANENTLY_DELETED')
        const existing = this.d.nodes.get(item.id)
        if (existing) {
          if (existing.projectId !== value.projectId || existing.type !== item.type) throw new Error('Canvas node does not belong to project/type')
          if (JSON.stringify(existing.position) !== JSON.stringify(item.position) || JSON.stringify(existing.size) !== JSON.stringify(item.size)) this.d.nodes.updateGeometry(item.id, value.projectId, item.position, item.size, now)
        } else this.d.nodes.insert({ id: item.id, projectId: value.projectId, type: item.type, position: item.position, size: item.size, configuration: { title: item.type.charAt(0) + item.type.slice(1).toLowerCase() }, visualState: { status: 'IDLE' }, createdAt: now, updatedAt: now })
      }
      // Omitted node rows and their content/history/process references remain intact.
      const saved = { projectId: value.projectId, version: current.version + 1, structure: value.structure, updatedAt: now }
      this.d.store.save(saved); return saved
    })
  }
  runtime(projectId: string): CanvasRuntimeItem[] { this.project(projectId); return this.d.runtime(projectId) }
  /** Legacy writes share the document transaction without resurrecting soft-hidden rows. */
  persistLegacyNode(node: Node, created: boolean): Node {
    this.project(node.projectId)
    this.d.store.transaction(() => {
      if (this.d.isPurged?.(node.id)) throw new Error('TRASH_PERMANENTLY_DELETED')
      const document = this.d.store.get(node.projectId)
      if (document?.structure.frames.some(frame => frame.id === node.id)) throw new Error('Node identity collides with a Frame')
      if (created) this.d.nodes.insert(node)
      else this.d.nodes.updateGeometry(node.id, node.projectId, node.position, node.size, node.updatedAt)
      if (!document) return this.snapshot(node.projectId)
      const item = { id: node.id, type: node.type, position: node.position, size: { width: Math.max(node.size.width, NODE_MIN_SIZE[node.type].width), height: Math.max(node.size.height, NODE_MIN_SIZE[node.type].height) }, frameId: null }
      const nodes = created ? [...document.structure.nodes, item] : document.structure.nodes.map(prior => prior.id === node.id ? { ...item, frameId: prior.frameId } : prior)
      const saved = { ...document, version: document.version + 1, updatedAt: node.updatedAt, structure: { ...document.structure, nodes } }
      this.d.store.save(saved); return saved
    })
    return node
  }
  async stopNode(input: { projectId: string; nodeId: string }): Promise<void> {
    const scope = canvasNodeScopeSchema.parse(input); this.project(scope.projectId)
    if (this.d.nodes.get(scope.nodeId)?.projectId !== scope.projectId) throw new Error('Node does not belong to project')
    await this.d.stop(scope.projectId, scope.nodeId)
  }
}
