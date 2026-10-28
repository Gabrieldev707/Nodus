/* global process */
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises'
import { relative, resolve } from 'node:path'
import { verifyToolingManifest } from './ev14-d-formal-core.mjs'

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const repo = resolve(import.meta.dirname, '../../..')
const git = process.env.GIT_EXECUTABLE ?? 'git'
const gitRun = args => execFileSync(git, ['-c', `safe.directory=${repo}`, ...args], { cwd: repo, maxBuffer: 32e6 })

export async function generatedRuntimeFiles(root = repo) {
  const entries = []
  async function visit(path, role, accepts) {
    for (const entry of await readdir(resolve(root, path), { withFileTypes: true })) {
      const child = `${path}/${entry.name}`
      if (entry.isDirectory()) await visit(child, role, accepts)
      else if (accepts(child)) {
        const bytes = await readFile(resolve(root, child))
        entries.push({ path: child, role, sha256: sha256(bytes), bytes: bytes.length,
          requirement: 'REQUIRED_FOR_FORMAL_RUN', classification: 'UNKNOWN' })
      }
    }
  }
  // Renderer URLs can load HTML, chunks, fonts and brand assets. Attribution is not executed.
  await visit('apps/desktop/dist', 'RENDERER_BUILD', p => !p.endsWith('.md'))
  // Native JS closure and CJS preload; declaration/source maps are not execution identity.
  await visit('apps/desktop/dist-electron', 'NATIVE_BUILD', p => p.endsWith('.js') || p.endsWith('/preload/index.cjs'))
  for (const entry of await readdir(resolve(root, 'packages'), { withFileTypes: true })) {
    if (entry.isDirectory()) await visit(`packages/${entry.name}/dist`, 'WORKSPACE_RUNTIME_BUILD', p => p.endsWith('.js'))
  }
  return entries.sort((a, b) => a.path.localeCompare(b.path, 'en'))
}

export async function checkLineEndings() {
  const rows = gitRun(['ls-files', '--eol']).toString().trim().split('\n')
  const paths = rows.filter(row => row.includes('attr/text eol=lf')).map(row => row.split('\t')[1])
    .filter(path => path !== '.gitattributes')
  assert(paths.length > 0)
  await mkdir(resolve(repo, '.tmp'), { recursive: true })
  const root = await mkdtemp(resolve(repo, '.tmp/v3-eol-'))
  const results = []
  for (const autocrlf of ['true', 'false', 'input']) {
    const directory = resolve(root, autocrlf)
    await mkdir(directory)
    gitRun(['-c', `core.autocrlf=${autocrlf}`, 'checkout-index', `--prefix=${directory.replaceAll('\\', '/')}/`, '--', ...paths])
    for (const path of paths) {
      const blob = gitRun(['show', `HEAD:${path}`])
      const expected = Buffer.from(blob.toString().replaceAll('\r\n', '\n'))
      const checkout = await readFile(resolve(directory, path))
      assert(checkout.equals(expected), `NON_CANONICAL_CHECKOUT:${autocrlf}:${path}`)
    }
    results.push({ autocrlf, paths: paths.length, result: 'PASS' })
  }
  const policy = await readFile(resolve(repo, '.gitattributes'))
  assert(!policy.includes(Buffer.from('\r\n')), 'POLICY_MUST_BE_LF')
  return { status: 'PASS', policyHash: sha256(policy), results, paths,
    scratchDirectory: relative(repo, root).replaceAll('\\', '/') }
}

async function main() {
  const [command, path] = process.argv.slice(2)
  if (command === '--line-endings') {
    const result = await checkLineEndings()
    if (path) await writeFile(resolve(repo, path), JSON.stringify(result, null, 2) + '\n')
    process.stdout.write(JSON.stringify({ status: result.status, checks: result.results }) + '\n')
  } else if (command === '--snapshot' && path) {
    const result = await generatedRuntimeFiles()
    await writeFile(resolve(repo, path), JSON.stringify(result, null, 2) + '\n')
    process.stdout.write(JSON.stringify({ status: 'PASS', requiredRuntimeFiles: result.length }) + '\n')
  } else if (command === '--verify' && path) {
    const bytes = await readFile(resolve(repo, path))
    const manifest = JSON.parse(bytes)
    assert.equal(bytes.toString(), JSON.stringify(manifest), 'NON_CANONICAL_MANIFEST')
    await verifyToolingManifest(repo, manifest)
    process.stdout.write(JSON.stringify({ status: 'PASS', manifestHash: sha256(bytes), paths: manifest.files.length }) + '\n')
  } else throw new Error('EXPECTED_LINE_ENDINGS_SNAPSHOT_OR_VERIFY')
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) await main()
