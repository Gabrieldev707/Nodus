import { execFileSync } from 'node:child_process'
import { mkdir, open, readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { hashBytes, safeIdentity } from './ev14-d-contract.mjs'

export const BINDING_FIELDS = Object.freeze(['FORMAL_SERIES_ID', 'HOST_ID', 'HOST_METADATA_DIGEST', 'TOOLING_MANIFEST_HASH', 'HEAD_COMMIT', 'BOUND_AT', 'BINDING_VERSION'])
const fail = () => { throw new Error('BLOCKED_BY_METHOD:HOST_ID_UNQUALIFIED') }
export function canonicalHostMetadata(metadata) {
  if (!metadata || !/^[a-f0-9]{64}$/.test(metadata.physicalAnchorDigest) || !metadata.os || !metadata.cpu || !metadata.gpus?.length || !Number.isSafeInteger(metadata.ramBytes) || metadata.ramBytes <= 0) fail()
  // Exact allowlist: arbitrary properties, identifiers or environment values cannot leak.
  const clean = value => typeof value === 'string' && value.trim() ? value.trim().replace(/\s+/g, ' ') : fail()
  return Object.freeze({ model: 'EV14-PHYSICAL-HOST-1', physicalAnchorDigest: metadata.physicalAnchorDigest,
    os: clean(metadata.os), cpu: clean(metadata.cpu), ramBytes: metadata.ramBytes,
    gpus: Object.freeze(metadata.gpus.map(clean).sort()), display: clean(metadata.display) })
}
export function hostIdentity(metadata) {
  const canonical = canonicalHostMetadata(metadata)
  return { HOST_ID: `ev14-host-${hashBytes(JSON.stringify({ model: canonical.model, physicalAnchorDigest: canonical.physicalAnchorDigest }))}`,
    HOST_METADATA_DIGEST: hashBytes(JSON.stringify(canonical)), HOST_METADATA: canonical }
}
export function assertSeriesBinding(binding, expected = {}) {
  if (!binding || binding.BINDING_VERSION !== 'EV14-HOST-BINDING-1' || !/^ev14-host-[a-f0-9]{64}$/.test(binding.HOST_ID ?? '') || !/^[a-f0-9]{40}$/.test(binding.HEAD_COMMIT ?? '') || !/^[a-f0-9]{64}$/.test(binding.TOOLING_MANIFEST_HASH ?? '')) fail()
  safeIdentity(binding.FORMAL_SERIES_ID)
  const derived = hostIdentity(binding.HOST_METADATA)
  if (derived.HOST_ID !== binding.HOST_ID || derived.HOST_METADATA_DIGEST !== binding.HOST_METADATA_DIGEST || !Number.isFinite(Date.parse(binding.BOUND_AT))) fail()
  for (const field of BINDING_FIELDS) if (field in expected && expected[field] !== binding[field]) fail()
  return binding
}
export function assertChildBinding(child, binding) {
  assertSeriesBinding(binding)
  for (const field of ['HOST_ID', 'FORMAL_SERIES_ID', 'TOOLING_MANIFEST_HASH', 'HEAD_COMMIT']) if (child?.[field] !== binding[field]) fail()
  return child
}
export function boundIdentity(binding) {
  assertSeriesBinding(binding)
  return Object.freeze(Object.fromEntries(BINDING_FIELDS.map(field => [field, binding[field]])))
}
export async function verifyPersistedBinding(root, binding) {
  assertSeriesBinding(binding)
  if (!binding.BINDING_LOCATION || !/^[a-f0-9]{64}$/.test(binding.BINDING_SHA256 ?? '')) fail()
  const path = resolve(root, binding.BINDING_LOCATION)
  if (!path.startsWith(resolve(root) + sep)) fail()
  const bytes = await readFile(path)
  if (hashBytes(bytes) !== binding.BINDING_SHA256) fail()
  const stored = JSON.parse(bytes)
  assertSeriesBinding(stored, binding)
  return binding
}
export function readPhysicalHostMetadata(root, environment) {
  const bytes = execFileSync(environment.powershell, ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', resolve(root, 'apps/desktop/scripts/ev14-d-host-metadata.ps1')], { cwd: root, env: environment.env, windowsHide: true, timeout: 20000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  return canonicalHostMetadata(JSON.parse(bytes.trim()))
}
export async function persistHostBinding({ root, seriesId, metadata, manifestHash, headCommit, purpose = 'FORMAL_ACCEPTANCE' }) {
  safeIdentity(seriesId)
  const binding = { ...hostIdentity(metadata), FORMAL_SERIES_ID: seriesId, TOOLING_MANIFEST_HASH: manifestHash,
    HEAD_COMMIT: headCommit, BOUND_AT: new Date().toISOString(), BINDING_VERSION: 'EV14-HOST-BINDING-1', EVIDENCE_PURPOSE: purpose }
  assertSeriesBinding(binding)
  const lane = purpose === 'TOOLING_QUALIFICATION' ? 'tooling' : 'formal'
  const directory = `docs/evidence/ev14/v4/host-bindings/${lane}`
  await mkdir(resolve(root, directory), { recursive: true })
  const location = `${directory}/${seriesId}.json`, bytes = JSON.stringify(binding, null, 2) + '\n'
  const handle = await open(resolve(root, location), 'wx')
  try { await handle.writeFile(bytes); await handle.sync() } finally { await handle.close() }
  return Object.freeze({ ...binding, BINDING_LOCATION: location, BINDING_SHA256: hashBytes(bytes) })
}
