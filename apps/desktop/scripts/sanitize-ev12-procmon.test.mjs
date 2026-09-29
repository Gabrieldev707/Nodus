/* global process */
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const execute = promisify(execFile)
const scripts = dirname(fileURLToPath(import.meta.url))

test('does not classify a DLL probe as unresolved when the same Electron process later loads it', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-procmon-test-'))
  const input = join(fixture, 'trace.csv')
  const output = join(fixture, 'sanitized.json')
  const csv = [
    '"Time of Day","Process Name","PID","Operation","Path","Result","Detail"',
    '"04:14:39.000","electron.exe","100","Process Start","C:\\electron.exe","SUCCESS","Parent PID: 1"',
    '"04:14:39.010","electron.exe","100","CreateFile","C:\\Windows\\System32\\foo.dll","NAME NOT FOUND","Desired Access: Read"',
    '"04:14:39.020","electron.exe","100","Load Image","C:\\Electron\\foo.dll","SUCCESS","Image Base: 0x1"',
    '"04:14:39.030","electron.exe","100","CreateFile","C:\\Windows\\System32\\bar.dll","PATH NOT FOUND","Desired Access: Read"',
    '"04:14:39.040","pwsh.exe","200","CreateFile","C:\\private\\secret.dll","NAME NOT FOUND","Desired Access: Read"',
    '"04:14:39.050","electron.exe","100","Process Exit","","SUCCESS","Exit Status: 0"',
  ].join('\r\n')

  try {
    await writeFile(input, csv, 'utf8')
    await execute(process.execPath, [join(scripts, 'sanitize-ev12-procmon.mjs'), input, output])
    const result = JSON.parse(await readFile(output, 'utf8'))

    assert.deepEqual(result.missingDllCandidates.map(candidate => candidate.name), ['bar.dll', 'foo.dll'])
    assert.deepEqual(result.unresolvedDllCandidates, [{
      name: 'bar.dll',
      attempts: 1,
      pids: ['100'],
      paths: ['C:\\Windows\\System32\\bar.dll'],
    }])
    assert.equal(result.events.some(event => event['Process Name'] === 'pwsh.exe'), false)
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
})
