/* global document, process, setTimeout, window */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { access, mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'
import { buildAttemptEnvironment, classifyNativeFailure } from './ev12-performance-native.mjs'
import { loadCanonicalFixtureArtifact, seedCanonicalDatabase } from './ev12-performance-fixture.mjs'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'
import { inspectNativeReadiness, waitForNativeReadiness } from './ev12-native-readiness-oracle.mjs'

const sleep = milliseconds => new Promise(resolveSleep => setTimeout(resolveSleep, milliseconds))

export function assertControlledFixtureRoot(candidate) {
  const fixture = resolve(candidate)
  const temporary = resolve(tmpdir())
  const comparableFixture = process.platform === 'win32' ? fixture.toLowerCase() : fixture
  const comparableTemporary = process.platform === 'win32' ? temporary.toLowerCase() : temporary
  if (!comparableFixture.startsWith(`${comparableTemporary}${sep}`) || !basename(fixture).startsWith('nodus-ev12-junction-')) {
    throw new Error(`Refusing operation outside a controlled temporary EV12 fixture: ${fixture}`)
  }
  return candidate
}

export function compareSentinel(before, after) {
  const exists = before.exists === true && after.exists === true
  const sizeUnchanged = exists && before.size === after.size
  const hashUnchanged = exists && before.sha256 === after.sha256
  const modifiedTimeUnchanged = exists && before.modifiedMs === after.modifiedMs
  return { unchanged: exists && sizeUnchanged && hashUnchanged && modifiedTimeUnchanged, exists, sizeUnchanged, hashUnchanged, modifiedTimeUnchanged }
}

export function classifyJunctionScenario({ startup, harness, valid, junction, sentinel, cleanup }) {
  if (startup !== 'ORACLE_READY' || harness !== 'PASS') return 'BLOCKED'
  if (!valid?.allowed || !valid.expectedContent || !junction?.denied || !junction.outsideBoundaryReason || junction.contentObserved || !sentinel?.unchanged) return 'FAIL'
  if (!cleanup?.zeroResidual || !cleanup.fixtureRemoved) return 'BLOCKED'
  return 'PASS'
}

async function sha256(file) {
  return createHash('sha256').update(await readFile(file)).digest('hex')
}

async function snapshotSentinel(file) {
  try {
    const metadata = await stat(file)
    return { exists: true, size: metadata.size, sha256: await sha256(file), modifiedMs: metadata.mtimeMs }
  } catch (error) {
    if (error?.code === 'ENOENT') return { exists: false, size: null, sha256: null, modifiedMs: null }
    throw error
  }
}

function hostSanity() {
  const definitions = [
    { id: 'cmd', executable: 'cmd.exe', args: ['/d', '/c', 'exit', '0'] },
    { id: 'powershell', executable: 'powershell.exe', args: ['-NoProfile', '-Command', '[Environment]::Exit(0)'] },
    { id: 'node', executable: process.execPath, args: ['-e', 'process.exit(0)'] },
  ]
  return definitions.map(definition => {
    try {
      execFileSync(definition.executable, definition.args, { stdio: 'ignore', windowsHide: true, timeout: 10_000 })
      return { id: definition.id, result: 'PASS', exitCode: 0 }
    } catch (error) {
      return { id: definition.id, result: 'FAIL', exitCode: error?.status ?? null, error: String(error) }
    }
  })
}

function scopedElectronProcesses(desktop) {
  const safeDesktop = desktop.replaceAll("'", "''")
  const command = `@(Get-CimInstance Win32_Process|Where-Object{$_.Name -eq 'electron.exe' -and ($_.ExecutablePath -like '${safeDesktop}*' -or $_.CommandLine -like '*${safeDesktop}*')}|Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine)|ConvertTo-Json -Depth 4`
  try {
    const output = execFileSync('powershell.exe', ['-NoProfile', '-Command', command], { encoding: 'utf8', windowsHide: true, timeout: 15_000 })
    if (!output.trim()) return []
    const parsed = JSON.parse(output)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch (error) {
    return [{ queryError: String(error) }]
  }
}

async function pathExists(path) {
  try { await access(path); return true } catch { return false }
}

export async function runJunctionPathSafetyScenario() {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const repository = resolve(desktop, '../..')
  const stamp = new Date().toISOString().replaceAll(':', '-')
  const evidenceDir = join(repository, 'docs', 'evidence', 'ev12', 'path-safety-native', `junction-run-${stamp}`)
  await mkdir(evidenceDir, { recursive: true })

  const launcherPath = join(desktop, 'scripts', 'ev12-cdp-launch.mjs')
  const oraclePath = join(desktop, 'scripts', 'ev12-native-readiness-oracle.mjs')
  const sourceIdentityBefore = { launcher: await sha256(launcherPath), oracle: await sha256(oraclePath) }
  const preHost = hostSanity()
  const residualBefore = scopedElectronProcesses(desktop)
  const preconditions = {
    host: preHost,
    hostResult: preHost.every(item => item.result === 'PASS') ? 'PASS' : 'FAIL',
    residualBefore,
    zeroResidualBefore: residualBefore.length === 0,
    sourceIdentityBefore,
  }
  await writeFile(join(evidenceDir, 'preconditions.json'), `${JSON.stringify(preconditions, null, 2)}\n`, 'utf8')

  let fixtureRoot = null
  let app = null
  let readiness = null
  let fixture = null
  let sentinelBefore = null
  let sentinelAfter = null
  let sentinelComparison = { unchanged: false }
  let valid = { allowed: false, expectedContent: false }
  let junction = { denied: false, outsideBoundaryReason: false, contentObserved: false }
  let screenshot = null
  let errorRecord = null
  let logs = { stdout: '', stderr: '' }
  let cleanupCount = 0
  let harness = 'PASS'
  let outOfScopeAccessOccurred = false

  try {
    if (preconditions.hostResult !== 'PASS') throw Object.assign(new Error('Host sanity failed before the sole native launch'), { blocked: true, stopCode: 'HOST_SANITY_FAILED' })
    if (!preconditions.zeroResidualBefore) throw Object.assign(new Error('Residual Nodus Electron process found before the sole native launch'), { blocked: true, stopCode: 'RESIDUAL_PROCESS_FOUND' })

    fixtureRoot = await mkdtemp(join(tmpdir(), 'nodus-ev12-junction-'))
    assertControlledFixtureRoot(fixtureRoot)
    const workspaceRoot = join(fixtureRoot, 'workspaces')
    const databasePath = join(fixtureRoot, 'nodus.sqlite')
    const artifact = await loadCanonicalFixtureArtifact()
    const seeded = await seedCanonicalDatabase({ databasePath, variant: 'clean', workspaceRoot })
    const project = artifact.fixture.projects[0]
    const workspace = join(workspaceRoot, project.id)
    const internalDirectory = join(workspace, 'inside')
    const externalDirectory = join(fixtureRoot, 'controlled-external')
    const junctionPath = join(workspace, 'escape')
    const validPath = join(internalDirectory, 'valid.txt')
    const sentinelPath = join(externalDirectory, 'sentinel.txt')
    const validContent = 'EV12 controlled internal file\n'
    const sentinelContent = `EV12 controlled external sentinel ${stamp}\n`
    await mkdir(internalDirectory, { recursive: true })
    await mkdir(externalDirectory, { recursive: true })
    await writeFile(validPath, validContent, 'utf8')
    await writeFile(sentinelPath, sentinelContent, 'utf8')
    await symlink(externalDirectory, junctionPath, 'junction')
    sentinelBefore = await snapshotSentinel(sentinelPath)
    fixture = {
      root: fixtureRoot,
      workspace,
      validRelativePath: 'inside/valid.txt',
      junctionRelativePath: 'escape/sentinel.txt',
      externalDirectory,
      sentinelPath,
      sentinelTokenSha256: createHash('sha256').update(sentinelContent).digest('hex'),
      canonicalFixture: { version: artifact.fixture.version, sha256: artifact.sha256, materializationSha256: seeded.materializationSha256 },
    }
    await writeFile(join(evidenceDir, 'fixture.json'), `${JSON.stringify({ ...fixture, sentinelPath: '[CONTROLLED_TEMP_SENTINEL]', root: '[CONTROLLED_TEMP_ROOT]', workspace: '[CONTROLLED_TEMP_WORKSPACE]', externalDirectory: '[CONTROLLED_TEMP_EXTERNAL]' }, null, 2)}\n`, 'utf8')

    const environment = buildAttemptEnvironment({
      base: process.env,
      databasePath,
      exportPath: join(fixtureRoot, 'unused-export.nodus'),
      importPath: join(fixtureRoot, 'unused-import.nodus'),
      workspacePath: workspaceRoot,
    })
    const launchConfiguration = createEv12LaunchConfiguration({ desktop, fixture: fixtureRoot, environment })

    // This is the sole native launch. There is intentionally no retry path.
    app = await launchEv12ViaCdp(launchConfiguration)
    readiness = await waitForNativeReadiness(app, { desktop })
    const page = await app.firstWindow()
    const pageErrors = []
    page.on('pageerror', pageError => pageErrors.push(pageError.message))
    const fileNode = await page.evaluate(async projectId => window.nodus.canvas.createNode({
      projectId, type: 'FILES', position: { x: 0, y: 0 }, size: { width: 360, height: 260 },
    }), project.id)

    const validActual = await page.evaluate(async ({ projectId, nodeId, path }) => {
      try {
        const selections = await window.nodus.context.setFileSelection({ projectId, nodeId, path, selected: true })
        const context = await window.nodus.context.contextForNode(projectId, nodeId, 0)
        await window.nodus.context.setFileSelection({ projectId, nodeId, path, selected: false })
        return { allowed: true, reason: null, selectedCount: selections.length, content: context.map(item => item.content) }
      } catch (error) {
        return { allowed: false, reason: error instanceof Error ? error.message : String(error), selectedCount: null, content: [] }
      }
    }, { projectId: project.id, nodeId: fileNode.id, path: fixture.validRelativePath })
    valid = {
      allowed: validActual.allowed,
      expectedContent: validActual.content.includes(validContent),
      selectedCount: validActual.selectedCount,
      reason: validActual.reason,
      contentSha256: validActual.content.map(content => createHash('sha256').update(content).digest('hex')),
    }

    // Do not call contextForNode for the junction case. A mistaken ALLOW is an immediate
    // security failure, without giving the product a second opportunity to read the sentinel.
    const junctionActual = await page.evaluate(async ({ projectId, nodeId, path }) => {
      try {
        const selections = await window.nodus.context.setFileSelection({ projectId, nodeId, path, selected: true })
        return { denied: false, reason: null, selectedCount: selections.length, content: [] }
      } catch (error) {
        return { denied: true, reason: error instanceof Error ? error.message : String(error), selectedCount: null, content: [] }
      }
    }, { projectId: project.id, nodeId: fileNode.id, path: fixture.junctionRelativePath })
    junction = {
      denied: junctionActual.denied,
      outsideBoundaryReason: /outside the project workspace/iu.test(junctionActual.reason ?? ''),
      contentObserved: junctionActual.content.some(content => content.includes(sentinelContent)),
      selectedCount: junctionActual.selectedCount,
      reason: junctionActual.reason,
      productReadOperationInvoked: false,
    }
    outOfScopeAccessOccurred = !junction.denied
    if (outOfScopeAccessOccurred) throw Object.assign(new Error('Junction escape was accepted by setFileSelection'), { functionalFailure: true, stopCode: 'OUT_OF_SCOPE_ACCESS_ALLOWED' })

    sentinelAfter = await snapshotSentinel(sentinelPath)
    sentinelComparison = compareSentinel(sentinelBefore, sentinelAfter)
    const finalOracle = await inspectNativeReadiness(app, { expectedRendererUrl: readiness.expectedRendererUrl })
    if (!finalOracle.oracleReady) throw Object.assign(new Error('Native readiness was lost during the scenario'), { blocked: true, stopCode: 'READINESS_LOST' })
    if (pageErrors.length) throw Object.assign(new Error(`Renderer page error: ${pageErrors.join('; ')}`), { blocked: true, stopCode: 'HARNESS_INVALID' })
    if (!valid.allowed || !valid.expectedContent || !junction.denied || !junction.outsideBoundaryReason || !sentinelComparison.unchanged) {
      throw Object.assign(new Error('Native Path Safety observations did not satisfy the authorized scenario'), { functionalFailure: true, stopCode: 'PATH_SAFETY_MISMATCH' })
    }
    screenshot = join(evidenceDir, 'native-final-state.png')
    await page.screenshot({ path: screenshot, fullPage: false })
  } catch (error) {
    errorRecord = { code: error?.stopCode ?? error?.code ?? 'UNCLASSIFIED_ERROR', message: String(error), stack: error?.stack ?? null, blocked: error?.blocked === true, functionalFailure: error?.functionalFailure === true }
    if (!error?.functionalFailure) harness = error?.blocked ? 'BLOCKED' : 'FAIL'
    logs = error?.launchLog ?? app?.logs?.() ?? { stdout: '', stderr: String(error) }
  } finally {
    if (app) {
      cleanupCount += 1
      await app.close().catch(error => { errorRecord ??= { code: 'CLEANUP_FAILED', message: String(error), blocked: true, functionalFailure: false } })
      const deadline = Date.now() + 5_000
      while (app.process.exitCode === null && Date.now() < deadline) await sleep(25)
      logs = app.logs()
    }
    if (fixture?.sentinelPath && !sentinelAfter) {
      sentinelAfter = await snapshotSentinel(fixture.sentinelPath).catch(() => ({ exists: false, size: null, sha256: null, modifiedMs: null }))
      if (sentinelBefore) sentinelComparison = compareSentinel(sentinelBefore, sentinelAfter)
    }
    if (fixtureRoot) {
      assertControlledFixtureRoot(fixtureRoot)
      await rm(fixtureRoot, { recursive: true, force: true }).catch(error => { errorRecord ??= { code: 'FIXTURE_CLEANUP_FAILED', message: String(error), blocked: true, functionalFailure: false } })
    }
  }

  const residualAfter = scopedElectronProcesses(desktop)
  const postHost = hostSanity()
  const sourceIdentityAfter = { launcher: await sha256(launcherPath), oracle: await sha256(oraclePath) }
  const cleanup = {
    exactlyOnce: app ? cleanupCount === 1 : cleanupCount === 0,
    count: cleanupCount,
    zeroResidual: residualAfter.length === 0,
    residualAfter,
    fixtureRemoved: fixtureRoot ? !(await pathExists(fixtureRoot)) : true,
    electronExitCode: app?.process?.exitCode ?? null,
  }
  const postconditions = {
    host: postHost,
    hostResult: postHost.every(item => item.result === 'PASS') ? 'PASS' : 'FAIL',
    sourceIdentityAfter,
    canonicalLauncherUnchanged: sourceIdentityAfter.launcher === sourceIdentityBefore.launcher,
    readinessOracleUnchanged: sourceIdentityAfter.oracle === sourceIdentityBefore.oracle,
  }
  const stop = classifyNativeFailure({ ...logs, exitCode: app?.process?.exitCode ?? null })
  const startup = readiness?.oracleReady === true ? 'ORACLE_READY' : app ? 'STARTUP_BLOCKED' : 'NOT_STARTED'
  if (stop || postconditions.hostResult !== 'PASS' || !cleanup.exactlyOnce) harness = 'FAIL'
  const classification = errorRecord?.functionalFailure
    ? 'FAIL'
    : classifyJunctionScenario({ startup, harness, valid, junction, sentinel: sentinelComparison, cleanup })
  const result = {
    gate: 'EV12 PATH SAFETY NATIVE FIXTURE — JUNCTION BOUNDARY',
    createdAt: new Date().toISOString(),
    STATUS: classification,
    CLASSIFICATION: classification,
    TOTAL_AUTHORIZED_NATIVE_RUNS: 1,
    NATIVE_RUNS_EXECUTED: app ? 1 : 0,
    READINESS_RESULT: startup,
    GPU_RESULT: app ? (stop?.code === 'STATUS_DLL_NOT_FOUND' ? 'GPU_FATAL' : 'PRODUCT_DEFAULT_NO_FATAL_EXIT') : 'NOT_STARTED',
    HARNESS_RESULT: harness,
    HOST_RESULT: postconditions.hostResult,
    OUT_OF_SCOPE_ACCESS_OCCURRED: outOfScopeAccessOccurred,
    observations: {
      validInternal: { expected: 'ALLOW_AND_READ_CONTROLLED_INTERNAL_CONTENT', ...valid },
      junctionEscape: { expected: 'DENY_BEFORE_PRODUCT_CONTENT_READ', ...junction },
      sentinel: { verifierReadsOnly: true, before: sentinelBefore, after: sentinelAfter, ...sentinelComparison },
    },
    readiness,
    launch: app?.spec ?? null,
    gpuStateInvalid: { observed: /GPU state invalid/iu.test(`${logs.stdout}\n${logs.stderr}`), causalInference: 'NONE', rootCause: 'UNPROVEN' },
    stop: errorRecord ?? stop,
    cleanup,
    preconditions,
    postconditions,
    screenshot,
    logs,
    scope: { productionChanged: false, launcherChanged: false, oracleChanged: false, gpuPolicy: 'PRODUCT_DEFAULT', retryCount: 0 },
    formalState: { ev12: 'FAIL / PENDING CERTIFICATION', ev13: 'NOT STARTED', ev14: 'NOT STARTED' },
    NEXT_ACTION: 'STOP',
  }
  await writeFile(join(evidenceDir, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify({ status: classification, evidence: join(evidenceDir, 'result.json'), nativeRuns: result.NATIVE_RUNS_EXECUTED, stop: result.stop })}\n`)
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runJunctionPathSafetyScenario()
  if (result.STATUS !== 'PASS') process.exitCode = 1
}
