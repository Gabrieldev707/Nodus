import type { NodeType } from '@nodus/domain'

interface FixtureProject {
  readonly id: string
  readonly name: string
  readonly workspacePath: string
}

interface FixtureNode { readonly id: string; readonly type: NodeType }

export interface CanvasFixtureServices {
  readonly projectService: {
    list(): readonly FixtureProject[]
    create(input: { readonly name: string; readonly workspacePath: string }): Promise<FixtureProject>
  }
  readonly canvasService: {
    snapshot(projectId: string): { readonly nodes: readonly FixtureNode[] }
    createNode(input: {
      readonly projectId: string
      readonly type: NodeType
      readonly position: { readonly x: number; readonly y: number }
      readonly size: { readonly width: number; readonly height: number }
    }): Promise<FixtureNode>
    createConnection(input: {
      readonly projectId: string
      readonly sourceNodeId: string
      readonly targetNodeId: string
    }): Promise<unknown>
  }
}

const layout: ReadonlyArray<{ readonly type: NodeType; readonly x: number; readonly y: number }> = [
  { type: 'CONVERSATION', x: 80, y: 90 },
  { type: 'TERMINAL', x: 430, y: 80 },
  { type: 'NOTE', x: 790, y: 90 },
  { type: 'DIAGRAM', x: 240, y: 380 },
  { type: 'FILES', x: 600, y: 390 },
  { type: 'BROWSER', x: 950, y: 370 },
]

export async function ensureCanvasFixture(services: CanvasFixtureServices, workspacePath: string): Promise<FixtureProject> {
  const existing = services.projectService.list().find((project) => project.workspacePath === workspacePath)
  const project = existing ?? await services.projectService.create({ name: 'Nodus', workspacePath })
  if (services.canvasService.snapshot(project.id).nodes.length > 0) return project

  const nodes: FixtureNode[] = []
  for (const item of layout) {
    nodes.push(await services.canvasService.createNode({
      projectId: project.id,
      type: item.type,
      position: { x: item.x, y: item.y },
      size: { width: 280, height: 180 },
    }))
  }
  const routes = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5]] as const
  for (const [sourceIndex, targetIndex] of routes) {
    await services.canvasService.createConnection({
      projectId: project.id,
      sourceNodeId: nodes[sourceIndex]!.id,
      targetNodeId: nodes[targetIndex]!.id,
    })
  }
  return project
}
