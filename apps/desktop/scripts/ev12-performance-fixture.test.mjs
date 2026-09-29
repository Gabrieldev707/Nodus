/* global Buffer, URL */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'

import {
  EV12_FIXTURE_COUNTS,
  EV12_FIXTURE_SEED,
  EV12_FIXTURE_VERSION,
  canonicalFixtureBytes,
  canonicalMaterializationSha256,
  createCanonicalFixture,
  seedCanonicalDatabase,
  validateCanonicalFixture,
} from './ev12-performance-fixture.mjs'

const artifactUrl = new URL('../fixtures/ev12-performance-v1.json', import.meta.url)
const manifestUrl = new URL('../fixtures/ev12-performance-v1.sha256.json', import.meta.url)

test('canonical fixture has the exact preregistered cardinalities', () => {
  const fixture = createCanonicalFixture()
  assert.equal(fixture.version, EV12_FIXTURE_VERSION)
  assert.equal(fixture.seed, EV12_FIXTURE_SEED)
  for (const [key, expected] of Object.entries(EV12_FIXTURE_COUNTS)) {
    assert.equal(fixture[key].length, expected, key)
  }
})

test('canonical fixture is deterministic and internally referentially sound', () => {
  const first = createCanonicalFixture()
  const second = createCanonicalFixture()
  assert.deepEqual(second, first)
  assert.deepEqual(validateCanonicalFixture(first), { valid: true, errors: [] })
})

test('fixture contains all four isolated scenario descriptors and lifecycle variants', () => {
  const fixture = createCanonicalFixture()
  assert.deepEqual(fixture.scenarios.map(value => value.id), [
    'permission-center',
    'recovery',
    'export-import',
    'native-ui',
  ])
  assert.equal(fixture.variants.clean.recoveryState, 'CLEAN')
  assert.equal(fixture.variants.recovery.recoveryState, 'RUNNING')
  assert.equal(fixture.permissionRequests.filter(value => value.status === 'PENDING').length, 40)
  assert.equal(fixture.permissionRules.filter(value => value.scope === 'PROJECT' && value.capability === 'OUTSIDE_WORKSPACE_ACCESS').every(value => value.decision === 'ASK'), true)
})

test('materialized artifact bytes and manifest hash are frozen', async () => {
  const fixture = createCanonicalFixture()
  const artifact = await readFile(artifactUrl)
  const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'))
  const expectedBytes = canonicalFixtureBytes(fixture)
  assert.deepEqual(artifact, expectedBytes)
  assert.equal(manifest.algorithm, 'sha256')
  assert.equal(manifest.fixtureVersion, EV12_FIXTURE_VERSION)
  assert.equal(manifest.sha256, createHash('sha256').update(artifact).digest('hex'))
  assert.equal(manifest.materializations.clean, canonicalMaterializationSha256(manifest.sha256, 'clean'))
  assert.equal(manifest.materializations.recovery, canonicalMaterializationSha256(manifest.sha256, 'recovery'))
})

test('database seeder writes exact persisted counts and distinct clean/recovery lifecycle states', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev12-fixture-test-'))
  try {
    for (const variant of ['clean', 'recovery']) {
      const databasePath = join(root, `${variant}.sqlite`)
      const seeded = await seedCanonicalDatabase({ databasePath, variant, workspaceRoot: join(root, variant) })
      assert.equal(seeded.materializationSha256, canonicalMaterializationSha256(seeded.fixtureSha256, variant))
      const database = new DatabaseSync(databasePath, { readOnly: true })
      try {
        for (const [table, expected] of Object.entries({ projects: 3, nodes: 120, connections: 180, notes: 80, diagrams: 30, work_sessions: 24, activity_events: 1000, permission_rules: 100, permission_requests: 40 })) {
          assert.equal(database.prepare(`select count(*) as count from ${table}`).get().count, expected, table)
        }
        assert.equal(database.prepare('select state from recovery_state where id = 1').get().state, variant === 'clean' ? 'CLEAN' : 'RUNNING')
      } finally { database.close() }
    }
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('validation rejects count drift and dangling relationships', () => {
  const fixture = createCanonicalFixture()
  fixture.nodes.pop()
  fixture.connections[0].sourceNodeId = '00000000-0000-4000-8000-ffffffffffff'
  const result = validateCanonicalFixture(fixture)
  assert.equal(result.valid, false)
  assert.ok(result.errors.some(value => value.includes('nodes: expected 120')))
  assert.ok(result.errors.some(value => value.includes('dangling sourceNodeId')))
})

test('canonical serializer is newline-terminated and stable', () => {
  const bytes = canonicalFixtureBytes(createCanonicalFixture())
  assert.equal(bytes.at(-1), 10)
  assert.equal(Buffer.compare(bytes, canonicalFixtureBytes(createCanonicalFixture())), 0)
})
