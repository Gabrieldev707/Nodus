import { createHash } from 'node:crypto'
import { readdir, readFile, stat, writeFile } from 'node:fs/promises'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const sourceRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const operationalRoot = 'C:/Dev/Nodus'
const output = join(sourceRoot, 'docs/evolution/EV_GATE10_INTEGRITY.json')
const roots = ['apps/desktop/electron', 'apps/desktop/src', 'apps/desktop/scripts', 'packages', 'scripts']
const rootFiles = ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json', 'eslint.config.mjs']
const extensions = new Set(['.ts', '.tsx', '.cts', '.mjs', '.ps1', '.json', '.css', '.html', '.md', '.yaml', '.yml'])
const excluded = new Set(['node_modules', 'dist', 'dist-electron', 'coverage', '.git'])
const sha256 = value => createHash('sha256').update(value).digest('hex')

async function walk(base, current, entries) {
  for (const item of await readdir(current, { withFileTypes: true })) {
    if (excluded.has(item.name)) continue
    const absolute = join(current, item.name)
    if (item.isDirectory()) await walk(base, absolute, entries)
    else if (extensions.has(extname(item.name))) {
      const bytes = await readFile(absolute)
      entries.push({ path: relative(base, absolute).replaceAll('\\', '/'), bytes: bytes.length, sha256: sha256(bytes) })
    }
  }
}

async function implementationManifest(base) {
  const entries = []
  for (const root of roots) await walk(base, join(base, root), entries)
  for (const file of rootFiles) {
    const bytes = await readFile(join(base, file))
    entries.push({ path: file, bytes: bytes.length, sha256: sha256(bytes) })
  }
  entries.sort((left, right) => left.path.localeCompare(right.path))
  return { entries, aggregateSha256: sha256(entries.map(entry => `${entry.path}\0${entry.bytes}\0${entry.sha256}\n`).join('')) }
}

async function evidenceManifest(path) {
  const entries = []
  async function visit(current) {
    for (const item of await readdir(current, { withFileTypes: true })) {
      const absolute = join(current, item.name)
      if (item.isDirectory()) await visit(absolute)
      else {
        const bytes = await readFile(absolute)
        entries.push({ path: relative(sourceRoot, absolute).replaceAll('\\', '/'), bytes: bytes.length, sha256: sha256(bytes) })
      }
    }
  }
  await visit(path)
  entries.sort((left, right) => left.path.localeCompare(right.path))
  return { entries, aggregateSha256: sha256(entries.map(entry => `${entry.path}\0${entry.bytes}\0${entry.sha256}\n`).join('')) }
}

const source = await implementationManifest(sourceRoot)
const operational = await implementationManifest(operationalRoot)
const sourceMap = new Map(source.entries.map(entry => [entry.path, entry]))
const operationalMap = new Map(operational.entries.map(entry => [entry.path, entry]))
const missingOperational = [...sourceMap.keys()].filter(path => !operationalMap.has(path))
const extraOperational = [...operationalMap.keys()].filter(path => !sourceMap.has(path))
const hashMismatches = [...sourceMap.entries()].filter(([path, entry]) => operationalMap.has(path) && operationalMap.get(path).sha256 !== entry.sha256).map(([path]) => path)
const evidence = await evidenceManifest(join(sourceRoot, 'docs/evidence/ev10'))
const bundles = []
for (const name of await readdir(join(operationalRoot, 'apps/desktop/dist/assets'))) {
  if (!/^index-.*\.(?:js|css)$/u.test(name)) continue
  const path = join(operationalRoot, 'apps/desktop/dist/assets', name)
  const bytes = await readFile(path)
  bundles.push({ file: name, sha256: sha256(bytes), bytes: (await stat(path)).size })
}
const parity = !missingOperational.length && !extraOperational.length && !hashMismatches.length && source.aggregateSha256 === operational.aggregateSha256
const result = {
  gate: 'EV-GATE 10 — Notifications', status: parity ? 'PASS' : 'FAIL', generatedAt: new Date().toISOString(), baselineCommit: 'f935c052ca9eb3e417301c039127c8c0ec172573',
  sourceOperationalParity: { status: parity ? 'PASS' : 'FAIL', sourceFiles: source.entries.length, operationalFiles: operational.entries.length, missingOperational, extraOperational, hashMismatches, sourceAggregateSha256: source.aggregateSha256, operationalAggregateSha256: operational.aggregateSha256 },
  evidence: { root: 'docs/evidence/ev10', files: evidence.entries.length, aggregateSha256: evidence.aggregateSha256 },
  buildBundles: bundles.sort((left, right) => left.file.localeCompare(right.file)),
  finalEvidence: {
    acceptance: 'docs/evidence/ev10/acceptance-2026-09-11T22-08-55.847Z',
    performance: 'docs/evidence/ev10/performance-EV10-NOTIFICATIONS-PERF-V1-2026-09-11T22-09-50.927Z',
    quality: 'docs/evidence/ev10/quality-2026-09-11T22-20-22.162Z',
    regression: 'docs/evidence/ev10/regression-2026-09-11T22-23-38.535Z',
    audits: 'docs/evidence/ev10/audits-2026-09-11',
  },
}
await writeFile(output, `${JSON.stringify(result, null, 2)}\n`)
process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
