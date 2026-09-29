/* global document, getComputedStyle, requestAnimationFrame, setTimeout, window */
import { performance } from 'node:perf_hooks'
import { access, mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createCoreApplication } from '@nodus/core'

import { EV12_PERFORMANCE_CONTRACT, assertNormalGpuLaunch } from './ev12-performance-contract.mjs'
import { loadCanonicalFixtureArtifact, seedCanonicalDatabase } from './ev12-performance-fixture.mjs'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'
import { waitForNativeReadiness } from './ev12-native-readiness-oracle.mjs'

export const EV12_NATIVE_SCENARIOS = Object.freeze([
  Object.freeze({ id: 'permission-evaluation', metrics: EV12_PERFORMANCE_CONTRACT.scenarios[0], variant: 'clean', nativeUi: false }),
  Object.freeze({ id: 'permission-ui', metrics: EV12_PERFORMANCE_CONTRACT.scenarios[1], variant: 'clean', nativeUi: true }),
  Object.freeze({ id: 'recovery', metrics: EV12_PERFORMANCE_CONTRACT.scenarios[2], variant: 'paired', nativeUi: true }),
  Object.freeze({ id: 'export-import', metrics: EV12_PERFORMANCE_CONTRACT.scenarios[3], variant: 'clean', nativeUi: true }),
])

export function buildAttemptEnvironment({ base, databasePath, exportPath, importPath, workspacePath }) {
  const environment = {
    ...base,
    VITE_DEV_SERVER_URL: '',
    NODUS_SMOKE_TEST: '',
    NODUS_CANVAS_FIXTURE: '',
    NODUS_EV12_FIXTURE: '1',
    NODUS_DATA_PATH: databasePath,
    NODUS_EV12_EXPORT_PATH: exportPath,
    NODUS_EV12_IMPORT_PATH: importPath,
    NODUS_EV12_WORKSPACE_PATH: workspacePath,
  }
  delete environment.ELECTRON_RUN_AS_NODE
  return environment
}

export function sanitizePerformanceLaunchSpec(spec) {
  if (!spec) return null
  const environment = spec.env ?? {}
  const keys = Object.keys(environment).sort()
  const values = {}
  for (const key of keys) {
    if (/TOKEN|SECRET|PASSWORD|KEY/iu.test(key)) values[key] = '[REDACTED]'
    else if (/^(?:NODUS_|VITE_DEV_SERVER_URL$|ELECTRON_RUN_AS_NODE$|PROCESSOR_ARCHITECTURE$|SYSTEMROOT$|TEMP$|TMP$)/iu.test(key)) values[key] = environment[key]
  }
  return { ...spec, env: { keys, values } }
}

export function nearestRankPercentile(values, quantile) {
  if (!values.length || !Number.isFinite(quantile) || quantile <= 0 || quantile > 1 || values.some(value => !Number.isFinite(value))) throw new Error('finite values and a quantile in (0,1] are required')
  const sorted = [...values].sort((left, right) => left - right)
  return sorted[Math.ceil(quantile * sorted.length) - 1]
}

export async function dispatchTrustedClick({ page, locator, clock = () => performance.now() }) {
  const automationRequestedAt = clock()
  await locator.waitFor({ state: 'visible' })
  const readiness = await locator.evaluate(async element => {
    const sample = () => {
      const rect = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const hit = document.elementFromPoint(centerX, centerY)
      return {
        attached: element.isConnected,
        visible: rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0,
        enabled: !element.matches(':disabled') && element.getAttribute('aria-disabled') !== 'true',
        receivesEvents: hit === element || Boolean(hit && element.contains(hit)),
        rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        x: centerX,
        y: centerY,
      }
    }
    const first = sample()
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const second = sample()
    const stable = first.rect.x === second.rect.x && first.rect.y === second.rect.y && first.rect.width === second.rect.width && first.rect.height === second.rect.height
    return { ...second, stable, ready: second.attached && second.visible && second.enabled && second.receivesEvents && stable }
  })
  if (!readiness.ready) {
    const state = ['attached', 'visible', 'enabled', 'receivesEvents', 'stable'].map(key => `${key}=${readiness[key]}`).join(',')
    throw new Error(`PRODUCT_INPUT_TARGET_NOT_READY:${state}`)
  }
  const session = await page.context().newCDPSession(page)
  try {
    const inputDispatchAt = clock()
    await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: readiness.x, y: readiness.y, button: 'left', clickCount: 1 })
    await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: readiness.x, y: readiness.y, button: 'left', clickCount: 1 })
    const inputDeliveryCompletedAt = clock()
    return {
      clockId: 'node-performance', automationRequestedAt, inputDispatchAt, inputDeliveryCompletedAt,
      automationPreparationDurationMs: inputDispatchAt - automationRequestedAt,
      inputDeliveryDurationMs: inputDeliveryCompletedAt - inputDispatchAt,
      productReadiness: readiness,
    }
  } finally {
    await session.detach()
  }
}

export function finalizeInteractionTiming(dispatch, visibleAt) {
  if (!Number.isFinite(visibleAt) || visibleAt < dispatch.inputDispatchAt) throw new Error('VISIBLE_STATE_MARKER_INVALID')
  return {
    automationRequestedAt: dispatch.automationRequestedAt,
    inputDispatchAt: dispatch.inputDispatchAt,
    inputDeliveryCompletedAt: dispatch.inputDeliveryCompletedAt,
    automationPreparationDurationMs: dispatch.automationPreparationDurationMs,
    productResponseDurationMs: visibleAt - dispatch.inputDispatchAt,
    inputDeliveryDurationMs: dispatch.inputDeliveryDurationMs,
    intervalsOverlap: false,
    timingMarker: { clockId: dispatch.clockId, t0: dispatch.inputDispatchAt, t1: visibleAt },
  }
}

export function classifyNativeFailure({ stdout = '', stderr = '', exitCode = null }) {
  const text = `${stdout}\n${stderr}`
  if (/0xC0000135|-1073741515|STATUS_DLL_NOT_FOUND/iu.test(text) || exitCode === -1073741515) return { code: 'STATUS_DLL_NOT_FOUND', detail: '0xC0000135 / STATUS_DLL_NOT_FOUND' }
  if (exitCode !== null && exitCode !== 0) return { code: 'ABNORMAL_EXIT', detail: `Electron exit ${exitCode}` }
  return null
}

export function validateNativeAdapterOutput(definition, output) {
  const errors = []
  if (definition.nativeUi && (output.ready !== true || output.readinessOracle !== 'EV12_COMPOSITE_EXISTING_ORACLE_V1')) errors.push('COMPOSITE_READINESS_MISSING')
  try { if (definition.nativeUi) assertNormalGpuLaunch(output.launch) } catch { errors.push('GPU_LAUNCH_POLICY_INVALID') }
  for (const metric of definition.metrics) {
    if (!Number.isFinite(output.metrics?.[metric]) && !(metric === 'recoveryStartupOverhead' && Number.isFinite(output.cleanStartupMs) && Number.isFinite(output.recoveryStartupMs))) errors.push(`${metric}:METRIC_MISSING`)
    const marker = output.timingMarkers?.[metric]
    if (!marker || !Number.isFinite(marker.t0) || !Number.isFinite(marker.t1)) errors.push(`${metric}:TIMING_MARKER_MISSING`)
    else if ((marker.t0ClockId ?? marker.clockId) !== (marker.t1ClockId ?? marker.clockId)) errors.push(`${metric}:CROSS_CLOCK_TIMING`)
    if (EV12_PERFORMANCE_CONTRACT.dispatchBoundaryMetrics.includes(metric)) {
      const decomposition = output.measurementDecomposition?.[metric]
      if (!decomposition || !Number.isFinite(decomposition.automationPreparationDurationMs) || !Number.isFinite(decomposition.productResponseDurationMs) || !Number.isFinite(decomposition.inputDeliveryDurationMs)) errors.push(`${metric}:MEASUREMENT_DECOMPOSITION_MISSING`)
      else if (decomposition.productResponseDurationMs !== output.metrics?.[metric]) errors.push(`${metric}:MEASUREMENT_DECOMPOSITION_MISMATCH`)
    }
  }
  return { valid: errors.length === 0, errors }
}

export async function waitForDesktopReady(app, timeoutMs = 60_000) {
  const started = performance.now()
  while (performance.now() - started < timeoutMs) {
    const logs = app.logs()
    if (/"event"\s*:\s*"NODUS_DESKTOP_READY"/u.test(logs.stdout)) return { observedAt: performance.now(), logs }
    const stop = classifyNativeFailure({ ...logs, exitCode: app.process.exitCode })
    if (stop) throw Object.assign(new Error(stop.detail), { stop, launchLog: logs })
    await new Promise(resolve => setTimeout(resolve, 10))
  }
  const logs = app.logs()
  throw Object.assign(new Error('NODUS_DESKTOP_READY timeout'), { stop: { code: 'NODUS_DESKTOP_READY_LOST', detail: 'READY timeout' }, launchLog: logs })
}

export async function waitForPerformanceReadiness(app, options = {}) {
  try {
    const observation = await waitForNativeReadiness(app, options)
    return {
      ...observation,
      observedAtMonotonic: performance.now(),
      logs: app.logs(),
    }
  } catch (error) {
    const stop = error?.code === 'EV12_GPU_FATAL'
      ? { code: 'STATUS_DLL_NOT_FOUND', detail: '0xC0000135 / STATUS_DLL_NOT_FOUND' }
      : error?.code === 'EV12_ELECTRON_EXIT'
        ? { code: 'ABNORMAL_EXIT', detail: error.message }
        : error?.code === 'EV12_NATIVE_READINESS_TIMEOUT'
          ? { code: 'COMPOSITE_READINESS_LOST', detail: error.message }
          : null
    if (stop) error.stop = stop
    throw error
  }
}

export async function createNativeScenarioState({ definition, attemptId, evidenceDir, desktop, environment }) {
  const temporaryRoot = await mkdtemp(join(tmpdir(), `nodus-ev12-${definition.id}-`))
  const rawDir = join(evidenceDir, 'raw', attemptId)
  await mkdir(rawDir, { recursive: true })
  const artifact = await loadCanonicalFixtureArtifact()
  const prepare = async (name, variant) => {
    const root = join(temporaryRoot, name)
    const workspacePath = join(root, 'workspace')
    await mkdir(workspacePath, { recursive: true })
    const databasePath = join(root, 'nodus.sqlite')
    const exportPath = join(root, 'canonical-export.nodus')
    const importPath = exportPath
    const seeded = await seedCanonicalDatabase({ databasePath, variant, workspaceRoot: workspacePath })
    const env = buildAttemptEnvironment({ base: environment, databasePath, exportPath, importPath, workspacePath })
    const launchConfiguration = createEv12LaunchConfiguration({ desktop, fixture: root, environment: env })
    return { name, variant, root, desktop, workspacePath, databasePath, exportPath, importPath, seeded, launchConfiguration }
  }
  if (definition.variant === 'paired') return { attemptId, definition, temporaryRoot, rawDir, fixture: artifact, clean: await prepare('clean', 'clean'), recovery: await prepare('recovery', 'recovery') }
  return { attemptId, definition, temporaryRoot, rawDir, fixture: artifact, primary: await prepare('primary', definition.variant) }
}

async function observe(state, checkpoint, patch = {}) {
  await state?.observability?.checkpoint(checkpoint, patch)
}

async function observePrimaryError(state, error, metadata) {
  await state?.observability?.recordPrimaryError(error, metadata)
}

async function launchPrepared(prepared, state) {
  const spawnAt = performance.now()
  await observe(state, 'LAUNCH_REQUESTED', { PROCESS_CREATE_ATTEMPTED: true, PROCESS_CREATED: 'UNKNOWN', CDP_ATTEMPTED: true, CDP_CONNECTED: 'UNKNOWN' })
  await observe(state, 'CDP_CONNECTING')
  let app
  try {
    app = await (state?.runtime?.launchEv12ViaCdp ?? launchEv12ViaCdp)(prepared.launchConfiguration)
  } catch (error) {
    await observePrimaryError(state, error, { stage: 'CDP_CONNECTING', sourceComponent: 'cdp-launcher' })
    throw error
  }
  const processPatch = state?.observeProcessTree ? await state.observeProcessTree(app.process?.pid) : { PROCESS_CREATED: true, ELECTRON_PID: app.process?.pid ?? 'NOT_OBSERVED' }
  await observe(state, 'PROCESS_CREATED', processPatch)
  await observe(state, 'CDP_CONNECTED', { CDP_CONNECTED: true })
  await observe(state, 'ORACLE_STARTED', { ORACLE_EVALUATION_STARTED: true, ORACLE_READY: 'PENDING' })
  let ready
  try {
    ready = await waitForPerformanceReadiness(app, { desktop: prepared.desktop })
  } catch (error) {
    await observePrimaryError(state, error, { stage: 'ORACLE_STARTED', sourceComponent: 'readiness-oracle' })
    throw error
  }
  await observe(state, 'ORACLE_READY', { ORACLE_COMPONENT_RESULTS: ready.requiredComponents, ORACLE_READY: true })
  const page = await app.firstWindow()
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  await observe(state, 'CLEANUP_REGISTERED', { CLEANUP_REGISTERED: true, CLEANUP_RESULT: 'PENDING' })
  return { app, page, pageErrors, spawnAt, readyAt: ready.observedAtMonotonic, startupMs: ready.observedAtMonotonic - spawnAt, readiness: ready, cleanup: { called: false, count: 0, result: 'PENDING', exitCode: app.process.exitCode } }
}

function initialCleanupState(process) {
  const exitCode = Number.isInteger(process?.exitCode) ? process.exitCode : null
  const signalCode = process?.signalCode ?? null
  return {
    called: false, started: false, completed: false, failed: false, count: 0,
    result: 'PENDING', exitObserved: exitCode !== null || signalCode !== null, exitCode, signalCode,
  }
}

export async function closePerformanceLaunch(launch, { exitObservationTimeoutMs = 5_000, pollIntervalMs = 20 } = {}) {
  if (!launch?.app) return
  launch.cleanup ??= initialCleanupState(launch.app.process)
  if (launch.cleanup.called) return launch.cleanup
  launch.cleanup.called = true
  launch.cleanup.started = true
  launch.cleanup.count += 1
  let closeError = null
  await launch.app.close().catch(error => { closeError = error })
  const started = performance.now()
  while (launch.app.process.exitCode === null && launch.app.process.signalCode == null && performance.now() - started < exitObservationTimeoutMs) await new Promise(resolve => setTimeout(resolve, pollIntervalMs))
  launch.cleanup.exitCode = Number.isInteger(launch.app.process.exitCode) ? launch.app.process.exitCode : null
  launch.cleanup.signalCode = launch.app.process.signalCode ?? null
  launch.cleanup.exitObserved = launch.cleanup.exitCode !== null || launch.cleanup.signalCode !== null
  launch.cleanup.completed = !closeError
  launch.cleanup.failed = Boolean(closeError)
  launch.cleanup.result = closeError ? 'FAIL' : 'PASS'
  if (closeError) launch.cleanup.error = String(closeError)
  return launch.cleanup
}

async function preserveLaunch(rawDir, name, launch) {
  if (!launch) return null
  const logs = launch.app.logs()
  const rendererHardware = await launch.page.evaluate(() => {
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl')
    const extension = context?.getExtension('WEBGL_debug_renderer_info')
    return {
      devicePixelRatio: window.devicePixelRatio,
      screen: { width: window.screen.width, height: window.screen.height, availWidth: window.screen.availWidth, availHeight: window.screen.availHeight },
      userAgent: window.navigator.userAgent,
      webgl: context ? {
        vendor: extension ? context.getParameter(extension.UNMASKED_VENDOR_WEBGL) : context.getParameter(context.VENDOR),
        renderer: extension ? context.getParameter(extension.UNMASKED_RENDERER_WEBGL) : context.getParameter(context.RENDERER),
        version: context.getParameter(context.VERSION),
      } : null,
    }
  }).catch(error => ({ unavailable: true, error: String(error) }))
  const screenshot = join(rawDir, `${name}.png`)
  await launch.page.screenshot({ path: screenshot, fullPage: false }).catch(() => undefined)
  const record = {
    name,
    pid: launch.app.process.pid,
    exitCodeBeforeHarnessClose: launch.app.process.exitCode,
    readyAtMonotonic: launch.readyAt,
    readiness: launch.readiness,
    startupMs: launch.startupMs,
    pageErrors: launch.pageErrors,
    rendererHardware,
    gpuStateInvalidObserved: /GPU state invalid/iu.test(logs.stderr),
    stdout: logs.stdout,
    stderr: logs.stderr,
    screenshot,
    launch: sanitizePerformanceLaunchSpec(launch.app.spec),
  }
  const file = join(rawDir, `${name}.json`)
  await writeFile(file, `${JSON.stringify(record, null, 2)}\n`, 'utf8')
  return { file, screenshot, pid: record.pid, exitCodeBeforeHarnessClose: record.exitCodeBeforeHarnessClose, gpuStateInvalidObserved: record.gpuStateInvalidObserved, pageErrors: record.pageErrors, rendererHardware, cleanup: launch.cleanup }
}

function stopFromError(error) {
  if (error?.stop) return error.stop
  const logs = error?.launchLog ?? { stdout: '', stderr: String(error) }
  return classifyNativeFailure({ ...logs, exitCode: error?.exitCode ?? null })
}

export async function runPermissionEvaluationAttempt(state) {
  const fixture = state.fixture.fixture
  const core = createCoreApplication({ databasePath: state.primary.databasePath })
  const durations = []
  const decisions = []
  const batchStarted = performance.now()
  try {
    core.start()
    for (const request of fixture.permissionRequests) {
      const intent = {
        projectId: request.projectId, workSessionId: request.workSessionId, nodeId: request.nodeId,
        runId: request.runId, terminalSessionId: null, capability: request.capability,
        resource: request.resource, action: request.action, reason: request.reason,
      }
      const t0 = performance.now()
      const result = core.permissionService.evaluate(intent)
      const t1 = performance.now()
      durations.push(t1 - t0); decisions.push(result.decision)
    }
    const batchEnded = performance.now()
    await core.stop()
    const p95 = nearestRankPercentile(durations, 0.95)
    const raw = { batchSize: durations.length, percentile: { method: 'nearest-rank', quantile: 0.95, valueMs: p95 }, durationsMs: durations, decisions, fixtureSha256: state.fixture.sha256 }
    await writeFile(join(state.rawDir, 'permission-evaluation.json'), `${JSON.stringify(raw, null, 2)}\n`, 'utf8')
    return { observable: true, metrics: { permissionEvaluation: p95 }, timingMarkers: { permissionEvaluation: { clockId: 'node-performance', t0: batchStarted, t1: batchEnded } }, raw }
  } catch (error) {
    try { core.database.close() } catch { /* database was already closed */ }
    return { observable: false, reason: 'PERMISSION_EVALUATION_UNOBSERVABLE', raw: { error: String(error), stack: error?.stack } }
  }
}

async function openTransfer(page) {
  await page.keyboard.press('Control+k')
  const commands = page.getByRole('dialog', { name: 'Commands', exact: true })
  await commands.waitFor()
  await commands.getByRole('combobox').fill('Import or export project')
  await commands.getByRole('option', { name: /Import or export project/iu }).click()
  const transfer = page.getByRole('dialog', { name: 'Project transfer', exact: true })
  await transfer.waitFor()
  return transfer
}

async function approvePendingPath(page, path) {
  const card = page.locator('.permission-card').filter({ hasText: path }).last()
  await card.waitFor()
  await card.getByRole('button', { name: 'Allow once', exact: true }).click()
}

const permissionIdentityFields = Object.freeze(['projectId', 'capability', 'resource', 'workSessionId', 'nodeId', 'runId', 'sessionId'])

export function selectPendingPermissionRequest(snapshot, identity) {
  const matches = (snapshot?.pending ?? []).filter(request => request.status === 'PENDING' && permissionIdentityFields.every(field => request[field] === identity[field]))
  if (matches.length > 1) throw new Error('Multiple pending permission requests match the structural identity')
  return matches[0] ?? null
}

export async function waitForPendingPermissionRequest(snapshot, identity, { timeoutMs = 30_000, pollIntervalMs = 50 } = {}) {
  const started = performance.now()
  while (performance.now() - started < timeoutMs) {
    const request = selectPendingPermissionRequest(await snapshot(), identity)
    if (request) return request
    await new Promise(resolve => setTimeout(resolve, pollIntervalMs))
  }
  throw new Error(`Pending permission request was not materialized for ${identity.capability}: ${identity.resource}`)
}

export async function permissionRequestCard(dialog, request) {
  const card = dialog.locator('.permission-card').filter({ hasText: request.resource })
  await card.waitFor()
  const count = await card.count()
  if (count !== 1) throw new Error(`Expected exactly one rendered permission card for resource ${request.resource}; observed ${count}`)
  return card
}

export async function resolvePermissionUiExportWithAllowOnce({ matching, request, expectedExportPath, readPendingExport, snapshot, verifyExportFile = access, checkpoint = async () => undefined }) {
  const allowOnce = matching.getByRole('button', { name: 'Allow once', exact: true })
  await allowOnce.click()
  await checkpoint('ALLOW_ONCE_TRIGGERED', { ALLOW_ONCE_TRIGGERED: true })

  const exportResult = await readPendingExport()
  const permissionSnapshot = await snapshot()
  const permission = (permissionSnapshot?.recent ?? []).find(candidate => candidate.id === request.id && permissionIdentityFields.every(field => candidate[field] === request[field]))
  if (!permission || permission.status !== 'GRANTED' || permission.decisionScope !== null) {
    throw new Error('ALLOW_ONCE did not grant the structurally matched permission request')
  }
  await checkpoint('PERMISSION_RESOLVED_ALLOW_ONCE', {
    PERMISSION_REQUEST_RESOLVED: true,
    PERMISSION_REQUEST_RESOLUTION: 'ALLOW_ONCE',
    PERMISSION_RESOLVED_ALLOW_ONCE: true,
    PERMISSION_RESOLVED_STATUS: permission.status,
    PERMISSION_RESOLVED_SCOPE: permission.decisionScope,
  })

  if (!exportResult || typeof exportResult !== 'object' || exportResult.path !== expectedExportPath || !exportResult.preview) {
    throw new Error('bundle.exportProject did not resume with the expected controlled export result')
  }
  await checkpoint('EXPORT_RESUMED', { EXPORT_RESUMED: true, EXPORT_RESULT_PATH: exportResult.path })
  await verifyExportFile(expectedExportPath)
  await checkpoint('EXPORT_COMPLETED', {
    EXPORT_COMPLETED: true,
    EXPORT_FILE_OBSERVED: true,
    NATIVE_SAVE_DIALOG_INTERCEPTED: false,
  })
  return { permission, exportResult }
}

export async function runPermissionUiAttempt(state) {
  let launch
  try {
    launch = await launchPrepared(state.primary, state)
    await launch.page.locator('.canvas-node').first().waitFor()
    const button = launch.page.locator('.navigation-actions').getByRole('button', { name: 'Permission Center', exact: true })
    await observe(state, 'COLLECTOR_STARTED', { COLLECTOR_STARTED: true, COLLECTOR_RESULT: 'PENDING' })
    await observe(state, 'COUNTERS_STARTED', { COUNTERS_STARTED: true, COUNTER_RESULT: 'PENDING' })
    await observe(state, 'SCENARIO_STARTED')
    const openDispatch = await dispatchTrustedClick({ page: launch.page, locator: button })
    const dialog = launch.page.getByRole('dialog', { name: 'Permission Center', exact: true })
    await dialog.waitFor()
    await dialog.locator('.permission-policy-form').waitFor()
    await dialog.locator('.permission-card').first().getByRole('button', { name: 'Allow once', exact: true }).waitFor()
    const openT1 = performance.now()
    const openTiming = finalizeInteractionTiming(openDispatch, openT1)
    const projectId = state.fixture.fixture.projects[0].id
    const launchEnvironment = launch.app.spec?.env ?? {}
    if (launchEnvironment.NODUS_EV12_FIXTURE !== '1' || launchEnvironment.NODUS_EV12_EXPORT_PATH !== state.primary.exportPath) {
      throw new Error('Controlled EV12 fixture environment is not active for permission-ui export')
    }
    await observe(state, 'CONTROLLED_FIXTURE_CONFIRMED', {
      CONTROLLED_FIXTURE_ACTIVE: true,
      CONTROLLED_EXPORT_PATH: state.primary.exportPath,
      NATIVE_SAVE_DIALOG_INTERCEPTED: 'NOT_OBSERVED',
    })
    const pendingT0 = performance.now()
    await launch.page.evaluate(id => { window.__ev12PerfPending = window.nodus.bundle.exportProject(id).catch(error => String(error)) }, projectId)
    const identity = {
      projectId, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: state.primary.exportPath,
      workSessionId: null, nodeId: null, runId: null, sessionId: null,
    }
    const request = await waitForPendingPermissionRequest(
      () => launch.page.evaluate(id => window.nodus.permissions.snapshot(id), projectId),
      identity,
    )
    await observe(state, 'PERMISSION_REQUEST_PENDING', {
      PERMISSION_REQUEST_CREATED: true,
      PERMISSION_REQUEST_PENDING: true,
      PERMISSION_REQUEST_ID: request.id,
      PERMISSION_REQUEST_RESOURCE: request.resource,
      PERMISSION_REQUEST_ACTION_OBSERVED: request.action,
      PERMISSION_REQUEST_IDENTITY: Object.fromEntries(permissionIdentityFields.map(field => [field, request[field]])),
      PERMISSION_REQUEST_MATCHED: true,
    })
    const matching = await permissionRequestCard(dialog, request)
    await matching.getByRole('button', { name: 'Allow once', exact: true }).waitFor()
    await observe(state, 'PERMISSION_REQUEST_RENDERED', {
      PERMISSION_REQUEST_VISIBLE_TO_UI: true,
      PERMISSION_REQUEST_RENDERED: true,
      ALLOW_ONCE_CONTROL_READY: true,
    })
    const pendingT1 = performance.now()
    const continuation = await resolvePermissionUiExportWithAllowOnce({
      matching,
      request,
      expectedExportPath: state.primary.exportPath,
      readPendingExport: () => launch.page.evaluate(async () => window.__ev12PerfPending),
      snapshot: () => launch.page.evaluate(id => window.nodus.permissions.snapshot(id), projectId),
      checkpoint: (id, patch) => observe(state, id, patch),
    })
    const preserved = await preserveLaunch(state.rawDir, 'permission-ui', launch)
    if (launch.pageErrors.length) return { stop: { code: 'APPLICATION_PAGE_ERROR', detail: launch.pageErrors.join('; ') }, raw: preserved }
    await observe(state, 'SCENARIO_COMPLETED', { COLLECTOR_RESULT: 'PASS', COUNTER_RESULT: 'PASS' })
    return {
      observable: true, ready: true, readinessOracle: launch.readiness.oracle,
      metrics: { permissionCenterOpen: openTiming.productResponseDurationMs, pendingRequestRender: pendingT1 - pendingT0 },
      timingMarkers: { permissionCenterOpen: openTiming.timingMarker, pendingRequestRender: { clockId: 'node-performance', t0: pendingT0, t1: pendingT1 } },
      measurementDecomposition: { permissionCenterOpen: { ...openTiming, productReadiness: openDispatch.productReadiness } },
      launch: launch.app.spec,
      raw: { ...preserved, permissionResolution: continuation.permission, exportResult: continuation.exportResult },
    }
  } catch (error) {
    await observePrimaryError(state, error, { stage: state?.observability?.state?.LAST_SUCCESSFUL_CHECKPOINT ?? 'NOT_OBSERVED', sourceComponent: 'permission-ui-adapter' })
    const stop = stopFromError(error) ?? { code: 'HARNESS_MATERIAL_ERROR', detail: error instanceof Error ? error.message : String(error) }
    return { observable: false, stop, reason: 'NATIVE_PERMISSION_UI_UNOBSERVABLE', raw: { observabilityFile: state?.observability?.file ?? null } }
  } finally {
    if (launch) {
      await observe(state, 'CLEANUP_STARTED', { CLEANUP_STARTED: true })
      const cleanup = await closePerformanceLaunch(launch)
      const cleanupPatch = {
        CLEANUP_STARTED: cleanup?.started ?? false,
        CLEANUP_COUNT: cleanup?.count ?? 0,
        CLEANUP_COMPLETED: cleanup?.completed ?? false,
        CLEANUP_FAILED: cleanup?.failed ?? true,
        CLEANUP_RESULT: cleanup?.result ?? 'UNKNOWN',
        ELECTRON_EXIT_OBSERVED: cleanup?.exitObserved ?? false,
        ELECTRON_EXIT_CODE: cleanup?.exitCode ?? 'NOT_OBSERVED',
        ELECTRON_SIGNAL_CODE: cleanup?.signalCode ?? 'NOT_OBSERVED',
        TERMINATION_REQUESTED_BY: 'performance-adapter-finally',
      }
      if (cleanup?.error) {
        await observe(state, 'CLEANUP_STATE_OBSERVED', cleanupPatch)
        await state?.observability?.recordCleanupError(new Error(cleanup.error), { stage: 'CLEANUP_STARTED' })
      } else await observe(state, 'CLEANUP_COMPLETED', cleanupPatch)
    } else {
      await observe(state, 'CLEANUP_NOT_REGISTERED', { CLEANUP_REGISTERED: false, CLEANUP_RESULT: 'NOT_STARTED' })
    }
  }
}

export async function runRecoveryAttempt(state) {
  let cleanLaunch
  let recoveryLaunch
  try {
    cleanLaunch = await launchPrepared(state.clean, state)
    const cleanStartupMs = cleanLaunch.startupMs
    const cleanSpawnAt = cleanLaunch.spawnAt
    await preserveLaunch(state.rawDir, 'recovery-clean', cleanLaunch)
    await closePerformanceLaunch(cleanLaunch); cleanLaunch = null
    recoveryLaunch = await launchPrepared(state.recovery, state)
    const notice = recoveryLaunch.page.getByRole('status').filter({ hasText: 'Workspace recovered' })
    const activityDispatch = await dispatchTrustedClick({ page: recoveryLaunch.page, locator: notice.getByRole('button', { name: 'View Activity', exact: true }) })
    const dialog = recoveryLaunch.page.getByRole('dialog', { name: 'Project environment', exact: true })
    await dialog.waitFor()
    await dialog.getByText(/Workspace recovered/iu).first().waitFor()
    const activityT1 = performance.now()
    const activityTiming = finalizeInteractionTiming(activityDispatch, activityT1)
    const preserved = await preserveLaunch(state.rawDir, 'recovery-unclean', recoveryLaunch)
    if (recoveryLaunch.pageErrors.length) return { stop: { code: 'APPLICATION_PAGE_ERROR', detail: recoveryLaunch.pageErrors.join('; ') }, raw: preserved }
    const delta = recoveryLaunch.startupMs - cleanStartupMs
    return {
      observable: true, ready: true, readinessOracle: recoveryLaunch.readiness.oracle,
      cleanStartupMs, recoveryStartupMs: recoveryLaunch.startupMs,
      metrics: { recoveryStartupOverhead: delta, activityAfterRecovery: activityTiming.productResponseDurationMs },
      timingMarkers: {
        recoveryStartupOverhead: { clockId: 'node-performance-duration-delta', t0: 0, t1: delta, clean: { t0: cleanSpawnAt, durationMs: cleanStartupMs }, recovery: { t0: recoveryLaunch.spawnAt, durationMs: recoveryLaunch.startupMs } },
        activityAfterRecovery: activityTiming.timingMarker,
      },
      measurementDecomposition: { activityAfterRecovery: { ...activityTiming, productReadiness: activityDispatch.productReadiness, recoveryReadyToInputDispatchMs: activityDispatch.inputDispatchAt - recoveryLaunch.readyAt } },
      launch: recoveryLaunch.app.spec,
      raw: preserved,
    }
  } catch (error) {
    await observePrimaryError(state, error, { stage: state?.observability?.state?.LAST_SUCCESSFUL_CHECKPOINT ?? 'NOT_OBSERVED', sourceComponent: 'recovery-adapter' })
    const stop = stopFromError(error)
    return { observable: false, stop: stop ?? { code: 'HARNESS_MATERIAL_ERROR', detail: error instanceof Error ? error.message : String(error) }, reason: 'NATIVE_RECOVERY_UNOBSERVABLE', raw: { observabilityFile: state?.observability?.file ?? null } }
  } finally { await closePerformanceLaunch(cleanLaunch); await closePerformanceLaunch(recoveryLaunch) }
}

export async function runExportImportAttempt(state) {
  let launch
  try {
    launch = await launchPrepared(state.primary, state)
    await launch.page.locator('.canvas-node').first().waitFor()
    const transfer = await openTransfer(launch.page)
    const exportT0 = performance.now()
    await transfer.getByRole('button', { name: 'Export .nodus', exact: true }).click()
    await approvePendingPath(launch.page, state.primary.exportPath)
    await transfer.getByText(/Exported .* safely/u).waitFor()
    await access(state.primary.exportPath)
    const exportT1 = performance.now()

    const previewT0 = performance.now()
    await transfer.getByRole('button', { name: 'Choose import', exact: true }).click()
    await approvePendingPath(launch.page, state.primary.importPath)
    await transfer.getByText('Validated import', { exact: true }).waitFor()
    await transfer.locator('.bundle-summary').waitFor().catch(() => undefined)
    const previewT1 = performance.now()

    const originalIds = new Set(state.fixture.fixture.projects.map(project => project.id))
    const importT0 = performance.now()
    await transfer.getByRole('button', { name: 'Import into a new workspace', exact: true }).click()
    await approvePendingPath(launch.page, state.primary.importPath)
    await transfer.getByText(/Imported .* without executing project content/u).waitFor()
    const importT1 = performance.now()
    await launch.page.locator('.canvas-node').first().waitFor()
    const imported = await launch.page.evaluate(async ids => {
      const projects = await window.nodus.canvas.listProjects()
      const project = projects.find(value => !ids.includes(value.id))
      if (!project) return null
      const snapshot = await window.nodus.canvas.snapshot(project.id)
      return { id: project.id, name: project.name, nodes: snapshot.nodes.length, connections: snapshot.connections.length }
    }, [...originalIds])
    if (!imported || imported.nodes !== 40 || imported.connections !== 60) throw new Error(`Imported canonical identity/content mismatch: ${JSON.stringify(imported)}`)
    await launch.page.waitForFunction(() => document.querySelectorAll('.canvas-node').length >= 40)
    const canvasT1 = performance.now()
    const preserved = await preserveLaunch(state.rawDir, 'export-import', launch)
    if (launch.pageErrors.length) return { stop: { code: 'APPLICATION_PAGE_ERROR', detail: launch.pageErrors.join('; ') }, raw: preserved }
    return {
      observable: true, ready: true, readinessOracle: launch.readiness.oracle,
      metrics: { export: exportT1 - exportT0, importPreview: previewT1 - previewT0, atomicImport: importT1 - importT0, canvasAfterImport: canvasT1 - importT1 },
      timingMarkers: {
        export: { clockId: 'node-performance', t0: exportT0, t1: exportT1 },
        importPreview: { clockId: 'node-performance', t0: previewT0, t1: previewT1 },
        atomicImport: { clockId: 'node-performance', t0: importT0, t1: importT1 },
        canvasAfterImport: { clockId: 'node-performance', t0: importT1, t1: canvasT1 },
      },
      launch: launch.app.spec,
      raw: { ...preserved, imported },
    }
  } catch (error) {
    await observePrimaryError(state, error, { stage: state?.observability?.state?.LAST_SUCCESSFUL_CHECKPOINT ?? 'NOT_OBSERVED', sourceComponent: 'export-import-adapter' })
    const stop = stopFromError(error)
    return { observable: false, stop: stop ?? { code: 'HARNESS_MATERIAL_ERROR', detail: error instanceof Error ? error.message : String(error) }, reason: 'NATIVE_EXPORT_IMPORT_UNOBSERVABLE', raw: { observabilityFile: state?.observability?.file ?? null } }
  } finally { await closePerformanceLaunch(launch) }
}

export const EV12_NATIVE_ADAPTERS = Object.freeze({
  'permission-evaluation': runPermissionEvaluationAttempt,
  'permission-ui': runPermissionUiAttempt,
  recovery: runRecoveryAttempt,
  'export-import': runExportImportAttempt,
})
