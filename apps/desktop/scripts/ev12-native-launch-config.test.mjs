/* global process */
import assert from 'node:assert/strict'
import test from 'node:test'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'

test('builds the EV12 certification launch without diagnostic GPU flags', () => {
  const environment = { ...process.env, NODUS_EV12_FIXTURE: '1' }
  const configuration = createEv12LaunchConfiguration({
    desktop: 'C:\\Dev\\Nodus\\apps\\desktop',
    fixture: 'C:\\Temp\\ev12-fixture',
    environment,
  })

  assert.deepEqual(configuration.args, [
    'C:\\Dev\\Nodus\\apps\\desktop',
    '--user-data-dir=C:\\Temp\\ev12-fixture\\profile',
  ])
  assert.equal(configuration.cwd, 'C:\\Temp\\ev12-fixture')
  assert.equal(configuration.env, environment)
  assert.equal(configuration.timeout, 60_000)
  assert.equal(configuration.args.some(argument => [
    '--disable-gpu',
    '--disable-gpu-compositing',
    '--disable-software-rasterizer',
    '--in-process-gpu',
  ].includes(argument)), false)
})
