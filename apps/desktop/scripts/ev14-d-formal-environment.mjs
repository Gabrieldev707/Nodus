/* global process */
import { execFileSync } from 'node:child_process'
import { readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { hashBytes } from './ev14-d-contract.mjs'
import { readV3RuntimeIdentity, validateV3RuntimeIdentity } from './ev14-d-v3-runtime.mjs'
import { discoverCanonicalGit } from './ev14-d-git-resolution.mjs'

export function inheritEnvironment(parent, overrides = {}) {
  const env = { ...parent }
  for (const [key, value] of Object.entries(overrides)) {
    for (const old of Object.keys(env)) if (old.toLowerCase() === key.toLowerCase()) delete env[old]
    env[key] = value
  }
  return env
}
const value = (env, name) => env[Object.keys(env).find(key => key.toLowerCase() === name.toLowerCase())]
export function resolveExecutable(name, env, { exists = path => { try { return statSync(path).isFile() } catch { return false } } } = {}) {
  const path = value(env, 'PATH')
  if (!path?.trim()) throw new Error('BLOCKED_BY_METHOD:PATH_ABSENT')
  const extensions = name.includes('.') ? [''] : (value(env, 'PATHEXT') ?? '.EXE;.CMD').split(';')
  for (const directory of path.split(';').filter(Boolean)) for (const extension of extensions) {
    const candidate = resolve(directory, name + extension.toLowerCase())
    if (exists(candidate)) return candidate
  }
  throw new Error(`BLOCKED_BY_METHOD:EXECUTABLE_MISSING:${name}`)
}
export function augmentRegisteredPath(parent, registeredPaths, nodePath) {
  const inherited = value(parent, 'PATH')
  if (!inherited?.trim()) throw new Error('BLOCKED_BY_METHOD:PATH_ABSENT')
  // Preserve the process snapshot and append registered installation paths.
  // The exact active Node runtime precedes any other registered Node installation.
  const entries = [dirname(nodePath), ...inherited.split(';'), ...registeredPaths.flatMap(path => path.split(';'))].filter(Boolean)
  const seen = new Set()
  const path = entries.filter(entry => { const key = entry.toLowerCase(); if (seen.has(key)) return false; seen.add(key); return true }).join(';')
  return inheritEnvironment(parent, { Path: path })
}
const run = (file, args, options) => execFileSync(file, args, { ...options, windowsHide: true, timeout: 20000, maxBuffer: 2e6, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
export function inspectCollectorEnvironment({ root, env, powershell, runCommand = run }) {
  try {
    const output = runCommand(powershell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', resolve(root, 'apps/desktop/scripts/ev14-d-environment-oracle.ps1'), '-Repo', root, '-ExpectedBranch', 'codex/ev14-full-regression-product-audit'], { cwd: root, env })
    const result = JSON.parse(output.trim())
    if (result.status !== 'QUALIFIED' || result.hostSampleStarted !== false) throw new Error('UNQUALIFIED_ORACLE')
    if (result.pathHash !== hashBytes(value(env, 'PATH')) || resolve(result.cwd) !== resolve(root)) throw new Error('CHILD_ENVIRONMENT_MISMATCH')
    if (result.modulePathHash !== hashBytes(value(env, 'PSModulePath') ?? '') || result.pathext !== value(env, 'PATHEXT')) throw new Error('CHILD_MODULE_OR_PATHEXT_MISMATCH')
    return result
  } catch (error) { throw new Error('BLOCKED_BY_METHOD:CHILD_ENVIRONMENT_PREFLIGHT_FAILED', { cause: error }) }
}
export async function qualifyFormalEnvironment({ root, manifest, parent = process.env, overrides = {}, runCommand = run, runtimeReader = readV3RuntimeIdentity }) {
  if (!value(parent, 'PATH')?.trim()) throw new Error('BLOCKED_BY_METHOD:PATH_ABSENT')
  try { if (!statSync(root).isDirectory()) throw new Error('INVALID_CWD') } catch { throw new Error('BLOCKED_BY_METHOD:INVALID_CWD') }
  const initial = inheritEnvironment(parent, overrides)
  const powershell = resolveExecutable('powershell.exe', initial)
  let registered
  try {
    registered = JSON.parse(runCommand(powershell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', "@([Environment]::GetEnvironmentVariable('Path','Machine'),[Environment]::GetEnvironmentVariable('Path','User')) | ConvertTo-Json -Compress"], { cwd: root, env: initial }).trim())
  } catch { throw new Error('BLOCKED_BY_METHOD:REGISTERED_PATH_UNAVAILABLE') }
  let env = augmentRegisteredPath(initial, registered.filter(Boolean), process.execPath)
  env = inheritEnvironment(env, { PSModulePath: [join(dirname(powershell), 'Modules'), value(initial, 'PSModulePath')].filter(Boolean).join(';') })
  const gitDiscovery = manifest.version === '4.3' ? discoverCanonicalGit(env, manifest.gitResolution) : null
  const git = gitDiscovery?.selected.path ?? resolveExecutable('git', env), node = resolveExecutable('node', env)
  if (resolve(node) !== resolve(process.execPath)) throw new Error('TOOLING_MISMATCH:NODE_RESOLUTION')
  const identity = await runtimeReader(root)
  validateV3RuntimeIdentity(manifest.runtimeIdentity, identity)
  const expected = { git: { path: git, sha256: hashBytes(readFileSync(git)), ...(gitDiscovery ? {version:gitDiscovery.selected.version} : {}) }, node: { path: node, sha256: identity.binaries.node }, powershell: { path: powershell, sha256: hashBytes(readFileSync(powershell)) }, chrome: { path: 'C:/Program Files/Google/Chrome/Application/chrome.exe', sha256: identity.binaries.chrome }, electron: { path: join(root, 'apps/desktop/node_modules/electron/dist/electron.exe'), sha256: identity.binaries.electron } }
  env = Object.freeze(inheritEnvironment(env, { NODUS_EV14_ENV_IDENTITY: JSON.stringify(expected) }))
  const child = inspectCollectorEnvironment({ root, env, powershell, runCommand })
  for (const [name, entry] of Object.entries(expected)) if (child.executables[name]?.sha256 !== entry.sha256) throw new Error(`TOOLING_MISMATCH:CHILD_${name}`)
  for (const [name, digest] of Object.entries(manifest.environmentIdentity ?? {})) {
    if (!/^[a-f0-9]{64}$/.test(digest) || child.executables[name]?.sha256 !== digest) throw new Error(`TOOLING_MISMATCH:ENVIRONMENT_${name}`)
  }
  return Object.freeze({ env, powershell, child, parentPathHash: hashBytes(value(parent, 'PATH')), registeredPathHashes: registered.filter(Boolean).map(hashBytes), expected, gitDiscovery })
}
