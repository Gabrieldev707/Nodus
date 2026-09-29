/* global document, Element, MutationObserver, PerformanceObserver, process, requestAnimationFrame, setInterval, clearInterval, window */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'

import { createNativeScenarioState, closePerformanceLaunch, waitForPerformanceReadiness, waitForPendingPermissionRequest, permissionRequestCard, resolvePermissionUiExportWithAllowOnce } from './ev12-performance-native.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev12/classificatory-performance-remediation/root-cause-deep-diagnostic', `observation-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const count = Number(process.argv[2] ?? 3)
if (!Number.isInteger(count) || count < 1 || count > 5) throw new Error('Diagnostic observation count must be 1..5')
const record = { diagnosticOnly: true, classificatory: false, createdAt: new Date().toISOString(), evidence, count, observations: [], productionChanged: false }
const now = () => performance.timeOrigin + performance.now()

async function launch(prepared) {
  const app = await launchEv12ViaCdp(prepared.launchConfiguration)
  const ready = await waitForPerformanceReadiness(app, { desktop })
  const page = await app.firstWindow()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  return { app, ready, page, errors }
}

async function clockCalibration(page) {
  const left = now()
  const renderer = await page.evaluate(() => performance.timeOrigin + performance.now())
  const right = now()
  return { nodeMidpointEpochMs: (left + right) / 2, rendererEpochMs: renderer, roundTripMs: right - left, rendererMinusNodeMs: renderer - (left + right) / 2 }
}

async function installProbe(page, mode) {
  return page.evaluate(mode => {
    const probe = { mode, markers: [], calls: [], longTasks: [], errors: [], initial: {
      canvasNodes: document.querySelectorAll('.canvas-node').length,
      permissionCards: document.querySelectorAll('.permission-card').length,
      noticeVisible: Boolean(document.querySelector('.recovery-notice')),
    }, domMutationCounts: { canvas: 0, shell: 0, permission: 0, activity: 0 }, maxRendererTimerDriftMs: 0, frames: { count: 0, maxIntervalMs: 0 } }
    const stamp = event => probe.markers.push({ event, epochMs: performance.timeOrigin + performance.now() })
    window.__ev12RootProbe = probe
    const wrap = (group, name) => {
      try {
        const owner = window.nodus[group]
        const original = owner[name]
        owner[name] = (...args) => {
          const started = performance.timeOrigin + performance.now()
          const item = { group, name, started, argCount: args.length }
          probe.calls.push(item)
          try {
            const output = original(...args)
            if (output && typeof output.then === 'function') return output.then(value => {
              item.ended = performance.timeOrigin + performance.now()
              if (value && typeof value === 'object') item.counts = {
                pending: value.pending?.length, recent: value.recent?.length, rules: value.rules?.length,
                activity: Array.isArray(value) ? value.length : value.activity?.length,
              }
              return value
            }, error => { item.ended = performance.timeOrigin + performance.now(); item.error = String(error); throw error })
            item.ended = performance.timeOrigin + performance.now()
            return output
          } catch (error) { item.ended = performance.timeOrigin + performance.now(); item.error = String(error); throw error }
        }
        return owner[name] !== original
      } catch (error) { probe.errors.push(`${group}.${name}: ${String(error)}`); return false }
    }
    probe.wrappers = {
      permissionSnapshot: wrap('permissions', 'snapshot'),
      environmentActivity: wrap('environment', 'activity'),
      environmentSnapshot: wrap('environment', 'snapshot'),
      bundleExport: wrap('bundle', 'exportProject'),
    }
    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        const element = mutation.target instanceof Element ? mutation.target : mutation.target.parentElement
        if (!element) continue
        if (element.closest('.canvas-node, .canvas-workspace')) probe.domMutationCounts.canvas++
        else if (element.closest('.permission-card, .permission-requests, dialog[aria-label="Permission Center"]')) probe.domMutationCounts.permission++
        else if (element.closest('.environment-activity, dialog[aria-label="Project environment"]')) probe.domMutationCounts.activity++
        else probe.domMutationCounts.shell++
      }
      const dialog = mode === 'permission' ? document.querySelector('dialog[aria-label="Permission Center"]') : document.querySelector('dialog[aria-label="Project environment"]')
      if (dialog && !probe.markers.some(item => item.event === 'dialog-dom')) stamp('dialog-dom')
      if (mode === 'permission') {
        const card = dialog?.querySelector('.permission-card button.permission-allow')
        if (card && !probe.markers.some(item => item.event === 'first-card-dom')) {
          stamp('first-card-dom'); requestAnimationFrame(() => requestAnimationFrame(() => stamp('first-card-painted-frame')))
        }
      } else {
        const section = dialog?.querySelector('.environment-activity')
        if (section && !probe.markers.some(item => item.event === 'activity-section-dom')) stamp('activity-section-dom')
        if (section?.textContent?.includes('Workspace recovered') && !probe.markers.some(item => item.event === 'recovery-row-dom')) {
          stamp('recovery-row-dom'); requestAnimationFrame(() => requestAnimationFrame(() => stamp('recovery-row-painted-frame')))
        }
      }
    })
    observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    let expected = performance.now() + 50
    const timer = setInterval(() => { const drift = performance.now() - expected; probe.maxRendererTimerDriftMs = Math.max(probe.maxRendererTimerDriftMs, drift); expected = performance.now() + 50 }, 50)
    let frameActive = true
    let previousFrame = performance.now()
    const frame = at => { if (!frameActive) return; probe.frames.count++; probe.frames.maxIntervalMs = Math.max(probe.frames.maxIntervalMs, at - previousFrame); previousFrame = at; requestAnimationFrame(frame) }
    requestAnimationFrame(frame)
    try { const perf = new PerformanceObserver(list => { for (const entry of list.getEntries()) probe.longTasks.push({ start: entry.startTime + performance.timeOrigin, duration: entry.duration }) }); perf.observe({ entryTypes: ['longtask'] }) } catch (error) { probe.errors.push(`longtask: ${String(error)}`) }
    probe.stop = () => { frameActive = false; clearInterval(timer); observer.disconnect() }
    if (mode === 'permission') {
      document.querySelector('.navigation-actions button[aria-label="Permission Center"]')?.addEventListener('click', () => stamp('permission-click-dispatched'), true)
    } else {
      const attach = () => {
        const notice = document.querySelector('.recovery-notice')
        if (notice && !probe.markers.some(item => item.event === 'notice-dom')) stamp('notice-dom')
        const button = notice?.querySelector('button')
        if (button && !button.__ev12Observed) { button.__ev12Observed = true; button.addEventListener('click', () => stamp('activity-click-dispatched'), true) }
      }
      attach()
      const noticeObserver = new MutationObserver(attach)
      noticeObserver.observe(document.body, { childList: true, subtree: true })
      const previousStop = probe.stop
      probe.stop = () => { previousStop(); noticeObserver.disconnect() }
    }
    stamp('probe-installed')
    return { wrappers: probe.wrappers, errors: probe.errors, initial: probe.initial }
  }, mode)
}

async function finishProbe(page) {
  return page.evaluate(() => {
    const probe = window.__ev12RootProbe
    probe.stop()
    return { markers: probe.markers, calls: probe.calls, longTasks: probe.longTasks, errors: probe.errors, initial: probe.initial, domMutationCounts: probe.domMutationCounts, maxRendererTimerDriftMs: probe.maxRendererTimerDriftMs, frames: probe.frames, final: {
      canvasNodes: document.querySelectorAll('.canvas-node').length,
      permissionCards: document.querySelectorAll('.permission-card').length,
      activityRows: document.querySelectorAll('.environment-activity li').length,
    } }
  })
}

async function permissionObservation(ordinal) {
  const state = await createNativeScenarioState({ definition: { id: 'permission-ui', variant: 'clean' }, attemptId: `permission-${ordinal}`, evidenceDir: evidence, desktop, environment: process.env })
  const result = { metric: 'permissionCenterOpen+pendingRequestRender', ordinal, fixtureRoot: state.temporaryRoot, diagnosticOnly: true }
  let app
  try {
    app = await launch(state.primary)
    const page = app.page
    await page.locator('.canvas-node').first().waitFor()
    result.clock = await clockCalibration(page)
    result.probeInstallation = await installProbe(page, 'permission')
    const button = page.locator('.navigation-actions').getByRole('button', { name: 'Permission Center', exact: true })
    result.openTimeline = { startEpochMs: now() }
    await button.click(); result.openTimeline.buttonClickReturnedEpochMs = now()
    const dialog = page.getByRole('dialog', { name: 'Permission Center', exact: true })
    await dialog.waitFor(); result.openTimeline.dialogWaitReturnedEpochMs = now()
    await dialog.locator('.permission-policy-form').waitFor(); result.openTimeline.policyWaitReturnedEpochMs = now()
    await dialog.locator('.permission-card').first().getByRole('button', { name: 'Allow once', exact: true }).waitFor()
    result.openTimeline.visibleReadyEpochMs = now()
    const projectId = state.fixture.fixture.projects[0].id
    const identity = { projectId, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: state.primary.exportPath, workSessionId: null, nodeId: null, runId: null, sessionId: null }
    result.pendingTimeline = { startEpochMs: now() }
    await page.evaluate(id => { window.__ev12PerfPending = window.nodus.bundle.exportProject(id).catch(error => String(error)) }, projectId)
    result.pendingTimeline.exportDispatchedEpochMs = now()
    let polls = 0
    const request = await waitForPendingPermissionRequest(async () => { polls++; return page.evaluate(id => window.nodus.permissions.snapshot(id), projectId) }, identity)
    result.pendingTimeline.identitySeenEpochMs = now(); result.pendingTimeline.polls = polls
    const matching = await permissionRequestCard(dialog, request)
    result.pendingTimeline.matchingCardResolvedEpochMs = now()
    await matching.getByRole('button', { name: 'Allow once', exact: true }).waitFor()
    result.pendingTimeline.visibleReadyEpochMs = now()
    result.pendingTimeline.requestId = request.id
    result.pendingTimeline.pendingCards = await dialog.locator('.permission-card').count()
    result.probe = await finishProbe(page)
    const continuation = await resolvePermissionUiExportWithAllowOnce({ matching, request, expectedExportPath: state.primary.exportPath,
      readPendingExport: () => page.evaluate(async () => window.__ev12PerfPending), snapshot: () => page.evaluate(id => window.nodus.permissions.snapshot(id), projectId) })
    result.permissionStatus = continuation.permission.status
    result.pageErrors = app.errors
    result.gpuPolicy = app.app.spec.gpuMode
    result.oracleReady = app.ready.oracleReady
    result.status = 'CAPTURED'
  } catch (error) { result.status = 'DIAGNOSTIC_STOP'; result.error = String(error) }
  finally { if (app) result.cleanup = await closePerformanceLaunch(app).catch(error => ({ error: String(error) })) }
  return result
}

async function recoveryObservation(ordinal) {
  const state = await createNativeScenarioState({ definition: { id: 'recovery', variant: 'paired' }, attemptId: `recovery-${ordinal}`, evidenceDir: evidence, desktop, environment: process.env })
  const result = { metric: 'activityAfterRecovery', ordinal, fixtureRoot: state.temporaryRoot, diagnosticOnly: true }
  let clean
  let recovery
  try {
    clean = await launch(state.clean)
    result.cleanReadyEpochMs = now()
    result.cleanCleanup = await closePerformanceLaunch(clean)
    clean = null
    recovery = await launch(state.recovery)
    result.recoveryReadyEpochMs = now()
    const page = recovery.page
    result.clock = await clockCalibration(page)
    result.probeInstallation = await installProbe(page, 'recovery')
    const notice = page.getByRole('status').filter({ hasText: 'Workspace recovered' })
    result.activityTimeline = { startEpochMs: result.recoveryReadyEpochMs }
    await notice.waitFor(); result.activityTimeline.noticeWaitReturnedEpochMs = now()
    await notice.getByRole('button', { name: 'View Activity', exact: true }).click(); result.activityTimeline.clickReturnedEpochMs = now()
    const dialog = page.getByRole('dialog', { name: 'Project environment', exact: true })
    await dialog.waitFor(); result.activityTimeline.dialogWaitReturnedEpochMs = now()
    await dialog.getByText(/Workspace recovered/iu).first().waitFor(); result.activityTimeline.visibleReadyEpochMs = now()
    result.probe = await finishProbe(page)
    result.pageErrors = recovery.errors
    result.gpuPolicy = recovery.app.spec.gpuMode
    result.oracleReady = recovery.ready.oracleReady
    result.status = 'CAPTURED'
  } catch (error) { result.status = 'DIAGNOSTIC_STOP'; result.error = String(error) }
  finally {
    if (recovery) result.cleanup = await closePerformanceLaunch(recovery).catch(error => ({ error: String(error) }))
    if (clean) result.cleanCleanup = await closePerformanceLaunch(clean).catch(error => ({ error: String(error) }))
  }
  return result
}

for (let ordinal = 1; ordinal <= count; ordinal++) {
  const permission = await permissionObservation(ordinal)
  record.observations.push(permission)
  await writeFile(join(evidence, 'observations.json'), `${JSON.stringify(record, null, 2)}\n`)
  if (permission.status !== 'CAPTURED') break
  const recovery = await recoveryObservation(ordinal)
  record.observations.push(recovery)
  await writeFile(join(evidence, 'observations.json'), `${JSON.stringify(record, null, 2)}\n`)
  if (recovery.status !== 'CAPTURED') break
}
record.status = record.observations.length === count * 2 && record.observations.every(item => item.status === 'CAPTURED') ? 'DIAGNOSTIC_CAPTURED' : 'DIAGNOSTIC_STOP'
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ status: record.status, evidence, observations: record.observations.map(item => ({ metric: item.metric, ordinal: item.ordinal, status: item.status, error: item.error, openMs: item.openTimeline?.visibleReadyEpochMs - item.openTimeline?.startEpochMs, pendingMs: item.pendingTimeline?.visibleReadyEpochMs - item.pendingTimeline?.startEpochMs, activityMs: item.activityTimeline?.visibleReadyEpochMs - item.activityTimeline?.startEpochMs })) })}\n`)
if (record.status !== 'DIAGNOSTIC_CAPTURED') process.exitCode = 1
