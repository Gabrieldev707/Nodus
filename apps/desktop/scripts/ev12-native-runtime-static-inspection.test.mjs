import assert from 'node:assert/strict'
import test from 'node:test'

import { classifyStaticInspection } from './ev12-native-runtime-static-inspection.mjs'

test('keeps the exact missing component unproven when the executable and payload are present', () => {
  assert.deepEqual(classifyStaticInspection({ executablePresent: true, payloadMissing: [], signatureStatus: 'Valid' }), {
    hardRuntimeFailureProven: false,
    hardFailures: [],
    missingComponent: 'UNPROVEN',
  })
})

test('proves only directly observed hard static failures', () => {
  const result = classifyStaticInspection({ executablePresent: true, payloadMissing: ['resources.pak'], signatureStatus: 'Valid' })
  assert.equal(result.hardRuntimeFailureProven, true)
  assert.deepEqual(result.hardFailures, ['ELECTRON_PAYLOAD_MISSING:resources.pak'])
})

