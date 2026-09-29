import { createHash } from 'node:crypto'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'

const sourceRoot = resolve(import.meta.dirname, '..')
const operationalRoot = 'C:\\Dev\\Nodus'
const output = join(sourceRoot, 'docs/evolution/EV_GATE8_RECONCILIATION_INTEGRITY.json')
const excludedDirectories = new Set(['.git', '.pnpm-store', '.superpowers', 'node_modules', 'dist', 'dist-electron', 'docs'])
const excludedFiles = new Set(['docs/evolution/EV_GATE8_RECONCILIATION_INTEGRITY.json'])

const sha256 = value => createHash('sha256').update(value).digest('hex')
async function files(root, directory = root) {
  const result = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = join(directory, entry.name)
    const path = relative(root, absolute).replaceAll('\\', '/')
    if (entry.isDirectory()) {
      if (excludedDirectories.has(entry.name) || path === 'docs/evidence') continue
      result.push(...await files(root, absolute))
    } else if (entry.isFile() && !excludedFiles.has(path) && !path.endsWith('.md') && !path.endsWith('.tsbuildinfo')) result.push(path)
  }
  return result.sort()
}
async function manifest(root, paths) {
  const entries = []
  for (const path of paths) entries.push({ path, sha256: sha256(await readFile(join(root, path))) })
  return { entries, aggregateSha256: sha256(entries.map(entry => `${entry.path}\0${entry.sha256}\n`).join('')) }
}
async function evidenceManifest(paths) {
  const entries = []
  for (const path of paths) {
    const absolute = join(sourceRoot, path)
    const info = await stat(absolute)
    if (info.isDirectory()) {
      const nested = await (async function walk(directory) {
        const found = []
        for (const entry of await readdir(directory, { withFileTypes: true })) {
          const child = join(directory, entry.name)
          if (entry.isDirectory()) found.push(...await walk(child))
          else if (entry.isFile()) found.push(relative(sourceRoot, child).replaceAll('\\', '/'))
        }
        return found
      })(absolute)
      entries.push(...nested)
    } else entries.push(path.replaceAll('\\', '/'))
  }
  return manifest(sourceRoot, [...new Set(entries)].sort())
}

const sourcePaths = await files(sourceRoot)
const operationalPaths = await files(operationalRoot)
const source = await manifest(sourceRoot, sourcePaths)
const operational = await manifest(operationalRoot, operationalPaths)
const sourceMap = new Map(source.entries.map(entry => [entry.path, entry.sha256]))
const operationalMap = new Map(operational.entries.map(entry => [entry.path, entry.sha256]))
const missingOperational = sourcePaths.filter(path => !operationalMap.has(path))
const extraOperational = operationalPaths.filter(path => !sourceMap.has(path))
const hashMismatches = sourcePaths.filter(path => operationalMap.has(path) && sourceMap.get(path) !== operationalMap.get(path))
const evidencePaths = [
  'docs/evidence/ev8/reconciliation-2026-09-11T14-48-46.830Z',
  'docs/evidence/ev9/native-2026-09-11T16-14-12.376Z',
  'docs/evidence/ev9/native-2026-09-11T16-15-09.978Z',
  'docs/evidence/ev9/native-2026-09-11T16-16-55.599Z',
  'docs/evidence/ev9/native-2026-09-11T16-34-11.669Z',
  'docs/evidence/ev9/benchmark-2026-09-11T16-18-23.497Z',
  'docs/evidence/ev9/profile-log-2026-09-11T16-22-05.277Z',
  'docs/evidence/ev9/benchmark-2026-09-11T16-28-22.359Z',
  'docs/evidence/ev9/benchmark-2026-09-11T16-35-34.629Z',
  'docs/evidence/ev9/quality-2026-09-11T16-42-00.984Z',
  'docs/evidence/ev9/regression-2026-09-11T16-45-43.451Z',
]
const evidence = await evidenceManifest(evidencePaths)
const bundles = []
for (const name of await readdir(join(operationalRoot, 'apps/desktop/dist/assets'))) {
  if (!/^index-.*\.(?:js|css)$/u.test(name)) continue
  const bytes = await readFile(join(operationalRoot, 'apps/desktop/dist/assets', name))
  bundles.push({ file: name, sha256: sha256(bytes), bytes: bytes.length })
}
const parityStatus = !missingOperational.length && !extraOperational.length && !hashMismatches.length && source.aggregateSha256 === operational.aggregateSha256 ? 'PASS' : 'FAIL'
const result = {
  gate: 'EV-GATE 8 retrospective reconciliation / EV8 to EV9 integration', status: parityStatus === 'PASS' ? 'PASS' : 'FAIL',
  generatedAt: new Date().toISOString(), baselineCommit: 'f935c052ca9eb3e417301c039127c8c0ec172573',
  sourceOperationalParity: { status: parityStatus, sourceFiles: source.entries.length, operationalFiles: operational.entries.length,
    missingOperational, extraOperational, hashMismatches, sourceAggregateSha256: source.aggregateSha256, operationalAggregateSha256: operational.aggregateSha256 },
  evidence: { roots: evidencePaths, files: evidence.entries.length, aggregateSha256: evidence.aggregateSha256 },
  buildBundles: bundles.sort((left, right) => left.file.localeCompare(right.file)),
  finalEvidence: {
    quality: 'docs/evidence/ev9/quality-2026-09-11T16-42-00.984Z', native: 'docs/evidence/ev9/native-2026-09-11T16-34-11.669Z',
    performance: 'docs/evidence/ev9/benchmark-2026-09-11T16-35-34.629Z', regression: 'docs/evidence/ev9/regression-2026-09-11T16-45-43.451Z',
    audits: 'docs/evidence/ev8/reconciliation-2026-09-11T14-48-46.830Z',
  },
}
await writeFile(output, `${JSON.stringify(result, null, 2)}\n`)
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
import process from 'node:process'
