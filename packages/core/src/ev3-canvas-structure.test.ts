import { randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createCoreApplication } from './application.js'
import type { BrowserRuntimePort } from '@nodus/orchestration'
import { canvasStructureSchema, emptySessionVisual, sessionVisualSchema } from '@nodus/domain'

class TestPty extends EventEmitter {
  readonly pid = 4242; readonly process = 'synthetic'; kills = 0
  write() {}; resize() {}; pause() {}; resume() {}
  kill() { this.kills++; this.emit('exit', { exitCode: 0 }) }
  onData(listener: (data: string) => void) { this.on('data', listener); return { dispose: () => this.off('data', listener) } }
  onExit(listener: (event: { exitCode: number }) => void) { this.on('exit', listener); return { dispose: () => this.off('exit', listener) } }
}

describe('EV3 atomic Canvas structure', () => {
  it('reports owned Browser startup as live and refuses false stop acknowledgement', async () => {
    let release!: () => void; let entered!: () => void
    const started = new Promise<void>(resolve => { entered = resolve })
    const pending = new Promise<void>(resolve => { release = resolve })
    const browser: BrowserRuntimePort = { async create() { entered(); await pending }, async navigate() {}, async reload() {}, async read() { throw new Error('not used') }, close() {} }
    const app = createCoreApplication({ databasePath: ':memory:', browser }); app.start()
    let creation: Promise<unknown> | undefined
    try {
      const project = await app.projectService.create({ name: 'EV3', workspacePath: process.cwd() })
      const node = await app.canvasService.createNode({ projectId: project.id, type: 'BROWSER', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      creation = app.browserService.create({ projectId: project.id, nodeId: node.id, url: 'https://example.com/', allowedOrigins: ['https://example.com'] })
      await started
      expect(app.canvasStructure.runtime(project.id)).toEqual([{ nodeId: node.id, kind: 'BROWSER', status: 'CREATED', canStop: false }])
      await expect(app.canvasStructure.stopNode({ projectId: project.id, nodeId: node.id })).rejects.toThrow(/starting/i)
    } finally { release(); await creation; await app.stop() }
  })
  it('persists an overview zoom needed to fit a large supported Canvas', () => {
    expect(sessionVisualSchema.safeParse({ ...emptySessionVisual(), viewport: { x: 100, y: 100, zoom: .1 } }).success).toBe(true)
  })
  it('keeps legacy creation and geometry atomic with an existing Canvas document', async () => {
    const app = createCoreApplication({ databasePath: ':memory:' }); app.start()
    try {
      const project = await app.projectService.create({ name: 'EV3', workspacePath: process.cwd() })
      const initial = app.canvasStructure.snapshot(project.id)
      app.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: initial.structure })
      const node = await app.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      expect(app.canvasStructure.snapshot(project.id).structure.nodes[0]?.id).toBe(node.id)
      const version = app.canvasStructure.snapshot(project.id).version
      await app.canvasService.updateNodeGeometry({ projectId: project.id, nodeId: node.id, position: { x: 111, y: 222 }, size: { width: 400, height: 300 } })
      expect(app.canvasStructure.snapshot(project.id).structure.nodes[0]?.position).toEqual({ x: 111, y: 222 })
      expect(app.canvasStructure.snapshot(project.id).version).toBe(version + 1)
      app.database.sqlite.exec("CREATE TRIGGER ev3_legacy_fail BEFORE UPDATE ON canvas_documents BEGIN SELECT RAISE(FAIL, 'simulated disk'); END;")
      await expect(app.canvasService.updateNodeGeometry({ projectId: project.id, nodeId: node.id, position: { x: 999, y: 999 }, size: { width: 400, height: 300 } })).rejects.toThrow()
      expect(app.repositories.nodes.get(node.id)?.position).toEqual({ x: 111, y: 222 })
    } finally { await app.stop() }
  })
  it('validates geometry, frame identities and nesting', () => {
    const id = randomUUID(); const frame = randomUUID()
    const value = { nodes: [{ id, type: 'TERMINAL', position: { x: 0, y: 0 }, size: { width: 260, height: 160 }, frameId: frame }], frames: [{ id: frame, title: 'Frame', position: { x: 0, y: 0 }, size: { width: 320, height: 220 } }], preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: true } }
    expect(canvasStructureSchema.safeParse(value).success).toBe(true)
    expect(canvasStructureSchema.safeParse({ ...value, frames: [{ ...value.frames[0], parentId: frame }] }).success).toBe(false)
    expect(canvasStructureSchema.safeParse({ ...value, frames: [] }).success).toBe(false)
    expect(canvasStructureSchema.safeParse({ ...value, nodes: [{ ...value.nodes[0], size: { width: 200, height: 100 } }] }).success).toBe(false)
    expect(canvasStructureSchema.safeParse({ ...value, nodes: [{ ...value.nodes[0], size: { width: 4000, height: 3000 } }] }).success).toBe(true)
    expect(canvasStructureSchema.safeParse({ ...value, nodes: [value.nodes[0], value.nodes[0]] }).success).toBe(false)
  })
  it('bootstraps legacy geometry, atomically saves, hides reversibly and keeps content/history/runtime', async () => {
    const app = createCoreApplication({ databasePath: ':memory:' }); app.start()
    try {
      const project = await app.projectService.create({ name: 'EV3', workspacePath: process.cwd() })
      const node = await app.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      await app.contextSurfaces.saveNote({ projectId: project.id, nodeId: node.id, markdown: 'preserved', expectedVersion: null })
      const initial = app.canvasStructure.snapshot(project.id)
      const saved = app.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: { ...initial.structure, nodes: [] } })
      expect(saved.version).toBe(1); expect(app.repositories.nodes.get(node.id)).toEqual(node)
      expect(app.repositories.notes.getByNode(project.id, node.id)?.markdown).toBe('preserved')
      expect(() => app.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: initial.structure })).toThrow(/version/i)
      app.canvasStructure.commit({ projectId: project.id, expectedVersion: 1, structure: initial.structure })
      expect(app.canvasStructure.snapshot(project.id).structure.nodes[0]?.id).toBe(node.id)
      expect(app.terminals.listLive()).toHaveLength(0)
      const second = await app.projectService.create({ name: 'Other', workspacePath: process.cwd() })
      expect(() => app.canvasStructure.commit({ projectId: second.id, expectedVersion: 0, structure: initial.structure })).toThrow(/project/i)
    } finally { await app.stop() }
  })
  it('rolls back node creation when the document write fails', async () => {
    const app = createCoreApplication({ databasePath: ':memory:' }); app.start()
    try {
      const project = await app.projectService.create({ name: 'EV3', workspacePath: process.cwd() })
      const initial = app.canvasStructure.snapshot(project.id); const id = randomUUID()
      app.database.sqlite.exec("CREATE TRIGGER ev3_fail BEFORE INSERT ON canvas_documents BEGIN SELECT RAISE(FAIL, 'simulated disk'); END;")
      expect(() => app.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: { ...initial.structure, nodes: [{ id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 }, frameId: null }] } })).toThrow(/Failed query: insert into "canvas_documents"/)
      expect(app.repositories.nodes.get(id)).toBeNull(); expect(app.canvasStructure.snapshot(project.id).version).toBe(0)
    } finally { await app.stop() }
  })
  it('only explicit stop terminates all owned attached processes; Undo and orphan restore never spawn', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-ev3-stop-')); const ptys: TestPty[] = []
    const app = createCoreApplication({ databasePath: join(directory, 'test.sqlite'), terminal: { ptyFactory: { spawn: () => { const pty = new TestPty(); ptys.push(pty); return pty } } } }); app.start()
    try {
      const project = await app.projectService.create({ name: 'EV3', workspacePath: directory })
      const node = await app.canvasService.createNode({ projectId: project.id, type: 'TERMINAL', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      app.terminals.spawn({ projectId: project.id, nodeId: node.id, cwd: directory }); app.terminals.spawn({ projectId: project.id, nodeId: node.id, cwd: directory })
      const initial = app.canvasStructure.snapshot(project.id)
      app.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: { ...initial.structure, nodes: [] } })
      expect(ptys.map(pty => pty.kills)).toEqual([0, 0]); expect(app.canvasStructure.runtime(project.id)[0]).toMatchObject({ status: 'ACTIVE', canStop: true })
      app.canvasStructure.commit({ projectId: project.id, expectedVersion: 1, structure: initial.structure })
      expect(ptys).toHaveLength(2)
      const other = await app.projectService.create({ name: 'Other', workspacePath: directory })
      await expect(app.canvasStructure.stopNode({ projectId: other.id, nodeId: node.id })).rejects.toThrow(/project/)
      await app.canvasStructure.stopNode({ projectId: project.id, nodeId: node.id }); expect(ptys.map(pty => pty.kills)).toEqual([1, 1])
      expect(app.canvasStructure.runtime(project.id)[0]?.status).toBe('STOPPED')
      const stale = { id: randomUUID(), projectId: project.id, nodeId: node.id, status: 'ACTIVE' as const, cwd: directory, processId: 99999, logPath: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
      app.repositories.terminals.insert(stale)
      expect(app.canvasStructure.runtime(project.id)[0]?.status).toBe('ORPHANED'); expect(ptys).toHaveLength(2)
    } finally { await app.stop() }
  })
  it('rejects using a retained node identity as a Frame', async () => {
    const app = createCoreApplication({ databasePath: ':memory:' }); app.start()
    try {
      const project = await app.projectService.create({ name: 'EV3', workspacePath: process.cwd() })
      const node = await app.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      const initial = app.canvasStructure.snapshot(project.id)
      expect(() => app.canvasStructure.commit({ projectId: project.id, expectedVersion: 0, structure: { ...initial.structure, nodes: [], frames: [{ id: node.id, title: 'Collision', position: { x: 0, y: 0 }, size: { width: 320, height: 220 } }] } })).toThrow(/identity/)
    } finally { await app.stop() }
  })
})
