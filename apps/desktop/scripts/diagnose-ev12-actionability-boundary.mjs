/* global document, getComputedStyle, MutationObserver, performance, process, requestAnimationFrame, setTimeout, window */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance as nodePerformance } from 'node:perf_hooks'

import { createNativeScenarioState, closePerformanceLaunch, waitForPerformanceReadiness, waitForPendingPermissionRequest, permissionRequestCard, resolvePermissionUiExportWithAllowOnce } from './ev12-performance-native.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev12/classificatory-performance-remediation/actionability-boundary', `diagnostic-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const modes = ['existing', 'existing', 'existing', 'no-input', 'cdp-input']
const output = { evidence, diagnosticOnly: true, classificatory: false, modes, createdAt: new Date().toISOString(), observations: [], productionChanged: false, frozenHarnessChanged: false }
const nodeNow = () => nodePerformance.timeOrigin + nodePerformance.now()

async function launch(prepared) {
  const app = await launchEv12ViaCdp(prepared.launchConfiguration)
  const readiness = await waitForPerformanceReadiness(app, { desktop })
  const page = await app.firstWindow()
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  return { app, readiness, page, pageErrors }
}

async function calibrate(page) {
  const before = nodeNow()
  const renderer = await page.evaluate(() => performance.timeOrigin + performance.now())
  const after = nodeNow()
  return { rendererMinusNodeMs: renderer - (before + after) / 2, roundTripMs: after - before }
}

async function installProbe(page, metric) {
  return page.evaluate(metric => {
    const selector = metric === 'permission' ? '.navigation-actions button[aria-label="Permission Center"]' : '.recovery-notice button:first-of-type'
    const target = document.querySelector(selector)
    if (!target) return { installed: false, reason: `Target absent: ${selector}` }
    const origin = performance.timeOrigin
    const clock = () => origin + performance.now()
    const data = { metric, selector, installed: true, frames: [], events: [], marks: [], handlerWrapped: false, domEventsAttached: false, complete: false }
    window.__ev12BoundaryProbe = data
    const mark = kind => data.marks.push({ kind, at: clock() })
    const getState = () => {
      const rect = target.getBoundingClientRect()
      const parent = target.parentElement
      const ancestorRect = parent?.getBoundingClientRect()
      const style = getComputedStyle(target)
      const ancestorStyle = parent ? getComputedStyle(parent) : null
      const center = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }
      const hit = document.elementFromPoint(center.x, center.y)
      const animations = target.getAnimations({ subtree: false }).filter(item => item.playState === 'running').length
      return { at: clock(), rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
        ancestorRect: ancestorRect ? { x: ancestorRect.x, y: ancestorRect.y, width: ancestorRect.width, height: ancestorRect.height } : null,
        connected: target.isConnected, disabled: target.disabled, visible: rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none',
        transform: style.transform, ancestorTransform: ancestorStyle?.transform ?? null, opacity: style.opacity, pointerEvents: style.pointerEvents,
        transitionDuration: style.transitionDuration, animationName: style.animationName, runningAnimations: animations,
        hitIsTargetOrChild: hit === target || target.contains(hit), hitTag: hit?.tagName ?? null, center }
    }
    const events = ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']
    for (const type of events) {
      target.addEventListener(type, event => data.events.push({ type, phase: 'target-capture', at: clock(), trusted: event.isTrusted }), true)
      document.addEventListener(type, event => { if (target.contains(event.target)) data.events.push({ type, phase: 'document-bubble', at: clock(), trusted: event.isTrusted }) }, false)
    }
    data.domEventsAttached = true
    const propsKey = Object.keys(target).find(key => key.startsWith('__reactProps$'))
    const props = propsKey ? target[propsKey] : null
    if (props && typeof props.onClick === 'function') {
      const original = props.onClick
      props.onClick = function (...args) { mark('product-react-onClick-entry'); return original.apply(this, args) }
      data.handlerWrapped = true
    }
    const observer = new MutationObserver(() => {
      if (metric === 'permission') {
        if (document.querySelector('dialog[aria-label="Permission Center"]') && !data.marks.some(item => item.kind === 'dialog-dom')) mark('dialog-dom')
        if (document.querySelector('dialog[aria-label="Permission Center"] .permission-card button.permission-allow') && !data.marks.some(item => item.kind === 'first-allow-dom')) mark('first-allow-dom')
      } else if (document.querySelector('dialog[aria-label="Project environment"] .environment-activity')?.textContent?.includes('Workspace recovered') && !data.marks.some(item => item.kind === 'recovery-activity-dom')) mark('recovery-activity-dom')
    })
    observer.observe(document.body, { subtree: true, childList: true, characterData: true })
    let running = true
    const frame = () => { if (!running) return; data.frames.push(getState()); requestAnimationFrame(frame) }
    requestAnimationFrame(frame)
    data.initial = getState()
    data.stop = () => { running = false; observer.disconnect(); data.final = getState(); data.complete = true }
    mark('probe-installed')
    return { installed: true, handlerWrapped: data.handlerWrapped, initial: data.initial }
  }, metric)
}

async function collectProbe(page) {
  return page.evaluate(() => {
    const data = window.__ev12BoundaryProbe
    data.stop()
    return { metric: data.metric, selector: data.selector, initial: data.initial, final: data.final, frames: data.frames, events: data.events, marks: data.marks,
      handlerWrapped: data.handlerWrapped, domEventsAttached: data.domEventsAttached, complete: data.complete }
  })
}

async function cdpClick(page, probeInitial) {
  const state = await page.evaluate(selector => { const target = document.querySelector(selector); if (!target) return null; const rect = target.getBoundingClientRect(); return {
    x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, visible: rect.width > 0 && rect.height > 0 && getComputedStyle(target).visibility !== 'hidden', enabled: !target.disabled } }, probeInitial.selector)
  if (!state?.visible || !state.enabled) throw new Error('CDP diagnostic control target is not visible and enabled')
  const session = await page.context().newCDPSession(page)
  const t0 = nodeNow()
  await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: state.x, y: state.y })
  await session.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: state.x, y: state.y, button: 'left', clickCount: 1 })
  await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: state.x, y: state.y, button: 'left', clickCount: 1 })
  const t1 = nodeNow()
  await session.detach()
  return { control: 'NON_CLASSIFICATORY_DIAGNOSTIC_CONTROL', dispatchRequestedEpochMs: t0, dispatchReturnedEpochMs: t1, point: { x: state.x, y: state.y } }
}

async function permissionObservation(index, mode) {
  const state = await createNativeScenarioState({ definition: { id: 'permission-ui', variant: 'clean' }, attemptId: `permission-${index}-${mode}`, evidenceDir: evidence, desktop, environment: process.env })
  const result = { metric: 'permissionCenterOpen', index, mode, diagnosticOnly: true, fixtureRoot: state.temporaryRoot }
  let launched
  try {
    launched = await launch(state.primary)
    const page = launched.page
    await page.locator('.canvas-node').first().waitFor()
    result.calibration = await calibrate(page)
    result.install = await installProbe(page, 'permission')
    if (!result.install.installed) throw new Error(result.install.reason)
    result.timeline = { clockStartEpochMs: nodeNow() }
    if (mode === 'existing') {
      await page.locator('.navigation-actions').getByRole('button', { name: 'Permission Center', exact: true }).click()
      result.timeline.actionReturnedEpochMs = nodeNow()
    } else if (mode === 'cdp-input') {
      result.lowLevelInput = await cdpClick(page, { selector: '.navigation-actions button[aria-label="Permission Center"]' })
      result.timeline.actionReturnedEpochMs = nodeNow()
    } else {
      await new Promise(done => setTimeout(done, 900))
      result.timeline.noInputEndEpochMs = nodeNow()
    }
    if (mode !== 'no-input') {
      const dialog = page.getByRole('dialog', { name: 'Permission Center', exact: true })
      await dialog.waitFor()
      await dialog.locator('.permission-policy-form').waitFor()
      await dialog.locator('.permission-card').first().getByRole('button', { name: 'Allow once', exact: true }).waitFor()
      result.timeline.visibleReadyEpochMs = nodeNow()
      const projectId = state.fixture.fixture.projects[0].id
      const identity = { projectId, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: state.primary.exportPath, workSessionId: null, nodeId: null, runId: null, sessionId: null }
      result.pending = { startEpochMs: nodeNow() }
      await page.evaluate(id => { window.__ev12PerfPending = window.nodus.bundle.exportProject(id).catch(error => String(error)) }, projectId)
      result.pending.exportDispatchReturnedEpochMs = nodeNow()
      let polls = 0
      const request = await waitForPendingPermissionRequest(async () => { polls++; return page.evaluate(id => window.nodus.permissions.snapshot(id), projectId) }, identity)
      result.pending.identityObservedEpochMs = nodeNow()
      const matching = await permissionRequestCard(dialog, request)
      await matching.getByRole('button', { name: 'Allow once', exact: true }).waitFor()
      result.pending.visibleReadyEpochMs = nodeNow()
      result.pending.polls = polls
      result.pending.requestId = request.id
      result.probe = await collectProbe(page)
      const continuation = await resolvePermissionUiExportWithAllowOnce({ matching, request, expectedExportPath: state.primary.exportPath,
        readPendingExport: () => page.evaluate(async () => window.__ev12PerfPending), snapshot: () => page.evaluate(id => window.nodus.permissions.snapshot(id), projectId) })
      result.permissionStatus = continuation.permission.status
    } else result.probe = await collectProbe(page)
    result.oracleReady = launched.readiness.oracleReady
    result.gpuPolicy = launched.app.spec.gpuMode
    result.pageErrors = launched.pageErrors
    result.status = 'CAPTURED'
  } catch (error) { result.status = 'DIAGNOSTIC_STOP'; result.error = String(error) }
  finally { if (launched) result.cleanup = await closePerformanceLaunch(launched).catch(error => ({ error: String(error) })) }
  return result
}

async function activityObservation(index, mode) {
  const state = await createNativeScenarioState({ definition: { id: 'recovery', variant: 'paired' }, attemptId: `activity-${index}-${mode}`, evidenceDir: evidence, desktop, environment: process.env })
  const result = { metric: 'activityAfterRecovery', index, mode, diagnosticOnly: true, fixtureRoot: state.temporaryRoot }
  let clean
  let recovery
  try {
    clean = await launch(state.clean)
    result.cleanCleanup = await closePerformanceLaunch(clean)
    clean = null
    recovery = await launch(state.recovery)
    result.timeline = { clockStartEpochMs: nodePerformance.timeOrigin + recovery.readiness.observedAtMonotonic }
    const page = recovery.page
    result.calibration = await calibrate(page)
    result.install = await installProbe(page, 'activity')
    if (!result.install.installed) throw new Error(result.install.reason)
    if (mode === 'existing') {
      const notice = page.getByRole('status').filter({ hasText: 'Workspace recovered' })
      await notice.waitFor()
      result.timeline.noticeWaitReturnedEpochMs = nodeNow()
      await notice.getByRole('button', { name: 'View Activity', exact: true }).click()
      result.timeline.actionReturnedEpochMs = nodeNow()
    } else if (mode === 'cdp-input') {
      result.lowLevelInput = await cdpClick(page, { selector: '.recovery-notice button:first-of-type' })
      result.timeline.actionReturnedEpochMs = nodeNow()
    } else {
      await new Promise(done => setTimeout(done, 1100))
      result.timeline.noInputEndEpochMs = nodeNow()
    }
    if (mode !== 'no-input') {
      const dialog = page.getByRole('dialog', { name: 'Project environment', exact: true })
      await dialog.waitFor()
      await dialog.getByText(/Workspace recovered/iu).first().waitFor()
      result.timeline.visibleReadyEpochMs = nodeNow()
    }
    result.probe = await collectProbe(page)
    result.oracleReady = recovery.readiness.oracleReady
    result.gpuPolicy = recovery.app.spec.gpuMode
    result.pageErrors = recovery.pageErrors
    result.status = 'CAPTURED'
  } catch (error) { result.status = 'DIAGNOSTIC_STOP'; result.error = String(error) }
  finally {
    if (recovery) result.cleanup = await closePerformanceLaunch(recovery).catch(error => ({ error: String(error) }))
    if (clean) result.cleanCleanup = await closePerformanceLaunch(clean).catch(error => ({ error: String(error) }))
  }
  return result
}

for (let index = 0; index < modes.length; index++) {
  const mode = modes[index]
  const permission = await permissionObservation(index + 1, mode)
  output.observations.push(permission)
  await writeFile(join(evidence, 'observations.json'), `${JSON.stringify(output, null, 2)}\n`)
  if (permission.status !== 'CAPTURED') break
  const activity = await activityObservation(index + 1, mode)
  output.observations.push(activity)
  await writeFile(join(evidence, 'observations.json'), `${JSON.stringify(output, null, 2)}\n`)
  if (activity.status !== 'CAPTURED') break
}
output.status = output.observations.length === modes.length * 2 && output.observations.every(item => item.status === 'CAPTURED') ? 'DIAGNOSTIC_CAPTURED' : 'DIAGNOSTIC_STOP'
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(output, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ status: output.status, evidence, observations: output.observations.map(item => ({ metric: item.metric, index: item.index, mode: item.mode, status: item.status, error: item.error,
  durationMs: item.timeline?.visibleReadyEpochMs ? item.timeline.visibleReadyEpochMs - item.timeline.clockStartEpochMs : null,
  handlerWrapped: item.probe?.handlerWrapped, events: item.probe?.events.length })) })}\n`)
if (output.status !== 'DIAGNOSTIC_CAPTURED') process.exitCode = 1
