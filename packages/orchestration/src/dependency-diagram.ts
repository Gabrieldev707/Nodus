import { createHash } from 'node:crypto'
import { readFileSync, realpathSync } from 'node:fs'
import { lstat, readdir, readFile, realpath } from 'node:fs/promises'
import { isAbsolute, join, relative, sep } from 'node:path'
import type { DependencyDiagram, DiagramEdge, DiagramElement } from '@nodus/domain'
import type { Node as SyntaxNode } from 'typescript'

const excluded = new Set(['node_modules', 'dist', 'dist-electron', 'build', 'coverage', 'release', 'vendor'])
const sourceExtension = /\.(?:[cm]?[jt]s|[jt]sx)$/iu
const key = (path: string) => process.platform === 'win32' ? path.replaceAll('\\', '/').toLowerCase() : path
const inside = (root: string, path: string) => {
  const rel = relative(root, path)
  return rel === '' || !isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`)
}
const id = (prefix: string, value: string) => `${prefix}_${createHash('sha256').update(value).digest('hex').slice(0, 24)}`

// Collapse cycles before layering so arrows between components run left to right.
function layout(elements: DiagramElement[], edges: readonly DiagramEdge[]): DiagramElement[] {
  const adjacency = new Map(elements.map(element => [element.id, [] as string[]]))
  for (const edge of edges) adjacency.get(edge.sourceId)!.push(edge.targetId)
  let cursor = 0
  const indices = new Map<string, number>(), low = new Map<string, number>(), stack: string[] = [], active = new Set<string>()
  const components: string[][] = []
  const visit = (node: string) => {
    indices.set(node, cursor); low.set(node, cursor++); stack.push(node); active.add(node)
    for (const target of adjacency.get(node)!) {
      if (!indices.has(target)) { visit(target); low.set(node, Math.min(low.get(node)!, low.get(target)!)) }
      else if (active.has(target)) low.set(node, Math.min(low.get(node)!, indices.get(target)!))
    }
    if (low.get(node) === indices.get(node)) {
      const component: string[] = []
      let target: string
      do { target = stack.pop()!; active.delete(target); component.push(target) } while (target !== node)
      components.push(component)
    }
  }
  for (const element of elements) if (!indices.has(element.id)) visit(element.id)
  const owner = new Map(components.flatMap((component, index) => component.map(node => [node, index] as const)))
  const ranks = new Map<number, number>()
  const rank = (component: number): number => {
    if (ranks.has(component)) return ranks.get(component)!
    const targets = components[component]!.flatMap(node => adjacency.get(node)!).map(node => owner.get(node)!).filter(target => target !== component)
    const value = targets.length ? 1 + Math.max(...targets.map(rank)) : 0
    ranks.set(component, value); return value
  }
  const maxRank = Math.max(0, ...components.map((_, index) => rank(index)))
  const rows = new Map<number, number>()
  return elements.map(element => {
    const column = maxRank - rank(owner.get(element.id)!), row = rows.get(column) ?? 0
    rows.set(column, row + 1)
    return { ...element, geometry: { x: 48 + column * 320, y: 48 + row * 140, width: 220, height: 88, rotation: 0 } }
  })
}

/** Read-only JS/TS graph. No project config, package script or source is executed. */
export async function generateDependencyDiagram(workspace: string): Promise<DependencyDiagram> {
  const root = await realpath(workspace), paths: string[] = []
  let entries = 0, skippedFiles = 0
  const walk = async (directory: string, depth: number): Promise<void> => {
    if (depth > 12) throw new Error('Dependency map exceeds the 12-level limit')
    for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.name.startsWith('.') || entry.isSymbolicLink() || entry.isDirectory() && excluded.has(entry.name)) continue
      if (++entries > 10_000) throw new Error('Dependency map exceeds the 10000-entry limit')
      const path = join(directory, entry.name)
      if (entry.isDirectory()) await walk(path, depth + 1)
      else if (entry.isFile() && sourceExtension.test(entry.name) && !/\.d\.[cm]?ts$/iu.test(entry.name)) {
        const localPath = relative(root, path).split(sep).join('/')
        if (localPath.length > 200 || (await lstat(path)).size > 1_000_000) { skippedFiles++; continue }
        if (paths.length >= 500) throw new Error('Dependency map exceeds the 500-file limit')
        paths.push(path)
      }
    }
  }
  await walk(root, 0)
  // Load the parser only when requested, keeping it off the app startup path.
  const ts = await import('typescript')
  const allowed = new Set(paths.map(path => key(path)))
  const safePath = (path: string): string | null => {
    try { const actual = realpathSync(path); return inside(root, actual) && allowed.has(key(actual)) ? actual : null } catch { return null }
  }
  const host = {
    fileExists: (path: string) => safePath(path) !== null,
    readFile: (path: string) => { const actual = safePath(path); return actual ? readFileSync(actual, 'utf8') : undefined },
  }
  const options = { allowJs: true, moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.Preserve }
  const elements: DiagramElement[] = paths.map((path, index) => ({
    id: id('file', relative(root, path).split(sep).join('/')), kind: 'ROUNDED_RECTANGLE', label: relative(root, path).split(sep).join('/'),
    geometry: { x: 48 + index % 4 * 260, y: 48 + Math.floor(index / 4) * 140, width: 220, height: 88, rotation: 0 },
    style: { fill: '#f4f5f7', stroke: '#626975', strokeWidth: 1.5, textColor: '#17191d' }, parentId: null, zIndex: index,
  }))
  const byPath = new Map(paths.map((path, index) => [key(path), elements[index]!.id]))
  const edges = new Map<string, DiagramEdge>()
  let externalImports = 0, unresolvedImports = 0
  for (const path of paths) {
    const actual = await realpath(path)
    if (!inside(root, actual) || key(actual) !== key(path)) throw new Error('Dependency map source changed outside workspace')
    const text = await readFile(actual, 'utf8')
    const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)
    const imports = new Set<string>()
    const visit = (node: SyntaxNode) => {
      if ((ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier && ts.isStringLiteralLike(node.moduleSpecifier)) imports.add(node.moduleSpecifier.text)
      if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference) && node.moduleReference.expression && ts.isStringLiteralLike(node.moduleReference.expression)) imports.add(node.moduleReference.expression.text)
      if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || ts.isIdentifier(node.expression) && node.expression.text === 'require') && node.arguments[0] && ts.isStringLiteralLike(node.arguments[0])) imports.add(node.arguments[0].text)
      ts.forEachChild(node, visit)
    }
    visit(source)
    for (const specifier of imports) {
      if (!specifier.startsWith('./') && !specifier.startsWith('../')) { externalImports++; continue }
      const resolved = ts.resolveModuleName(specifier, path, options, host).resolvedModule
      const target = resolved && byPath.get(key(resolved.resolvedFileName)), sourceId = byPath.get(key(path))!
      if (!target) { unresolvedImports++; continue }
      if (target === sourceId) { unresolvedImports++; continue }
      const edgeId = id('import', `${sourceId}:${target}`)
      if (!edges.has(edgeId) && edges.size >= 1_000) throw new Error('Dependency map exceeds the 1000-relationship limit')
      edges.set(edgeId, { id: edgeId, sourceId, targetId: target, label: 'importa', kind: 'ARROW' })
    }
  }
  return { title: 'Dependencies', elements: layout(elements, [...edges.values()]), edges: [...edges.values()], externalImports, unresolvedImports, skippedFiles }
}
