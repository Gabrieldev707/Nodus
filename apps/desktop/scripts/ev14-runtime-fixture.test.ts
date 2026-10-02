import assert from 'node:assert/strict'
import { mkdtemp } from 'node:fs/promises'
import { resolve } from 'node:path'
import { test } from 'vitest'
import { seedRuntimeFixture } from './ev14-runtime-fixture.mjs'

// Wrong cardinality, dropped complex types or lost Frame children must fail.
for (const [nodes, edges] of [[24, 48], [100, 200], [320, 640]]) test(`real Core SQLite fixture ${nodes}/${edges} preserves full structure`, async () => {
  const root = await mkdtemp(resolve('.tmp', 'ev14-a-fixture-test-'))
  const result = await seedRuntimeFixture(root, nodes, edges)
  assert.equal(result.persistedNodes, nodes)
  assert.equal(result.persistedEdges, edges)
  assert.equal(result.frameChildren.length, 6)
  assert.deepEqual(result.types, ['BROWSER', 'CONVERSATION', 'DIAGRAM', 'FILES', 'NOTE', 'TERMINAL'])
  assert.equal(result.usesRealCore, true)
})
