import assert from 'node:assert/strict'
import { test } from 'node:test'
import { D02_CELLS } from './ev14-d-contract.mjs'
import { DPR_EQUIVALENCE_EPSILON, assertRendererPresentation, isUnitDpr, rendererFixtureScripts } from './ev14-d-renderer-fixture.mjs'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'

test('D02 renderer fixture init script is self-contained for both frozen workloads', async () => {
  for (const cell of [D02_CELLS[0], D02_CELLS[2]]) {
    const source = await rendererFixtureScripts(buildCanvasFixture(cell.workload.nodes, cell.workload.edges))
    assert.ok(source.includes('installFixture('))
    assert.ok(source.length > 100000)
  }
})

test('DPR floating-point representation of 1 qualifies, but meaningful drift does not', () => {
  const base = { nodes: 100, edges: 200, focus: true, visible: true, width: 1440, height: 900, gpu: 'NVIDIA hardware', dpr: 1.0000000149011612 }
  assert.equal(DPR_EQUIVALENCE_EPSILON, 1e-6)
  for (const dpr of [1, 1.0000000149011612, 1 + DPR_EQUIVALENCE_EPSILON / 2]) {
    assert.equal(isUnitDpr(dpr), true)
    assert.equal(assertRendererPresentation({ ...base, dpr }, D02_CELLS[0]), true)
  }
  for (const dpr of [1.01, 1.25, 1.5, 2]) {
    assert.equal(isUnitDpr(dpr), false)
    assert.throws(() => assertRendererPresentation({ ...base, dpr }, D02_CELLS[0]), /D02_DPR_UNQUALIFIED/)
  }
  assert.throws(() => assertRendererPresentation({ ...base, gpu: 'SwiftShader' }, D02_CELLS[0]), /D02_HARDWARE_GPU_UNQUALIFIED/)
})
