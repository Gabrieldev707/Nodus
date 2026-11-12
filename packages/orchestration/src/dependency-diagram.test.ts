import { mkdtemp, mkdir, writeFile, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { generateDependencyDiagram } from './dependency-diagram.js'

const roots: string[] = []
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))) })
const fixture = async () => { const root = await mkdtemp(join(tmpdir(), 'nodus-import-map-')); roots.push(root); return root }

describe('dependency map', () => {
  it('reads ESM, re-exports, require and literal dynamic imports without running code or parsing comments as imports', async () => {
    const root = await fixture()
    await mkdir(join(root, 'src'))
    await writeFile(join(root, 'src/a.ts'), `import { b } from './b.js'; export * from './c'; const d = require('./d.cjs'); void import('./d.cjs'); import x from 'pkg'; import y from './missing'; // import './comment'\nconst fake = "require('./string')"; throw new Error('must not run')`)
    for (const name of ['b.ts', 'c/index.ts', 'd.cjs']) {
      if (name.includes('/')) await mkdir(join(root, 'src/c'))
      await writeFile(join(root, 'src', name), 'export const b = 1')
    }
    const graph = await generateDependencyDiagram(root)
    expect(graph.elements.map(e => e.label)).toEqual(['src/a.ts', 'src/b.ts', 'src/c/index.ts', 'src/d.cjs'])
    expect(graph.edges).toHaveLength(3)
    expect(graph.externalImports).toBe(1)
    expect(graph.unresolvedImports).toBe(1)
    for (const edge of graph.edges) expect(graph.elements.find(e => e.id === edge.sourceId)!.geometry!.x).toBeLessThan(graph.elements.find(e => e.id === edge.targetId)!.geometry!.x)
    expect(await generateDependencyDiagram(root)).toEqual(graph)
  })
  it('lays out cycles without dropping relationships or overlapping nodes', async () => {
    const root = await fixture()
    await writeFile(join(root, 'a.ts'), "import './b'; import './c'")
    await writeFile(join(root, 'b.ts'), "import './a'")
    await writeFile(join(root, 'c.ts'), 'export const value = 1')
    const graph = await generateDependencyDiagram(root)
    expect(graph.edges).toHaveLength(3)
    expect(new Set(graph.elements.map(e => `${e.geometry!.x}:${e.geometry!.y}`)).size).toBe(3)
  })
  it('does not follow links outside the workspace or resolve imports outside it', async () => {
    const root = await fixture(), outside = await fixture()
    await writeFile(join(outside, 'secret.ts'), 'export const secret = 1')
    await symlink(outside, join(root, 'linked'), process.platform === 'win32' ? 'junction' : 'dir')
    await writeFile(join(root, 'a.ts'), `import './linked/secret'; import '../${outside.split(/[\\/]/u).at(-1)}/secret'`)
    const graph = await generateDependencyDiagram(root)
    expect(graph.elements.map(e => e.label)).toEqual(['a.ts'])
    expect(graph.edges).toEqual([])
    expect(graph.unresolvedImports).toBe(2)
  })
})
