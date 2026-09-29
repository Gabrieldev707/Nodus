/* global structuredClone */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import test from 'node:test'

import { EV12_PERFORMANCE_CONTRACT } from './ev12-performance-contract.mjs'
import { createPerformanceObservability } from './ev12-performance-observability.mjs'
import * as performanceNative from './ev12-performance-native.mjs'

const {
  EV12_NATIVE_SCENARIOS,
  buildAttemptEnvironment,
  classifyNativeFailure,
  closePerformanceLaunch,
  dispatchTrustedClick,
  finalizeInteractionTiming,
  nearestRankPercentile,
  runPermissionUiAttempt,
  sanitizePerformanceLaunchSpec,
  validateNativeAdapterOutput,
  waitForPerformanceReadiness,
} = performanceNative

test('trusted click excludes automation preparation and starts before input delivery', async () => {
  const times = [10, 110, 130]
  const sent = []
  const session = {
    send: async (method, payload) => { sent.push([method, payload.type]) },
    detach: async () => undefined,
  }
  const locator = {
    waitFor: async () => undefined,
    evaluate: async () => ({ ready: true, attached: true, visible: true, enabled: true, receivesEvents: true, stable: true, x: 20, y: 30 }),
  }
  const result = await dispatchTrustedClick({
    page: { context: () => ({ newCDPSession: async () => session }) },
    locator,
    clock: () => times.shift(),
  })
  assert.equal(result.automationPreparationDurationMs, 100)
  assert.equal(result.inputDispatchAt, 110)
  assert.equal(result.inputDeliveryCompletedAt, 130)
  assert.equal(result.inputDeliveryDurationMs, 20)
  assert.deepEqual(sent, [
    ['Input.dispatchMouseEvent', 'mousePressed'],
    ['Input.dispatchMouseEvent', 'mouseReleased'],
  ])
  assert.deepEqual(finalizeInteractionTiming(result, 145), {
    automationRequestedAt: 10,
    inputDispatchAt: 110,
    inputDeliveryCompletedAt: 130,
    automationPreparationDurationMs: 100,
    productResponseDurationMs: 35,
    inputDeliveryDurationMs: 20,
    intervalsOverlap: false,
    timingMarker: { clockId: 'node-performance', t0: 110, t1: 145 },
  })
})

test('trusted click refuses to hide product-caused unavailable input state', async () => {
  let sessions = 0
  await assert.rejects(() => dispatchTrustedClick({
    page: { context: () => ({ newCDPSession: async () => { sessions += 1; return {} } }) },
    locator: {
      waitFor: async () => undefined,
      evaluate: async () => ({ ready: false, attached: true, visible: true, enabled: false, receivesEvents: true, stable: true, x: 20, y: 30 }),
    },
    clock: () => 1,
  }), /PRODUCT_INPUT_TARGET_NOT_READY.*enabled=false/u)
  assert.equal(sessions, 0)
})

test('native adapters expose all four scenarios and every frozen metric exactly once', () => {
  assert.deepEqual(EV12_NATIVE_SCENARIOS.map(value => value.id), ['permission-evaluation', 'permission-ui', 'recovery', 'export-import'])
  assert.deepEqual(EV12_NATIVE_SCENARIOS.map(value => value.metrics), EV12_PERFORMANCE_CONTRACT.scenarios)
  assert.equal(new Set(EV12_NATIVE_SCENARIOS.flatMap(value => value.metrics)).size, Object.keys(EV12_PERFORMANCE_CONTRACT.thresholdsMs).length)
})

test('attempt environment is product-default real GPU and has no wrapper flags', () => {
  const environment = buildAttemptEnvironment({ base: { ELECTRON_RUN_AS_NODE: '1', PATH: 'canonical-path' }, databasePath: 'db.sqlite', exportPath: 'out.nodus', importPath: 'in.nodus', workspacePath: 'workspace' })
  assert.equal(environment.ELECTRON_RUN_AS_NODE, undefined)
  assert.equal(environment.PATH, 'canonical-path')
  assert.equal(environment.NODUS_DATA_PATH, 'db.sqlite')
  assert.equal(environment.NODUS_EV12_FIXTURE, '1')
  assert.equal(environment.NODUS_CANVAS_FIXTURE, '')
  assert.equal(environment.NODUS_EV12_EXPORT_PATH, 'out.nodus')
  assert.equal(environment.NODUS_EV12_IMPORT_PATH, 'in.nodus')
  assert.equal(environment.NODUS_EV12_WORKSPACE_PATH, 'workspace')
  assert.equal(Object.keys(environment).some(key => /disable.*gpu|gpu.*disable/iu.test(key)), false)
})

test('pending export request is selected by resource, capability, project and null subordinate scopes, never by label', () => {
  assert.equal(typeof performanceNative.selectPendingPermissionRequest, 'function')
  const identity = {
    projectId: 'project-a',
    capability: 'OUTSIDE_WORKSPACE_ACCESS',
    resource: 'C:/controlled/canonical-export.nodus',
    workSessionId: null,
    nodeId: null,
    runId: null,
    sessionId: null,
  }
  const wrongSameLabel = { id: 'wrong-label', status: 'PENDING', action: 'Export Nodus project bundle', ...identity, resource: 'C:/real-user/project.nodus' }
  const wrongScope = { id: 'wrong-scope', status: 'PENDING', action: 'Export project backup', ...identity, nodeId: 'node-a' }
  const target = { id: 'target', status: 'PENDING', action: 'Copy may change without breaking identity', ...identity }
  const selected = performanceNative.selectPendingPermissionRequest({ pending: [wrongSameLabel, wrongScope, target] }, identity)
  assert.equal(selected.id, 'target')
  assert.equal(selected.action, 'Copy may change without breaking identity')
})

test('pending export request selection rejects duplicate structural identities', () => {
  assert.equal(typeof performanceNative.selectPendingPermissionRequest, 'function')
  const identity = {
    projectId: 'project-a', capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: 'C:/controlled/export.nodus',
    workSessionId: null, nodeId: null, runId: null, sessionId: null,
  }
  assert.throws(() => performanceNative.selectPendingPermissionRequest({ pending: [
    { id: 'one', status: 'PENDING', action: 'One label', ...identity },
    { id: 'two', status: 'PENDING', action: 'Different label', ...identity },
  ] }, identity), /multiple pending permission requests match the structural identity/iu)
})

test('pending export request wait proves materialization before UI lookup', async () => {
  assert.equal(typeof performanceNative.waitForPendingPermissionRequest, 'function')
  const identity = {
    projectId: 'project-a', capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: 'C:/controlled/export.nodus',
    workSessionId: null, nodeId: null, runId: null, sessionId: null,
  }
  let snapshots = 0
  const selected = await performanceNative.waitForPendingPermissionRequest(async () => {
    snapshots += 1
    return snapshots === 1
      ? { pending: [{ id: 'unrelated', status: 'PENDING', action: 'Same copy', ...identity, projectId: 'other-project' }] }
      : { pending: [{ id: 'target', status: 'PENDING', action: 'Observed current copy', ...identity }] }
  }, identity, { timeoutMs: 1_000, pollIntervalMs: 1 })
  assert.equal(snapshots, 2)
  assert.equal(selected.id, 'target')
  assert.equal(selected.action, 'Observed current copy')
})

test('permission card control uses structural resource identity and current accessible buttons while preserving label only as evidence', async () => {
  assert.equal(typeof performanceNative.permissionRequestCard, 'function')
  const calls = []
  const button = name => ({
    waitFor: async () => { calls.push(['waitForButton', name]) },
    click: async () => { calls.push(['click', name]) },
  })
  const card = {
    count: async () => 1,
    waitFor: async () => { calls.push(['waitForCard']) },
    getByRole: (role, options) => { calls.push(['role', role, options]); return button(options.name) },
  }
  const dialog = {
    locator: selector => {
      assert.equal(selector, '.permission-card')
      return { filter: options => { calls.push(['filter', options]); return card } }
    },
  }
  const request = { id: 'request-a', resource: 'C:/controlled/export.nodus', action: 'Any diagnostic copy' }
  const located = await performanceNative.permissionRequestCard(dialog, request)
  await located.getByRole('button', { name: 'Allow once', exact: true }).waitFor()
  await located.getByRole('button', { name: 'Deny once', exact: true }).click()
  assert.deepEqual(calls[0], ['filter', { hasText: 'C:/controlled/export.nodus' }])
  assert.equal(calls.flat(Infinity).includes('Any diagnostic copy'), false)
  assert.deepEqual(calls.filter(value => value[0] === 'role').map(value => value.slice(1)), [
    ['button', { name: 'Allow once', exact: true }],
    ['button', { name: 'Deny once', exact: true }],
  ])
})

test('permission-ui export resolution performs the real Allow once action and observes successful continuation', async () => {
  assert.equal(typeof performanceNative.resolvePermissionUiExportWithAllowOnce, 'function')
  const controls = []
  const checkpoints = []
  const request = {
    id: 'target', projectId: 'project-a', status: 'PENDING', capability: 'OUTSIDE_WORKSPACE_ACCESS',
    resource: 'C:/controlled/export.nodus', action: 'Diagnostic copy only', workSessionId: null,
    nodeId: null, runId: null, sessionId: null,
  }
  const matching = {
    getByRole: (role, options) => {
      controls.push([role, options])
      if (options.name === 'Deny once') throw new Error('Deny once must never be selected')
      return { click: async () => undefined }
    },
  }
  const outcome = await performanceNative.resolvePermissionUiExportWithAllowOnce({
    matching,
    request,
    expectedExportPath: request.resource,
    readPendingExport: async () => ({ path: request.resource, preview: { projectName: 'Controlled fixture' } }),
    snapshot: async () => ({
      pending: [],
      recent: [
        { ...request, id: 'concurrent', status: 'DENIED', resource: 'C:/other/export.nodus', resolvedAt: '2026-09-15T12:00:00.000Z' },
        { ...request, status: 'GRANTED', decisionScope: null, resolvedAt: '2026-09-15T12:00:01.000Z' },
      ],
      rules: [],
    }),
    verifyExportFile: async path => assert.equal(path, request.resource),
    checkpoint: async (id, patch) => { checkpoints.push([id, patch]) },
  })

  assert.deepEqual(controls, [['button', { name: 'Allow once', exact: true }]])
  assert.equal(outcome.permission.id, 'target')
  assert.equal(outcome.permission.status, 'GRANTED')
  assert.equal(outcome.permission.decisionScope, null)
  assert.equal(outcome.exportResult.path, request.resource)
  assert.deepEqual(checkpoints.map(([id]) => id), [
    'ALLOW_ONCE_TRIGGERED',
    'PERMISSION_RESOLVED_ALLOW_ONCE',
    'EXPORT_RESUMED',
    'EXPORT_COMPLETED',
  ])
})

test('DENY_ONCE cannot satisfy the permission-ui export continuation contract', async () => {
  assert.equal(typeof performanceNative.resolvePermissionUiExportWithAllowOnce, 'function')
  const request = {
    id: 'target', projectId: 'project-a', status: 'PENDING', capability: 'OUTSIDE_WORKSPACE_ACCESS',
    resource: 'C:/controlled/export.nodus', action: 'Diagnostic copy only', workSessionId: null,
    nodeId: null, runId: null, sessionId: null,
  }
  await assert.rejects(() => performanceNative.resolvePermissionUiExportWithAllowOnce({
    matching: { getByRole: () => ({ click: async () => undefined }) },
    request,
    expectedExportPath: request.resource,
    readPendingExport: async () => 'Permission denied for OUTSIDE_WORKSPACE_ACCESS',
    snapshot: async () => ({ pending: [], recent: [{ ...request, status: 'DENIED', decisionScope: null }], rules: [] }),
    verifyExportFile: async () => { throw new Error('denied export must not exist') },
    checkpoint: async () => undefined,
  }), /ALLOW_ONCE did not grant the structurally matched permission request/u)
})

test('permission-ui adapter wires the structurally matched request through Allow once to completed controlled export', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev12-allow-once-adapter-'))
  const exportPath = join(root, 'canonical-export.nodus')
  const projectId = 'project-a'
  const request = {
    id: 'target', projectId, status: 'PENDING', capability: 'OUTSIDE_WORKSPACE_ACCESS',
    resource: exportPath, action: 'Copy may change', workSessionId: null, nodeId: null,
    runId: null, sessionId: null, decisionScope: null,
  }
  const controlCalls = []
  let evaluation = 0
  const card = {
    waitFor: async () => undefined,
    count: async () => 1,
    getByRole: (role, options) => {
      controlCalls.push([role, options.name])
      return {
        waitFor: async () => undefined,
        click: async () => {
          if (options.name !== 'Allow once') throw new Error(`Unexpected permission action: ${options.name}`)
          controlCalls.push(['click', options.name])
        },
      }
    },
  }
  const page = {
    isClosed: () => false,
    url: () => pathToFileURL(join(root, 'dist', 'index.html')).href,
    on: () => undefined,
    keyboard: { press: async () => undefined },
    context: () => ({ newCDPSession: async () => ({ send: async () => undefined, detach: async () => undefined }) }),
    locator: selector => {
      if (selector === '.canvas-node') return { first: () => ({ waitFor: async () => undefined }) }
      if (selector === '.navigation-actions') return { getByRole: () => ({
        waitFor: async () => undefined,
        evaluate: async () => ({ ready: true, attached: true, visible: true, enabled: true, receivesEvents: true, stable: true, x: 20, y: 30 }),
      }) }
      throw new Error(`Unexpected page locator: ${selector}`)
    },
    getByRole: () => ({
      waitFor: async () => undefined,
      locator: selector => {
        if (selector === '.permission-policy-form') return { waitFor: async () => undefined }
        if (selector === '.permission-card') return { first: () => card, filter: ({ hasText }) => { assert.equal(hasText, exportPath); return card } }
        throw new Error(`Unexpected dialog locator: ${selector}`)
      },
    }),
    evaluate: async () => {
      evaluation += 1
      if (evaluation === 1) return {
        domReadyState: 'complete', runtimeName: 'Nodus', preloadReady: true, appShellReady: true,
        interactionSurfaceReady: true, navigationIpcReady: true,
        navigationSnapshotShape: { projects: true, sessions: true, preferences: true }, navigationError: null,
      }
      if (evaluation === 2) return undefined
      if (evaluation === 3) return { pending: [request], recent: [], rules: [] }
      if (evaluation === 4) {
        await writeFile(exportPath, 'controlled-export', 'utf8')
        return { path: exportPath, preview: { projectName: 'Controlled fixture' } }
      }
      if (evaluation === 5) return { pending: [], recent: [{ ...request, status: 'GRANTED', resolvedAt: '2026-09-15T12:00:00.000Z' }], rules: [] }
      return { devicePixelRatio: 1, screen: {}, userAgent: 'controlled-test', webgl: null }
    },
    screenshot: async () => undefined,
  }
  const process = { pid: 4312, exitCode: null, signalCode: null }
  const app = {
    endpoint: 'ws://127.0.0.1/devtools/browser/controlled', process,
    firstWindow: async () => page,
    logs: () => ({ stdout: '', stderr: '' }),
    close: async () => { process.exitCode = 0 },
    spec: {
      args: [], gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY',
      env: { NODUS_EV12_FIXTURE: '1', NODUS_EV12_EXPORT_PATH: exportPath },
    },
  }
  try {
    const recorder = await createPerformanceObservability({ file: join(root, 'trace.json'), scenario: 'permission-ui' })
    const output = await runPermissionUiAttempt({
      primary: { desktop: root, exportPath, launchConfiguration: {} },
      fixture: { fixture: { projects: [{ id: projectId }] } },
      rawDir: root,
      observability: recorder,
      runtime: { launchEv12ViaCdp: async () => app },
    })
    const trace = JSON.parse(await readFile(recorder.file, 'utf8'))
    assert.equal(output.observable, true, JSON.stringify(output))
    assert.equal(output.raw.permissionResolution.status, 'GRANTED')
    assert.equal(output.raw.exportResult.path, exportPath)
    assert.equal(controlCalls.some(([, name]) => name === 'Deny once'), false)
    assert.equal(controlCalls.filter(([operation, name]) => operation === 'click' && name === 'Allow once').length, 1)
    assert.equal(trace.PERMISSION_REQUEST_MATCHED, true)
    assert.equal(trace.ALLOW_ONCE_TRIGGERED, true)
    assert.equal(trace.PERMISSION_RESOLVED_ALLOW_ONCE, true)
    assert.equal(trace.EXPORT_RESUMED, true)
    assert.equal(trace.EXPORT_COMPLETED, true)
    assert.equal(trace.NATIVE_SAVE_DIALOG_INTERCEPTED, false)
    assert.equal(trace.CLEANUP_COUNT, 1)
    assert.equal(trace.CLEANUP_RESULT, 'PASS')
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('nearest-rank p95 is deterministic for the fixed 40-input batch', () => {
  assert.equal(nearestRankPercentile(Array.from({ length: 40 }, (_, index) => index + 1), 0.95), 38)
})

test('native failure classification recognizes only explicit STOP conditions', () => {
  assert.deepEqual(classifyNativeFailure({ stdout: '', stderr: 'GPU process exited with code -1073741515', exitCode: 1 }).code, 'STATUS_DLL_NOT_FOUND')
  assert.deepEqual(classifyNativeFailure({ stdout: '', stderr: '', exitCode: 9 }).code, 'ABNORMAL_EXIT')
  assert.deepEqual(classifyNativeFailure({ stdout: '{"event":"NODUS_DESKTOP_READY"}', stderr: 'GPU state invalid', exitCode: null }), null)
  assert.deepEqual(classifyNativeFailure({ stdout: '', stderr: 'NODUS_DESKTOP_READY timeout', exitCode: null }), null)
})

test('normal performance readiness uses the composite oracle without a smoke-only stdout marker', async () => {
  const page = {
    isClosed: () => false,
    url: () => 'file:///C:/desktop/dist/index.html',
    evaluate: async () => ({
      domReadyState: 'complete',
      runtimeName: 'Nodus',
      preloadReady: true,
      appShellReady: true,
      interactionSurfaceReady: true,
      navigationIpcReady: true,
      navigationSnapshotShape: { projects: true, sessions: true, preferences: true },
      navigationError: null,
    }),
  }
  const app = {
    endpoint: 'ws://127.0.0.1/devtools/browser/performance-test',
    process: { exitCode: null },
    firstWindow: async () => page,
    logs: () => ({ stdout: '', stderr: '' }),
  }
  const readiness = await waitForPerformanceReadiness(app, {
    expectedRendererUrl: 'file:///C:/desktop/dist/index.html',
    timeoutMs: 10,
    pollIntervalMs: 1,
  })
  assert.equal(readiness.oracle, 'EV12_COMPOSITE_EXISTING_ORACLE_V1')
  assert.equal(readiness.oracleReady, true)
  assert.equal(readiness.logs.stdout, '')
  assert.ok(Number.isFinite(readiness.observedAtMonotonic))
})

test('performance launch cleanup is idempotent and records exactly one close', async () => {
  let closes = 0
  const launch = {
    app: {
      close: async () => { closes += 1; launch.app.process.exitCode = 0 },
      process: { exitCode: null },
    },
  }
  await closePerformanceLaunch(launch)
  await closePerformanceLaunch(launch)
  assert.equal(closes, 1)
  assert.deepEqual(launch.cleanup, {
    called: true, started: true, completed: true, failed: false, count: 1,
    result: 'PASS', exitObserved: true, exitCode: 0, signalCode: null,
  })
})

test('unobserved Electron exit remains separate from successful cleanup accounting', async () => {
  const launch = { app: { close: async () => undefined, process: { exitCode: null, signalCode: null } } }
  const cleanup = await closePerformanceLaunch(launch, { exitObservationTimeoutMs: 0 })
  assert.deepEqual(cleanup, {
    called: true, started: true, completed: true, failed: false, count: 1,
    result: 'PASS', exitObserved: false, exitCode: null, signalCode: null,
  })
})

test('cleanup exception is a cleanup failure independent of exit observation', async () => {
  const launch = { app: { close: async () => { throw new Error('controlled close failure') }, process: { exitCode: null, signalCode: null } } }
  const cleanup = await closePerformanceLaunch(launch, { exitObservationTimeoutMs: 0 })
  assert.equal(cleanup.started, true)
  assert.equal(cleanup.completed, false)
  assert.equal(cleanup.failed, true)
  assert.equal(cleanup.result, 'FAIL')
  assert.equal(cleanup.exitObserved, false)
  assert.match(cleanup.error, /controlled close failure/u)
})

test('durable launch evidence redacts secret-bearing environment values', () => {
  const sanitized = sanitizePerformanceLaunchSpec({
    executablePath: 'electron.exe', args: ['desktop'], gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY',
    env: { PATH: 'canonical', NODUS_DATA_PATH: 'fixture.sqlite', API_TOKEN: 'do-not-persist', PRIVATE_KEY: 'do-not-persist' },
  })
  assert.deepEqual(sanitized.env.values, {
    API_TOKEN: '[REDACTED]',
    NODUS_DATA_PATH: 'fixture.sqlite',
    PRIVATE_KEY: '[REDACTED]',
  })
  assert.ok(sanitized.env.keys.includes('PATH'))
  assert.equal(JSON.stringify(sanitized).includes('do-not-persist'), false)
})

test('adapter output requires every metric, same-clock markers, composite readiness and normal launch evidence', () => {
  const definition = EV12_NATIVE_SCENARIOS[1]
  const output = {
    observable: true, ready: true, readinessOracle: 'EV12_COMPOSITE_EXISTING_ORACLE_V1',
    metrics: { permissionCenterOpen: 10, pendingRequestRender: 20 },
    timingMarkers: {
      permissionCenterOpen: { clockId: 'node-performance', t0: 1, t1: 11 },
      pendingRequestRender: { clockId: 'node-performance', t0: 20, t1: 40 },
    },
    measurementDecomposition: { permissionCenterOpen: { automationPreparationDurationMs: 3, productResponseDurationMs: 10, inputDeliveryDurationMs: 2 } },
    launch: { args: [], gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' },
  }
  assert.deepEqual(validateNativeAdapterOutput(definition, output), { valid: true, errors: [] })
  const missingDecomposition = structuredClone(output); delete missingDecomposition.measurementDecomposition.permissionCenterOpen
  assert.ok(validateNativeAdapterOutput(definition, missingDecomposition).errors.includes('permissionCenterOpen:MEASUREMENT_DECOMPOSITION_MISSING'))
  const broken = structuredClone(output); broken.readinessOracle = 'OLD_STDOUT_MARKER'; broken.timingMarkers.permissionCenterOpen.t1ClockId = 'other'
  assert.deepEqual(validateNativeAdapterOutput(definition, broken).valid, false)
})

test('permission UI adapter preserves and stops on a material launch exception', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev12-adapter-error-'))
  try {
    const recorder = await createPerformanceObservability({ file: join(root, 'trace.json'), scenario: 'permission-ui' })
    const original = new Error('synthetic pre-create failure')
    original.stack = 'Error: synthetic pre-create failure\n    at controlled-test:1:1'
    const output = await runPermissionUiAttempt({
      primary: {}, observability: recorder,
      runtime: { launchEv12ViaCdp: async () => { throw original } },
    })
    const trace = JSON.parse(await readFile(recorder.file, 'utf8'))
    assert.equal(output.stop.code, 'HARNESS_MATERIAL_ERROR')
    assert.equal(output.raw.observabilityFile, recorder.file)
    assert.equal(trace.PRIMARY_ERROR.ERROR_MESSAGE, 'synthetic pre-create failure')
    assert.match(trace.PRIMARY_ERROR.ERROR_STACK, /controlled-test:1:1/u)
    assert.equal(trace.CLEANUP_RESULT, 'NOT_STARTED')
  } finally { await rm(root, { recursive: true, force: true }) }
})
