import assert from 'node:assert/strict'
import test from 'node:test'

import { expectedPermissionContext, sanitizeNativeLaunchLog } from './ev12-ux-closure-001-evidence.mjs'

test('binds every displayed context label to the exact pending request identity', () => {
  assert.deepEqual(expectedPermissionContext({ projectId: 'project-1', workSessionId: 'session-2', nodeId: 'node-3', runId: 'run-4' }), {
    Project: 'project-1', Session: 'session-2', Node: 'node-3', Run: 'run-4',
  })
})

test('removes environment values and fixture paths from persisted native launch evidence', () => {
  const fixture = 'C:\\Users\\person\\AppData\\Local\\Temp\\fixture-secret'
  const launchLog = {
    stdout: 'ready', stderr: 'failed',
    spec: {
      executablePath: 'C:\\Dev\\Nodus\\electron.exe',
      cwd: fixture,
      args: ['--remote-debugging-port=0', 'C:\\Dev\\Nodus', `--user-data-dir=${fixture}\\profile`],
      env: { PATH: 'secret-path', API_TOKEN: 'secret-token', NODUS_DATA_PATH: `${fixture}\\nodus.sqlite` },
      gpuMode: 'PRODUCT_DEFAULT',
    },
  }
  const sanitized = sanitizeNativeLaunchLog(launchLog, fixture)
  assert.equal(sanitized.spec.cwd, '<TEMP_FIXTURE>')
  assert.deepEqual(sanitized.spec.args, ['--remote-debugging-port=0', 'C:\\Dev\\Nodus', '--user-data-dir=<TEMP_FIXTURE>\\profile'])
  assert.deepEqual(sanitized.spec.environment, { keys: ['API_TOKEN', 'NODUS_DATA_PATH', 'PATH'], valuesPersisted: false })
  assert.equal('env' in sanitized.spec, false)
  assert.equal(JSON.stringify(sanitized).includes('secret-token'), false)
  assert.equal(JSON.stringify(sanitized).includes('person'), false)
})
