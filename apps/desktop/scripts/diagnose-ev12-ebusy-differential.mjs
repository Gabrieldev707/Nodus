/* global process, setTimeout */
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import { createWriteStream } from 'node:fs'
import { access, cp, mkdir, mkdtemp, open, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { once } from 'node:events'

const deleteOptions = Object.freeze({ recursive: true, force: true })
const script = resolve(process.argv[1])
const probeScript = join(import.meta.dirname, 'ev12-fixture-handle-owner.ps1')

function controlled(path) {
  const absolute = resolve(path)
  const temporary = resolve(tmpdir())
  const compare = value => process.platform === 'win32' ? value.toLowerCase() : value
  if (!compare(absolute).startsWith(`${compare(temporary)}${sep}`) || !basename(absolute).startsWith('nodus-ev12-ebusy-matrix-')) {
    throw new Error(`Refusing synthetic recursive delete outside controlled temp root: ${absolute}`)
  }
  return absolute
}

async function exists(path) { try { await access(path); return true } catch { return false } }
async function children(path) { try { return (await readdir(path)).sort() } catch { return [] } }
function errorSignature(error) {
  return error ? { name: error.name ?? 'UNKNOWN', code: error.code ?? 'UNKNOWN', errno: error.errno ?? 'UNKNOWN', syscall: error.syscall ?? 'UNKNOWN', path: error.path ?? 'UNKNOWN', message: error.message } : null
}
async function attempt(root) {
  try { await rm(controlled(root), deleteOptions); return { result: 'PASS', error: null } }
  catch (error) { return { result: 'FAIL', error: errorSignature(error) } }
}

function restartManager(root) {
  try {
    const raw = execFileSync('powershell.exe', ['-NoProfile', '-File', probeScript, '-FixturePath', root, '-KnownPids', String(process.pid)], { encoding: 'utf8', windowsHide: true, timeout: 15_000, maxBuffer: 2_000_000 })
    const result = JSON.parse(raw.trim())
    return { status: result.status, ownerPids: result.processes?.map(value => value.pid) ?? [], registeredFiles: result.registeredFiles?.length ?? 0, error: result.error ?? null }
  } catch (error) { return { status: 'ERROR', error: String(error) } }
}

async function runCase(id, condition, setup) {
  const root = controlled(await mkdtemp(join(tmpdir(), 'nodus-ev12-ebusy-matrix-')))
  const primary = join(root, 'primary')
  await mkdir(primary)
  let resource = {}
  let result
  let before = []
  let after = []
  let targetExistsAfter = true
  let rmResult = 'NOT_APPLICABLE'
  let cleanupResult
  let releaseError = null
  try {
    resource = await setup({ root, primary })
    before = await children(primary)
    result = await attempt(root)
    targetExistsAfter = await exists(root)
    after = await children(primary)
    if (result.result === 'FAIL') rmResult = restartManager(root)
  } catch (error) {
    result = { result: 'SETUP_OR_OBSERVATION_ERROR', error: errorSignature(error) }
  } finally {
    try { await resource.release?.() } catch (error) { releaseError = String(error) }
    try { await rm(controlled(root), deleteOptions); cleanupResult = (await exists(root)) ? 'FAIL_REMAINS' : 'PASS' }
    catch (error) { cleanupResult = `FAIL: ${String(error)}` }
  }
  return {
    CASE_ID: id, CONDITION: condition, DELETE_API: 'node:fs/promises.rm', DELETE_OPTIONS: deleteOptions,
    RESULT: result.result, ERROR_NAME: result.error?.name ?? 'NOT_APPLICABLE', ERROR_CODE: result.error?.code ?? 'NOT_APPLICABLE',
    ERROR_ERRNO: result.error?.errno ?? 'NOT_APPLICABLE', ERROR_SYSCALL: result.error?.syscall ?? 'NOT_APPLICABLE',
    ERROR_PATH: result.error?.path ?? 'NOT_APPLICABLE', ERROR_MESSAGE: result.error?.message ?? null,
    TARGET_EXISTS_AFTER: targetExistsAfter, CHILDREN_BEFORE: before, CHILDREN_AFTER: after,
    RESOURCE_STATE_BEFORE: resource.before ?? 'UNKNOWN', RESOURCE_STATE_AFTER: resource.after?.() ?? 'UNKNOWN',
    PROCESS_STATE: resource.processState?.() ?? 'NOT_APPLICABLE', RESTART_MANAGER_RESULT: rmResult,
    CLEANUP_REQUIRED: targetExistsAfter, CLEANUP_RESULT: cleanupResult, RELEASE_ERROR: releaseError,
  }
}

async function waitForReady(child) {
  await Promise.race([
    once(child.stdout, 'data'),
    new Promise((_, reject) => setTimeout(() => reject(new Error('synthetic child readiness timeout')), 10_000)),
  ])
}

async function childCwdCase() {
  return runCase('CASE_4_CHILD_CWD', 'live child process cwd inside primary', async ({ primary }) => {
    const child = spawn(process.execPath, ['-e', "process.stdout.write('READY\\n');setInterval(()=>{},1000)"], { cwd: primary, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    await waitForReady(child)
    return {
      before: { childPid: child.pid, childCwd: primary, childExitCode: child.exitCode },
      processState: () => ({ childPid: child.pid, exitCodeAtRemoval: child.exitCode, signalCodeAtRemoval: child.signalCode }),
      release: async () => { if (child.exitCode === null) { child.kill(); await once(child, 'exit') } },
    }
  })
}

async function ownCwdCase() {
  const root = controlled(await mkdtemp(join(tmpdir(), 'nodus-ev12-ebusy-matrix-')))
  const primary = join(root, 'primary')
  await mkdir(primary)
  const child = spawnSync(process.execPath, [script, '--self-cwd-case', root], { encoding: 'utf8', windowsHide: true, timeout: 15_000 })
  let observed
  try { observed = JSON.parse(child.stdout.trim()) } catch { observed = { result: 'WORKER_ERROR', error: { message: child.stderr, code: 'UNKNOWN' }, exists: await exists(root), children: await children(primary) } }
  let cleanupResult
  try { await rm(controlled(root), deleteOptions); cleanupResult = 'PASS' } catch (error) { cleanupResult = `FAIL: ${String(error)}` }
  return {
    CASE_ID: 'CASE_5_HARNESS_CWD', CONDITION: 'disposable Node subprocess cwd inside primary', DELETE_API: 'node:fs/promises.rm', DELETE_OPTIONS: deleteOptions,
    RESULT: observed.result, ERROR_NAME: observed.error?.name ?? 'NOT_APPLICABLE', ERROR_CODE: observed.error?.code ?? 'NOT_APPLICABLE',
    ERROR_ERRNO: observed.error?.errno ?? 'NOT_APPLICABLE', ERROR_SYSCALL: observed.error?.syscall ?? 'NOT_APPLICABLE',
    ERROR_PATH: observed.error?.path ?? 'NOT_APPLICABLE', ERROR_MESSAGE: observed.error?.message ?? null,
    TARGET_EXISTS_AFTER: observed.exists, CHILDREN_BEFORE: [], CHILDREN_AFTER: observed.children,
    RESOURCE_STATE_BEFORE: { workerCwd: primary }, RESOURCE_STATE_AFTER: { workerExitCode: child.status },
    PROCESS_STATE: { workerExitCode: child.status }, RESTART_MANAGER_RESULT: observed.result === 'FAIL' ? restartManager(root) : 'NOT_APPLICABLE',
    CLEANUP_REQUIRED: observed.exists, CLEANUP_RESULT: cleanupResult,
  }
}

async function main() {
  if (process.argv[2] === '--self-cwd-case') {
    const root = controlled(process.argv[3]); const old = process.cwd()
    process.chdir(join(root, 'primary'))
    const result = await attempt(root)
    const present = await exists(root); const remaining = await children(join(root, 'primary'))
    process.chdir(old)
    process.stdout.write(`${JSON.stringify({ ...result, exists: present, children: remaining })}\n`)
    return
  }

  const cases = []
  cases.push(await runCase('CASE_1_BASELINE', 'ordinary file, no retained resource', async ({ primary }) => {
    await writeFile(join(primary, 'normal.txt'), 'synthetic')
    return { before: { files: 1, openHandles: 0 } }
  }))
  cases.push(await runCase('CASE_2_OPEN_FILE_HANDLE', 'current Node FileHandle remains open', async ({ primary }) => {
    const file = join(primary, 'open.txt'); await writeFile(file, 'synthetic'); const handle = await open(file, 'r')
    return { before: { handleOpen: true, file }, release: () => handle.close() }
  }))
  cases.push(await runCase('CASE_3_OPEN_STREAM', 'active Node write stream remains open', async ({ primary }) => {
    const stream = createWriteStream(join(primary, 'stream.txt')); stream.on('error', () => undefined); await once(stream, 'open'); stream.write('synthetic')
    return { before: { streamOpen: true }, release: async () => { stream.destroy(); if (!stream.closed) await once(stream, 'close') } }
  }))
  cases.push(await childCwdCase())
  cases.push(await ownCwdCase())
  cases.push(await runCase('CASE_6_SQLITE_OPEN', 'node:sqlite DatabaseSync connection open', async ({ primary }) => {
    const db = new DatabaseSync(join(primary, 'synthetic.sqlite')); db.exec('CREATE TABLE t(x); INSERT INTO t VALUES(1)')
    return { before: { sqliteOpen: true }, release: () => db.close() }
  }))
  cases.push(await runCase('CASE_7_SQLITE_CLOSED', 'node:sqlite connection explicitly closed before delete', async ({ primary }) => {
    const db = new DatabaseSync(join(primary, 'synthetic.sqlite')); db.exec('CREATE TABLE t(x); INSERT INTO t VALUES(1)'); db.close()
    return { before: { sqliteOpen: false } }
  }))
  cases.push(await runCase('CASE_8A_WAL_SHM_OPEN', 'WAL/SHM present with live SQLite connection', async ({ primary }) => {
    const db = new DatabaseSync(join(primary, 'synthetic.sqlite')); db.exec('PRAGMA journal_mode=WAL; CREATE TABLE t(x); INSERT INTO t VALUES(1)')
    return { before: { sqliteOpen: true, children: await children(primary) }, release: () => db.close() }
  }))
  cases.push(await runCase('CASE_8B_WAL_SHM_CLOSED', 'WAL setup cleanly closed before delete', async ({ primary }) => {
    const db = new DatabaseSync(join(primary, 'synthetic.sqlite')); db.exec('PRAGMA journal_mode=WAL; CREATE TABLE t(x); INSERT INTO t VALUES(1)'); const whileOpen = await children(primary); db.close()
    return { before: { sqliteOpen: false, whileOpen, afterClose: await children(primary) } }
  }))
  cases.push(await runCase('CASE_9_FILE_WATCHER', 'fs.watch remains active on primary', async ({ primary }) => {
    const { watch } = await import('node:fs'); const watcher = watch(primary); watcher.on('error', () => undefined)
    return { before: { watcherOpen: true }, release: () => watcher.close() }
  }))
  cases.push(await runCase('CASE_10_READDIR_STAT', 'readdir/stat inspection active during removal', async ({ primary }) => {
    const file = join(primary, 'observed.txt'); await writeFile(file, 'synthetic')
    let active = true, scans = 0
    const task = (async () => { while (active && scans < 100) { await readdir(primary).catch(() => []); await stat(file).catch(() => null); scans += 1 } })()
    return { before: { scansStarted: true }, after: () => ({ scans }), release: async () => { active = false; await task } }
  }))
  cases.push(await runCase('CASE_11_RESTART_MANAGER', 'Restart Manager completes inspection before removal', async ({ root, primary }) => {
    await writeFile(join(primary, 'observed.txt'), 'synthetic')
    return { before: { diagnostic: restartManager(root), probeCompletedBeforeDelete: true } }
  }))
  cases.push(await runCase('CASE_12_EXPORT_LIKE', 'write callback completed while synthetic export stream remains open', async ({ primary }) => {
    const stream = createWriteStream(join(primary, 'synthetic-export.nodus')); stream.on('error', () => undefined); await once(stream, 'open')
    await new Promise((resolveWrite, rejectWrite) => stream.write('synthetic-export', error => error ? rejectWrite(error) : resolveWrite()))
    return { before: { logicalWriteCompleted: true, streamClosed: stream.closed }, release: async () => { stream.end(); if (!stream.closed) await once(stream, 'close') } }
  }))
  const copySource = process.argv[2]
  if (copySource) {
    const source = resolve(copySource)
    const temp = resolve(tmpdir())
    if (!source.toLowerCase().startsWith(`${temp.toLowerCase()}${sep}`) || !basename(source).startsWith('nodus-ev12-permission-ui-')) throw new Error('Copy source must be a controlled historical EV12 temp fixture')
    cases.push(await runCase('CASE_13_FIXTURE_COPY', 'copy of historical controlled fixture with no original processes', async ({ primary }) => {
      await cp(join(source, 'primary'), primary, { recursive: true, force: true })
      return { before: { copiedFrom: source, childCount: (await children(primary)).length } }
    }))
    cases.push(await runCase('CASE_14_CHILD_CWD_FIXTURE_COPY', 'same controlled fixture tree with synthetic child cwd inside primary', async ({ primary }) => {
      await cp(join(source, 'primary'), primary, { recursive: true, force: true })
      const child = spawn(process.execPath, ['-e', "process.stdout.write('READY\\n');setInterval(()=>{},1000)"], { cwd: primary, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
      await waitForReady(child)
      return {
        before: { copiedFrom: source, childPid: child.pid, childCwd: primary, childCount: (await children(primary)).length },
        processState: () => ({ childPid: child.pid, exitCodeAtRemoval: child.exitCode, signalCodeAtRemoval: child.signalCode }),
        release: async () => { if (child.exitCode === null) { child.kill(); await once(child, 'exit') } },
      }
    }))
  }
  const output = {
    createdAt: new Date().toISOString(), runtime: process.version, platform: process.platform, harnessCwd: process.cwd(),
    deleteApi: 'node:fs/promises.rm', deleteOptions, cases,
  }
  const evidenceDir = resolve('docs/evidence/ev12/ebusy-differential-diagnosis')
  await mkdir(evidenceDir, { recursive: true })
  const file = join(evidenceDir, `synthetic-matrix-${new Date().toISOString().replaceAll(':', '-')}.json`)
  await writeFile(file, `${JSON.stringify(output, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify({ file, cases: cases.map(value => ({ id: value.CASE_ID, result: value.RESULT, code: value.ERROR_CODE, syscall: value.ERROR_SYSCALL, errorPath: value.ERROR_PATH, cleanup: value.CLEANUP_RESULT })) })}\n`)
}

await main()
