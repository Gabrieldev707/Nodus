import assert from 'node:assert/strict'
import test from 'node:test'

import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'
import { CANONICAL_STARTUP_LAUNCHER, classifyControl } from './ev12-canonical-native-startup-control.mjs'

test('uses the canonical EV12 CDP launcher rather than a separate implementation', () => {
  assert.strictEqual(CANONICAL_STARTUP_LAUNCHER, launchEv12ViaCdp)
})

test('requires five clean READY launches for stable classification', () => {
  const clean = { ready: true, rendererAlive: true, gpu: { exitCount: 0 }, shutdown: { clean: true } }
  assert.equal(classifyControl(Array.from({ length: 5 }, () => clean)), 'A. CANONICAL STARTUP STABLE')
  assert.equal(classifyControl([clean, { ...clean, ready: false }]), 'B. CANONICAL STARTUP INTERMITTENT')
  assert.equal(classifyControl([{ ...clean, ready: false }, { ...clean, ready: false }]), 'C. CANONICAL STARTUP BLOCKED')
  assert.equal(classifyControl([], true), 'D. HOST INVALID')
})
