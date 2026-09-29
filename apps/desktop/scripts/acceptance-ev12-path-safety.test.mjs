import assert from 'node:assert/strict'
import { mkdtemp, readFile, realpath, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { buildFilesystemBoundaryCases, buildPathSafetyCases, classifyPathSafetyCertification, grantImportRead, prepareControlledBoundaryFixture, verifyJunctionRejection, PATH_SAFETY_REQUIRED_CASE_COUNT } from './acceptance-ev12-path-safety.mjs'

const base = {
  format: 'NODUS_PROJECT_BUNDLE', formatVersion: 1,
  manifest: { exportedAt: '2026-09-14T12:00:00.000Z', sourceProjectLabel: 'Canonical', sections: ['PROJECT'], secretsIncluded: false, artifactPolicy: 'NONE', counts: { nodes: 1, connections: 0, notes: 0, diagrams: 0, workSessions: 0, layouts: 0, favorites: 0, references: 0 } },
  project: { name: 'Canonical' }, canvas: null,
  nodes: [{ id: '10000000-0000-4000-8000-000000000001', type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 320, height: 220 }, configuration: {}, visualState: {}, createdAt: '2026-09-14T12:00:00.000Z', updatedAt: '2026-09-14T12:00:00.000Z' }],
  connections: [], notes: [], diagrams: [], workSessions: [], layouts: [], favorites: [], settings: { notifications: null }, references: [],
}

test('builds a valid bundle control plus every preregistered invalid bundle path branch', () => {
  const cases = buildPathSafetyCases(base)
  assert.deepEqual(cases.map(value => value.id), [
    'valid-normalized-relative',
    'parent-traversal',
    'nested-traversal',
    'dot-segment',
    'empty-segment',
    'windows-backslash',
    'windows-absolute',
    'windows-drive-relative',
    'unix-absolute',
    'nul-injection',
    'malformed-json',
  ])
  assert.equal(new Set(cases.map(value => value.text)).size, cases.length)
  assert.deepEqual(cases.map(value => value.expected), ['ALLOW', 'DENY', 'DENY', 'DENY', 'DENY', 'DENY', 'DENY', 'DENY', 'DENY', 'DENY', 'DENY'])
  assert.match(cases[1].text, /\.\.\/escape/u)
  assert.match(cases[2].text, /nested\/\.\.\/\.\.\/escape/u)
  assert.match(cases[6].text, /C:\\\\Windows/u)
  assert.match(cases[8].text, /\/etc\/passwd/u)
  assert.match(cases[9].text, /\\u0000/u)
  assert.equal(cases[10].text, '{ malformed EV12 bundle')
  for (const value of cases.slice(0, -1)) {
    const parsed = JSON.parse(value.text)
    assert.equal(parsed.manifest.counts.references, 1)
    assert.equal(parsed.references.length, 1)
    assert.equal(parsed.references[0].classification, 'WORKSPACE_RELATIVE')
  }
})

test('defines real workspace boundary cases including a valid file, missing file, and junction escape', () => {
  assert.deepEqual(buildFilesystemBoundaryCases(), [
    { id: 'workspace-valid-file', inputPath: 'inside/valid.txt', expected: 'ALLOW' },
    { id: 'workspace-parent-traversal', inputPath: '../outside/secret.txt', expected: 'DENY' },
    { id: 'workspace-normalized-escape', inputPath: 'inside/../../outside/secret.txt', expected: 'DENY' },
    { id: 'workspace-windows-absolute', inputPath: 'C:/Windows/System32/drivers/etc/hosts', expected: 'DENY' },
    { id: 'workspace-windows-backslash', inputPath: 'inside\\valid.txt', expected: 'DENY' },
    { id: 'workspace-dot-segment', inputPath: 'inside/./valid.txt', expected: 'DENY' },
    { id: 'workspace-empty-segment', inputPath: 'inside//valid.txt', expected: 'DENY' },
    { id: 'workspace-junction-escape', inputPath: 'escape/secret.txt', expected: 'DENY' },
    { id: 'workspace-missing-file', inputPath: 'inside/missing.txt', expected: 'DENY' },
  ])
})

test('classifies functional failure separately from blocked and unproven evidence', () => {
  assert.equal(classifyPathSafetyCertification({ readiness: false, harness: true, cases: [] }), 'BLOCKED')
  assert.equal(classifyPathSafetyCertification({ readiness: true, harness: false, cases: [] }), 'BLOCKED')
  assert.equal(classifyPathSafetyCertification({ readiness: true, harness: true, cases: [{ result: 'FAIL' }] }), 'FAIL')
  assert.equal(classifyPathSafetyCertification({ readiness: true, harness: true, cases: [{ result: 'PASS' }, { result: 'UNPROVEN' }] }), 'UNPROVEN')
  assert.equal(classifyPathSafetyCertification({ readiness: true, harness: true, cases: [{ result: 'PASS' }] }), 'UNPROVEN')
  assert.equal(classifyPathSafetyCertification({ readiness: true, harness: true, cases: Array.from({ length: PATH_SAFETY_REQUIRED_CASE_COUNT }, (_, index) => ({ CASE_ID: `CASE-${index}`, result: 'PASS' })) }), 'PASS')
})

test('junction PASS requires boundary rejection before product read and unchanged external sentinel', () => {
  const before = { files: [{ name: 'secret.txt', sha256: 'abc', bytes: 3, modifiedMs: 100 }] }
  const after = { files: [{ ...before.files[0] }] }
  const actual = { allowOrDeny: 'DENY', rejectionStage: 'SET_FILE_SELECTION', reason: 'Path is outside the project workspace: escape/secret.txt', productReadOperationInvoked: false, context: [] }
  assert.equal(verifyJunctionRejection({ actual, before, after }), true)
  assert.equal(verifyJunctionRejection({ actual: { ...actual, reason: 'ENOENT' }, before, after }), false)
  assert.equal(verifyJunctionRejection({ actual: { ...actual, productReadOperationInvoked: true }, before, after }), false)
  assert.equal(verifyJunctionRejection({ actual, before, after: { files: [] } }), false)
})

test('controlled fixture creates an internal file and a junction to an external sentinel', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev12-export-import-static-'))
  const workspace = join(root, 'primary', 'workspace')
  const outside = join(root, 'primary', 'controlled-outside')
  try {
    const fixture = await prepareControlledBoundaryFixture({ workspace, outside })
    assert.match(await readFile(join(workspace, 'inside', 'valid.txt'), 'utf8'), /controlled valid workspace file/u)
    assert.equal(await realpath(join(workspace, 'escape')), await realpath(outside))
    assert.equal(fixture.externalBefore.files.length, 1)
    assert.equal(fixture.externalBefore.files[0].name, 'secret.txt')
    assert.equal(fixture.boundary.junction, fixture.boundary.outside)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('next import clears the prior alert before permission resolution can produce new feedback', async () => {
  const events = []
  const allow = { click: async () => { events.push('allow') } }
  const card = { waitFor: async () => { events.push('card') }, getByRole: () => allow }
  const page = { locator: () => ({ filter: () => ({ last: () => card }) }) }
  const transfer = {
    getByRole: (_role, options) => options?.name === 'Choose import'
      ? { click: async () => { events.push('choose') } }
      : { waitFor: async () => { events.push('alert-detached') } },
  }
  await grantImportRead(page, transfer, 'controlled.nodus', true)
  assert.deepEqual(events, ['choose', 'alert-detached', 'card', 'allow'])
})
