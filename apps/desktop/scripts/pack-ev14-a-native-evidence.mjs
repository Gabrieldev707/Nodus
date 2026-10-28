/* global Buffer, console, process */
import { createHash } from 'node:crypto'
import { mkdir, open, readFile, readdir } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { gzipSync, gunzipSync } from 'node:zlib'

const root = resolve(import.meta.dirname, '../../..')
const runtime = join(root, 'docs/evidence/ev14/a/runtime')
const archiveDir = join(root, 'docs/evidence/ev14/a/archives')
const archivePath = join(archiveDir, 'native-runtime-evidence.jsonl.gz')
const manifestPath = join(archiveDir, 'native-runtime-evidence.manifest.json')
const sha = bytes => createHash('sha256').update(bytes).digest('hex')

async function filesUnder(directory) {
  const result = []
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) result.push(...await filesUnder(path))
    else if (entry.isFile()) result.push(path)
  }
  return result
}

async function expectedEntries() {
  const runs = (await readdir(runtime, { withFileTypes: true }))
    .filter(entry => entry.isDirectory() && entry.name.startsWith('native-sanity-'))
    .map(entry => entry.name).sort()
  const paths = (await Promise.all(runs.map(run => filesUnder(join(runtime, run))))).flat().sort()
  return Promise.all(paths.map(async path => {
    const bytes = await readFile(path)
    return { path: relative(root, path).replaceAll('\\', '/'), sha256: sha(bytes), bytes: bytes.length, content: bytes.toString('utf8') }
  }))
}

const entries = await expectedEntries()
if (!entries.length || entries.some(entry => !entry.path.endsWith('.json'))) throw new Error('INVALID_EV14_NATIVE_ARCHIVE_INPUT')
const lines = Buffer.from(entries.map(entry => JSON.stringify(entry)).join('\n') + '\n')
const compressed = gzipSync(lines, { level: 9, mtime: 0 })
const manifest = { schema: 'EV14_A_NON_ACCEPTANCE_ARCHIVE_V1', purpose: 'NON_ACCEPTANCE', classification: 'HARNESS_SANITY_ONLY',
  archive: relative(root, archivePath).replaceAll('\\', '/'), archiveSha256: sha(compressed), uncompressedSha256: sha(lines),
  entries: entries.map(({ path, sha256, bytes }) => ({ path, sha256, bytes })) }
if (process.argv[2] === '--pack') {
  await mkdir(archiveDir, { recursive: true })
  for (const [path, bytes] of [[archivePath, compressed], [manifestPath, Buffer.from(JSON.stringify(manifest, null, 2) + '\n')]]) {
    const handle = await open(path, 'wx')
    try { await handle.writeFile(bytes); await handle.sync() } finally { await handle.close() }
  }
} else if (process.argv[2] === '--verify') {
  const stored = await readFile(archivePath)
  const savedManifest = JSON.parse(await readFile(manifestPath, 'utf8'))
  if (sha(stored) !== manifest.archiveSha256 || JSON.stringify(savedManifest) !== JSON.stringify(manifest)
    || sha(gunzipSync(stored)) !== manifest.uncompressedSha256) throw new Error('EV14_NATIVE_ARCHIVE_INTEGRITY_FAILED')
} else throw new Error('USE_--pack_OR_--verify')
console.log(JSON.stringify({ status: 'PASS', mode: process.argv[2], files: entries.length, sourceBytes: entries.reduce((sum, entry) => sum + entry.bytes, 0), archiveBytes: compressed.length, archiveSha256: manifest.archiveSha256 }))
