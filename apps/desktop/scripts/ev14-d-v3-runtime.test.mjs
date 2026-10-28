import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validateV3RuntimeIdentity } from './ev14-d-v3-runtime.mjs'

const identity = { platform: 'win32', arch: 'x64', nodeVersion: '24.19.0', electronVersion: '44.2.0',
  binaries: { node: 'a'.repeat(64), chrome: 'b'.repeat(64), electron: 'c'.repeat(64) } }
test('V3 rejects runtime version/architecture changes before any host sampling', () => {
  assert.equal(validateV3RuntimeIdentity(identity, identity), true)
  for (const field of ['platform', 'arch', 'nodeVersion', 'electronVersion']) {
    assert.throws(() => validateV3RuntimeIdentity(identity, { ...identity, [field]: 'different' }), /TOOLING_MISMATCH/)
  }
})
test('V3 runtime executable identity is exact and missing fields fail closed', () => {
  for (const name of ['node', 'chrome', 'electron']) {
    assert.throws(() => validateV3RuntimeIdentity(identity,
      { ...identity, binaries: { ...identity.binaries, [name]: 'd'.repeat(64) } }), /TOOLING_MISMATCH/)
    assert.throws(() => validateV3RuntimeIdentity({ ...identity, binaries: {} }, identity), /TOOLING_MISMATCH/)
  }
})
