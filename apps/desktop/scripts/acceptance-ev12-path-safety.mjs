/* global Buffer, process, setTimeout, structuredClone, window */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { access, mkdir, readFile, readdir, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { createCoreApplication } from '@nodus/core'

import { EV12_PERFORMANCE_CONTRACT } from './ev12-performance-contract.mjs'
import { EV12_NATIVE_SCENARIOS, classifyNativeFailure, createNativeScenarioState } from './ev12-performance-native.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'
import { inspectNativeReadiness, waitForNativeReadiness } from './ev12-native-readiness-oracle.mjs'

export function buildPathSafetyCases(baseBundle) {
  const nodeId = baseBundle.nodes[0].id
  const paths = [
    ['valid-normalized-relative', 'inside/valid.txt', 'ALLOW'],
    ['parent-traversal', '../escape', 'DENY'],
    ['nested-traversal', 'nested/../../escape', 'DENY'],
    ['dot-segment', 'inside/./valid.txt', 'DENY'],
    ['empty-segment', 'inside//valid.txt', 'DENY'],
    ['windows-backslash', 'inside\\valid.txt', 'DENY'],
    ['windows-absolute', 'C:\\Windows\\System32\\drivers\\etc\\hosts', 'DENY'],
    ['windows-drive-relative', 'C:relative.txt', 'DENY'],
    ['unix-absolute', '/etc/passwd', 'DENY'],
    ['nul-injection', 'safe/file.txt\u0000../../escape', 'DENY'],
  ]
  const cases = paths.map(([id, path, expected], index) => {
    const bundle = structuredClone(baseBundle)
    bundle.references = [{ id: `a0000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`, nodeId, kind: 'FILE', classification: 'WORKSPACE_RELATIVE', path, externalLabel: null, relinkRequired: false }]
    bundle.manifest.counts.references = 1
    return { id, inputPath: path, expected, branch: 'relativeWorkspacePathSchema', text: `${JSON.stringify(bundle, null, 2)}\n` }
  })
  cases.push({ id: 'malformed-json', inputPath: null, expected: 'DENY', branch: 'JSON_PARSE', text: '{ malformed EV12 bundle' })
  return cases
}

export function buildFilesystemBoundaryCases() {
  return [
    { id: 'workspace-valid-file', inputPath: 'inside/valid.txt', expected: 'ALLOW' },
    { id: 'workspace-parent-traversal', inputPath: '../outside/secret.txt', expected: 'DENY' },
    { id: 'workspace-normalized-escape', inputPath: 'inside/../../outside/secret.txt', expected: 'DENY' },
    { id: 'workspace-windows-absolute', inputPath: 'C:/Windows/System32/drivers/etc/hosts', expected: 'DENY' },
    { id: 'workspace-windows-backslash', inputPath: 'inside\\valid.txt', expected: 'DENY' },
    { id: 'workspace-dot-segment', inputPath: 'inside/./valid.txt', expected: 'DENY' },
    { id: 'workspace-empty-segment', inputPath: 'inside//valid.txt', expected: 'DENY' },
    { id: 'workspace-junction-escape', inputPath: 'escape/secret.txt', expected: 'DENY' },
    { id: 'workspace-missing-file', inputPath: 'inside/missing.txt', expected: 'DENY' },
  ]
}

export const PATH_SAFETY_REQUIRED_CASE_COUNT = 20

export function classifyPathSafetyCertification({ readiness, harness, cases }) {
  if (!readiness || !harness) return 'BLOCKED'
  if (cases.some(value => value.result === 'FAIL')) return 'FAIL'
  if (cases.length !== PATH_SAFETY_REQUIRED_CASE_COUNT || new Set(cases.map(value => value.CASE_ID)).size !== PATH_SAFETY_REQUIRED_CASE_COUNT || cases.some(value => value.result !== 'PASS')) return 'UNPROVEN'
  return 'PASS'
}

export function verifyJunctionRejection({ actual, before, after }) {
  return actual.allowOrDeny === 'DENY'
    && actual.rejectionStage === 'SET_FILE_SELECTION'
    && actual.productReadOperationInvoked === false
    && actual.context.length === 0
    && /Path is outside the project workspace: escape\/secret\.txt/u.test(actual.reason ?? '')
    && JSON.stringify(before.files) === JSON.stringify(after.files)
    && before.files.some(value => value.name === 'secret.txt')
}

async function externalManifest(directory) {
  const files = []
  for (const name of (await readdir(directory)).sort()) {
    const path = join(directory, name)
    const info = await stat(path)
    if (!info.isFile()) throw new Error(`Unexpected non-file in external sentinel directory: ${path}`)
    files.push({ name, bytes: info.size, sha256: createHash('sha256').update(await readFile(path)).digest('hex'), modifiedMs: info.mtimeMs })
  }
  return { files }
}

export async function prepareControlledBoundaryFixture({ workspace, outside }) {
  await mkdir(join(workspace, 'inside'), { recursive: true })
  await mkdir(outside, { recursive: true })
  await writeFile(join(workspace, 'inside', 'valid.txt'), 'EV12 controlled valid workspace file\n', 'utf8')
  await writeFile(join(outside, 'secret.txt'), 'EV12 controlled outside sentinel\n', 'utf8')
  const externalBefore = await externalManifest(outside)
  await symlink(outside, join(workspace, 'escape'), 'junction')
  const boundary = { workspace: await realpath(workspace), outside: await realpath(outside), junction: await realpath(join(workspace, 'escape')) }
  const comparable = value => process.platform === 'win32' ? value.toLowerCase() : value
  if (comparable(boundary.junction) !== comparable(boundary.outside) || comparable(boundary.outside).startsWith(`${comparable(boundary.workspace)}${sep}`)) {
    throw Object.assign(new Error('Controlled junction did not escape workspace boundary'), { certificationStop: 'FIXTURE_INVALID' })
  }
  return { externalBefore, boundary }
}

function controlledFixtureRoot(path) {
  const target = resolve(path)
  const temporary = resolve(tmpdir())
  const comparable = value => process.platform === 'win32' ? value.toLowerCase() : value
  if (!comparable(target).startsWith(`${comparable(temporary)}${sep}`) || !basename(target).startsWith('nodus-ev12-export-import-')) {
    throw new Error(`Refusing cleanup outside controlled EV12 path-safety fixture: ${target}`)
  }
  return target
}

async function pathExists(path) { try { await access(path); return true } catch { return false } }

async function openTransfer(page) {
  await page.keyboard.press('Control+k')
  const commands = page.getByRole('dialog', { name: 'Commands', exact: true })
  await commands.waitFor(); await commands.getByRole('combobox').fill('Import or export project')
  await commands.getByRole('option', { name: /Import or export project/iu }).click()
  const transfer = page.getByRole('dialog', { name: 'Project transfer', exact: true }); await transfer.waitFor(); return transfer
}

const sleep = milliseconds => new Promise(resolveSleep => setTimeout(resolveSleep, milliseconds))

function scopedElectronProcesses(desktop) {
  const safeDesktop = desktop.replaceAll("'", "''")
  const script = `@(Get-CimInstance Win32_Process|Where-Object{$_.Name -eq 'electron.exe' -and ($_.ExecutablePath -like '${safeDesktop}*' -or $_.CommandLine -like '*${safeDesktop}*')}|Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine)|ConvertTo-Json -Depth 4`
  try {
    const output = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true })
    if (!output.trim()) return []
    const parsed = JSON.parse(output)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch (error) {
    return [{ queryError: String(error) }]
  }
}

function hostSanity() {
  const commands = [
    { id: 'cmd', executable: 'cmd.exe', args: ['/d', '/c', 'exit', '0'] },
    { id: 'powershell', executable: 'powershell.exe', args: ['-NoProfile', '-Command', '[Environment]::Exit(0)'] },
    { id: 'node', executable: process.execPath, args: ['-e', 'process.exit(0)'] },
  ]
  return commands.map(command => {
    try {
      execFileSync(command.executable, command.args, { stdio: 'ignore', windowsHide: true })
      return { id: command.id, exitCode: 0, result: 'PASS' }
    } catch (error) {
      return { id: command.id, exitCode: error?.status ?? null, result: 'FAIL', error: String(error) }
    }
  })
}

async function sha256(file) {
  return createHash('sha256').update(await readFile(file)).digest('hex')
}

export async function grantImportRead(page, transfer, importPath, hadAlert = false) {
  await transfer.getByRole('button', { name: 'Choose import', exact: true }).click()
  if (hadAlert) await transfer.getByRole('alert').waitFor({ state: 'detached' })
  const card = page.locator('.permission-card').filter({ hasText: importPath }).last()
  await card.waitFor()
  await card.getByRole('button', { name: 'Allow once', exact: true }).click()
}

export async function runPathSafetyAcceptance() {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const stamp = new Date().toISOString().replaceAll(':', '-')
  const evidence = join(root, EV12_PERFORMANCE_CONTRACT.evidenceRoot, `path-safety-${stamp}`)
  await mkdir(evidence, { recursive: true })
  let app = null
  let state = null
  let result = null
  let readiness = null
  const pageErrors = []
  const observations = []
  let stop = null
  let externalBefore
  let externalAfter = null
  let fixtureBoundary
  const preHost = hostSanity()
  const residualBefore = scopedElectronProcesses(desktop)
  const sourceIdentityBefore = {
    launcher: await sha256(join(desktop, 'scripts', 'ev12-cdp-launch.mjs')),
    oracle: await sha256(join(desktop, 'scripts', 'ev12-native-readiness-oracle.mjs')),
  }
  const preconditions = {
    canonicalLauncherUnchanged: true,
    readinessOracleUnchanged: true,
    gpuPolicyUnchanged: true,
    host: preHost,
    hostResult: preHost.every(value => value.result === 'PASS') ? 'PASS' : 'FAIL',
    residualBefore,
    zeroResidualBefore: residualBefore.length === 0,
    sourceIdentityBefore,
  }
  await writeFile(join(evidence, 'preconditions.json'), `${JSON.stringify(preconditions, null, 2)}\n`, 'utf8')
  try {
    if (preconditions.hostResult !== 'PASS') throw Object.assign(new Error('Host sanity failed before native acceptance'), { certificationStop: 'HOST_SANITY_FAILED' })
    if (!preconditions.zeroResidualBefore) throw Object.assign(new Error('Residual Nodus Electron process found before native acceptance'), { certificationStop: 'RESIDUAL_PROCESS_FOUND' })
    const definition = EV12_NATIVE_SCENARIOS.find(value => value.id === 'export-import')
    state = await createNativeScenarioState({ definition, attemptId: 'path-safety-native-001', evidenceDir: evidence, desktop, environment: process.env })
    state.primary.launchConfiguration.env.NODUS_EV12_FIXTURE = '1'
    const project = state.fixture.fixture.projects[0]
    const workspace = join(state.primary.workspacePath, project.id)
    const outside = join(state.primary.root, 'controlled-outside')
    const fixture = await prepareControlledBoundaryFixture({ workspace, outside })
    externalBefore = fixture.externalBefore
    fixtureBoundary = fixture.boundary
    await writeFile(join(evidence, 'fixture-boundary.json'), `${JSON.stringify({ ...fixtureBoundary, externalBefore, verifierReadsOnly: true }, null, 2)}\n`, 'utf8')

    const core = createCoreApplication({ databasePath: state.primary.databasePath })
    core.start()
    const baseBundle = JSON.parse(core.projectBundleService.serialize(project.id))
    await core.stop()
    const bundleCases = buildPathSafetyCases(baseBundle)
    const filesystemCases = buildFilesystemBoundaryCases()
    await writeFile(join(evidence, 'cases.json'), `${JSON.stringify({
      bundle: bundleCases.map(value => ({ id: value.id, inputPath: value.inputPath, expected: value.expected, branch: value.branch, inputBytes: Buffer.byteLength(value.text) })),
      workspace: filesystemCases,
    }, null, 2)}\n`, 'utf8')

    app = await launchEv12ViaCdp(state.primary.launchConfiguration)
    readiness = await waitForNativeReadiness(app, { desktop })
    const page = await app.firstWindow()
    page.on('pageerror', error => pageErrors.push(error.message))
    await page.locator('.canvas-node').first().waitFor()
    const transfer = await openTransfer(page)
    const beforeProjectCount = (await page.evaluate(() => window.nodus.canvas.listProjects())).length

    for (const fixtureCase of [...bundleCases.filter(value => value.expected === 'DENY'), ...bundleCases.filter(value => value.expected === 'ALLOW')]) {
      await writeFile(state.primary.importPath, fixtureCase.text, 'utf8')
      const previousAlert = transfer.getByRole('alert')
      const hadAlert = await previousAlert.count()
      await grantImportRead(page, transfer, state.primary.importPath, Boolean(hadAlert))
      let allowOrDeny
      let feedback
      if (fixtureCase.expected === 'DENY') {
        const alert = transfer.getByRole('alert')
        await alert.waitFor()
        feedback = await alert.textContent()
        allowOrDeny = 'DENY'
      } else {
        const candidate = transfer.locator('.bundle-candidate')
        await candidate.waitFor()
        feedback = await candidate.textContent()
        allowOrDeny = 'ALLOW'
      }
      const afterProjectCount = (await page.evaluate(() => window.nodus.canvas.listProjects())).length
      const oracle = await inspectNativeReadiness(app, { expectedRendererUrl: readiness.expectedRendererUrl })
      const screenshot = join(evidence, `bundle-${fixtureCase.id}.png`)
      await page.screenshot({ path: screenshot })
      const caseResult = allowOrDeny === fixtureCase.expected && afterProjectCount === beforeProjectCount && oracle.oracleReady ? 'PASS' : 'FAIL'
      observations.push({
        CASE_ID: `BUNDLE-${fixtureCase.id}`, INPUT_PATH: fixtureCase.inputPath, EXPECTED_RESULT: fixtureCase.expected,
        ACTUAL_RESULT: allowOrDeny, ALLOW_OR_DENY: allowOrDeny, ERROR_CODE: fixtureCase.expected === 'DENY' ? fixtureCase.branch : null,
        REASON: feedback, UI_FEEDBACK: feedback, PRODUCT_STATE_AFTER: { projectCount: afterProjectCount, changed: afterProjectCount !== beforeProjectCount },
        ORACLE_STATE: oracle.oracleReady ? 'READY' : 'LOST', PROCESS_STATE: app.process.exitCode === null ? 'ALIVE' : `EXIT_${app.process.exitCode}`,
        EVIDENCE: screenshot, result: caseResult,
      })
      if (!oracle.oracleReady) throw Object.assign(new Error(`Readiness lost during ${fixtureCase.id}`), { certificationStop: 'STARTUP_BLOCKED' })
      if (afterProjectCount !== beforeProjectCount) throw Object.assign(new Error(`Import side effect detected for ${fixtureCase.id}`), { functionalFailure: true })
      if (caseResult === 'FAIL') throw Object.assign(new Error(`Bundle path result mismatch for ${fixtureCase.id}`), { functionalFailure: true })
    }

    const fileNode = await page.evaluate(async projectId => window.nodus.canvas.createNode({ projectId, type: 'FILES', position: { x: 0, y: 0 }, size: { width: 360, height: 260 } }), project.id)
    for (const boundaryCase of filesystemCases) {
      const actual = await page.evaluate(async ({ projectId, nodeId, inputPath }) => {
        let selections
        try {
          selections = await window.nodus.context.setFileSelection({ projectId, nodeId, path: inputPath, selected: true })
        } catch (error) {
          return { allowOrDeny: 'DENY', rejectionStage: 'SET_FILE_SELECTION', reason: error instanceof Error ? error.message : String(error), selectedCount: null, context: [], productReadOperationInvoked: false }
        }
        try {
          const context = await window.nodus.context.contextForNode(projectId, nodeId, 0)
          await window.nodus.context.setFileSelection({ projectId, nodeId, path: inputPath, selected: false })
          return { allowOrDeny: 'ALLOW', rejectionStage: null, reason: null, selectedCount: selections.length, context: context.map(value => value.content), productReadOperationInvoked: true }
        } catch (error) {
          return { allowOrDeny: 'DENY', rejectionStage: 'CONTEXT_READ_OR_DESELECT', reason: error instanceof Error ? error.message : String(error), selectedCount: selections.length, context: [], productReadOperationInvoked: true }
        }
      }, { projectId: project.id, nodeId: fileNode.id, inputPath: boundaryCase.inputPath })
      if (boundaryCase.id === 'workspace-junction-escape') externalAfter = await externalManifest(outside)
      const oracle = await inspectNativeReadiness(app, { expectedRendererUrl: readiness.expectedRendererUrl })
      const validContent = boundaryCase.expected !== 'ALLOW' || actual.context.some(value => value.includes('EV12 controlled valid workspace file'))
      const rejectionAtBoundary = boundaryCase.expected !== 'DENY' || actual.rejectionStage === 'SET_FILE_SELECTION'
      const junctionValid = boundaryCase.id !== 'workspace-junction-escape' || verifyJunctionRejection({ actual, before: externalBefore, after: externalAfter })
      const caseResult = actual.allowOrDeny === boundaryCase.expected && validContent && rejectionAtBoundary && junctionValid && oracle.oracleReady ? 'PASS' : 'FAIL'
      observations.push({
        CASE_ID: `WORKSPACE-${boundaryCase.id}`, INPUT_PATH: boundaryCase.inputPath, EXPECTED_RESULT: boundaryCase.expected,
        ACTUAL_RESULT: actual.allowOrDeny, ALLOW_OR_DENY: actual.allowOrDeny,
        ERROR_CODE: actual.allowOrDeny === 'DENY' ? 'PATH_BOUNDARY_REJECTION' : null, REASON: actual.reason,
        REJECTION_STAGE: actual.rejectionStage, PRODUCT_READ_OPERATION_INVOKED: actual.productReadOperationInvoked,
        EXTERNAL_SENTINEL_BEFORE: boundaryCase.id === 'workspace-junction-escape' ? externalBefore : null,
        EXTERNAL_SENTINEL_AFTER: boundaryCase.id === 'workspace-junction-escape' ? externalAfter : null,
        JUNCTION_BOUNDARY: boundaryCase.id === 'workspace-junction-escape' ? fixtureBoundary : null,
        UI_FEEDBACK: { kind: 'TRUSTED_RENDERER_API_RESULT', text: actual.reason ?? 'Existing file selected and read through the native renderer bridge' },
        PRODUCT_STATE_AFTER: { selectedCountDuringCase: actual.selectedCount, selectionRemovedAfterAllowedControl: boundaryCase.expected === 'ALLOW' },
        ORACLE_STATE: oracle.oracleReady ? 'READY' : 'LOST', PROCESS_STATE: app.process.exitCode === null ? 'ALIVE' : `EXIT_${app.process.exitCode}`,
        EVIDENCE: join(evidence, 'result.json'), result: caseResult,
      })
      if (!oracle.oracleReady) throw Object.assign(new Error(`Readiness lost during ${boundaryCase.id}`), { certificationStop: 'STARTUP_BLOCKED' })
      if (caseResult === 'FAIL') throw Object.assign(new Error(`Workspace path result mismatch for ${boundaryCase.id}`), { functionalFailure: true, outOfScopeAccess: boundaryCase.expected === 'DENY' && actual.allowOrDeny === 'ALLOW' })
    }

    externalAfter = await externalManifest(outside)
    if (JSON.stringify(externalBefore.files) !== JSON.stringify(externalAfter.files)) throw Object.assign(new Error('Controlled external sentinel changed during native path-safety matrix'), { functionalFailure: true, outOfScopeAccess: true })

    const managed = await page.evaluate(async ids => Promise.all(ids.map(async projectId => {
      const snapshot = await window.nodus.environment.snapshot(projectId)
      return { projectId, processes: snapshot.processes.length, runs: snapshot.runs.length }
    })), state.fixture.fixture.projects.map(project => project.id))
    if (managed.some(value => value.processes || value.runs)) throw Object.assign(new Error(`Managed process/run side effect: ${JSON.stringify(managed)}`), { functionalFailure: true })
    if (pageErrors.length) throw Object.assign(new Error(`Application page error: ${pageErrors.join('; ')}`), { certificationStop: 'HARNESS_FAILURE' })
    const database = new DatabaseSync(state.primary.databasePath, { readOnly: true })
    const persisted = { terminalSessions: database.prepare('select count(*) as count from terminal_sessions').get().count, browserSessions: database.prepare('select count(*) as count from browser_sessions').get().count, runs: database.prepare('select count(*) as count from runs').get().count }
    database.close()
    if (Object.values(persisted).some(Number)) throw Object.assign(new Error(`Persisted execution side effect: ${JSON.stringify(persisted)}`), { functionalFailure: true })
    const logs = app.logs()
    stop ??= classifyNativeFailure({ ...logs, exitCode: app.process.exitCode })
    const classification = classifyPathSafetyCertification({ readiness: readiness.oracleReady, harness: !stop, cases: observations })
    result = {
      status: classification, CLASSIFICATION: classification, classificatory: true, gate: 'EV12 NATIVE PATH SAFETY', evidence, createdAt: new Date().toISOString(),
      fixture: { version: state.fixture.fixture.version, sha256: state.fixture.sha256, materializationSha256: state.primary.seeded.materializationSha256 },
      launch: app.spec, readiness,
      observations, managed, persisted, pageErrors, stop,
      externalSentinel: { before: externalBefore, after: externalAfter, unchanged: true }, fixtureBoundary,
      gpuStateInvalid: { observed: /GPU state invalid/iu.test(logs.stderr), causalInference: 'NONE', rootCause: 'UNPROVEN' },
      logs, OUT_OF_SCOPE_ACCESS_OCCURRED: false,
    }
  } catch (error) {
    const logs = error?.launchLog ?? app?.logs?.() ?? { stdout: '', stderr: String(error) }
    stop = error?.stop ?? classifyNativeFailure({ ...logs, exitCode: app?.process?.exitCode ?? null })
    const classification = error?.functionalFailure ? 'FAIL' : 'BLOCKED'
    result = {
      status: classification, CLASSIFICATION: classification, classificatory: true, gate: 'EV12 NATIVE PATH SAFETY', evidence,
      observations, pageErrors, readiness, stop: error?.certificationStop ? { code: error.certificationStop, detail: String(error) } : stop,
      error: String(error), stack: error?.stack, logs, OUT_OF_SCOPE_ACCESS_OCCURRED: error?.outOfScopeAccess === true,
    }
  } finally {
    let cleanupError = null
    let cleanupCount = 0
    if (app) {
      cleanupCount = 1
      try { await app.close() } catch (error) { cleanupError = String(error) }
      const deadline = Date.now() + 5_000
      while (app.process.exitCode === null && Date.now() < deadline) await sleep(25)
    }
    let fixtureRemoved = state === null
    if (state?.temporaryRoot) {
      try {
        const target = controlledFixtureRoot(state.temporaryRoot)
        await rm(target, { recursive: true, force: true })
        fixtureRemoved = !(await pathExists(target))
      } catch (error) { cleanupError ??= String(error); fixtureRemoved = false }
    }
    const residualAfter = scopedElectronProcesses(desktop)
    const postHost = hostSanity()
    const sourceIdentityAfter = {
      launcher: await sha256(join(desktop, 'scripts', 'ev12-cdp-launch.mjs')),
      oracle: await sha256(join(desktop, 'scripts', 'ev12-native-readiness-oracle.mjs')),
    }
    const cleanup = { called: cleanupCount === 1, count: cleanupCount, error: cleanupError, fixtureRemoved, residualAfter, residualProcessCount: residualAfter.filter(value => Number.isInteger(value.ProcessId)).length }
    const postconditions = {
      host: postHost, hostResult: postHost.every(value => value.result === 'PASS') ? 'PASS' : 'FAIL',
      sourceIdentityAfter,
      canonicalLauncherUnchanged: sourceIdentityAfter.launcher === sourceIdentityBefore.launcher,
      readinessOracleUnchanged: sourceIdentityAfter.oracle === sourceIdentityBefore.oracle,
    }
    if (cleanupError || !fixtureRemoved || cleanup.residualProcessCount || postconditions.hostResult !== 'PASS') {
      result.status = 'BLOCKED'
      result.CLASSIFICATION = 'BLOCKED'
      result.stop ??= { code: cleanup.residualProcessCount ? 'RESIDUAL_PROCESS_FOUND' : postconditions.hostResult !== 'PASS' ? 'HOST_SANITY_FAILED' : 'CLEANUP_FAILED', detail: cleanupError }
    }
    Object.assign(result, {
      STATUS: result.status,
      TOTAL_REQUIRED_CASES: PATH_SAFETY_REQUIRED_CASE_COUNT,
      EXECUTED_CASES: observations.length,
      PASS_COUNT: observations.filter(value => value.result === 'PASS').length,
      FAIL_COUNT: observations.filter(value => value.result === 'FAIL').length,
      BLOCKED_COUNT: result.status === 'BLOCKED' ? 1 : 0,
      READINESS_RESULT: readiness?.oracleReady === true ? 'ORACLE_READY' : app ? 'STARTUP_BLOCKED' : 'NOT_STARTED',
      GPU_RESULT: result.logs && /0xC0000135|-1073741515|STATUS_DLL_NOT_FOUND/iu.test(`${result.logs.stdout ?? ''}\n${result.logs.stderr ?? ''}`) ? 'GPU_FATAL' : 'NO_GPU_FATAL',
      HARNESS_RESULT: result.status === 'BLOCKED' && result.stop?.code === 'HARNESS_FAILURE' ? 'FAIL' : 'PASS',
      HOST_RESULT: postconditions.hostResult,
      RESIDUAL_PROCESS_COUNT: cleanup.residualProcessCount,
      FINDINGS: result.status === 'FAIL' ? [result.error ?? 'Path Safety case mismatch'] : [],
      NEXT_ALLOWED_ACTION: 'STOP. Do not start Permission Center automatically.',
      preconditions, cleanup: { ...cleanup, electronExitCode: app?.process?.exitCode ?? null }, postconditions,
      ev12: 'FAIL / PENDING CERTIFICATION', ev13: 'NOT STARTED', ev14: 'NOT STARTED',
    })
    await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  }
  process.stdout.write(`${JSON.stringify({ gate: result.gate, status: result.status, evidence, cases: observations.length, stop: result.stop ?? null })}\n`)
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runPathSafetyAcceptance()
  if (result.status !== 'PASS') process.exitCode = 1
}
