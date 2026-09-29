/* global document, MutationObserver, process, requestAnimationFrame, window */
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'

import { createNativeScenarioState, closePerformanceLaunch, waitForPerformanceReadiness, waitForPendingPermissionRequest, permissionRequestCard, resolvePermissionUiExportWithAllowOnce } from './ev12-performance-native.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev12/classificatory-performance-remediation', `profile-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const record = { diagnosticOnly: true, classificatory: false, evidence, createdAt: new Date().toISOString(), scenarios: {} }

async function step(target, label, action) {
  const started = performance.now()
  const value = await action()
  target[label] = performance.now() - started
  return value
}

async function open(state, prepared) {
  const app = await launchEv12ViaCdp(prepared.launchConfiguration)
  const ready = await waitForPerformanceReadiness(app, { desktop })
  const page = await app.firstWindow()
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  return { app, ready, page, pageErrors }
}

async function cleanup(state, launches) {
  const outcomes = []
  for (const launch of launches.reverse()) if (launch) outcomes.push(await closePerformanceLaunch(launch))
  const temporary = resolve(state.temporaryRoot)
  const base = resolve(tmpdir()) + sep
  if (!temporary.startsWith(base) || !dirname(temporary).startsWith(resolve(tmpdir())) || !temporary.split(sep).at(-1)?.startsWith('nodus-ev12-')) throw new Error(`Unsafe diagnostic fixture cleanup path: ${temporary}`)
  await rm(temporary, { recursive: true, force: false })
  return outcomes
}

async function permissionProfile() {
  const definition = { id: 'permission-ui', variant: 'clean' }
  const state = await createNativeScenarioState({ definition, attemptId: 'diagnostic-permission', evidenceDir: evidence, desktop, environment: process.env })
  let launch
  const t = {}
  try {
    launch = await open(state, state.primary)
    const page = launch.page
    await page.locator('.canvas-node').first().waitFor()
    if (process.argv.includes('--css-probe-rules')) await page.addStyleTag({ content: '.permission-rule-list li { content-visibility: auto; contain-intrinsic-size: auto 48px; }' })
    if (process.argv.includes('--css-probe-cards')) await page.addStyleTag({ content: '.permission-card { content-visibility: auto; contain-intrinsic-size: auto 200px; }' })
    const button = page.locator('.navigation-actions').getByRole('button', { name: 'Permission Center', exact: true })
    await page.evaluate(() => {
      window.__ev12PermissionDiagnostic = { markers: [] }
      const markers = window.__ev12PermissionDiagnostic.markers
      const trigger = document.querySelector('.navigation-actions button[aria-label="Permission Center"]')
      trigger.addEventListener('click', () => markers.push({ event: 'native-click-dispatched', at: performance.now() }), true)
      const observer = new MutationObserver(() => {
        if (document.querySelector('dialog[aria-label="Permission Center"]') && !markers.some(item => item.event === 'dialog-dom')) {
          markers.push({ event: 'dialog-dom', at: performance.now() })
          requestAnimationFrame(() => requestAnimationFrame(() => markers.push({ event: 'dialog-painted-frame', at: performance.now() })))
        }
        if (document.querySelector('dialog[aria-label="Permission Center"] .permission-card button.permission-allow') && !markers.some(item => item.event === 'first-card-dom')) {
          markers.push({ event: 'first-card-dom', at: performance.now() })
          requestAnimationFrame(() => requestAnimationFrame(() => markers.push({ event: 'card-painted-frame', at: performance.now() })))
        }
      })
      observer.observe(document.body, { childList: true, subtree: true })
    })
    const totalOpen = performance.now()
    await step(t, 'buttonClickMs', () => button.click())
    const dialog = page.getByRole('dialog', { name: 'Permission Center', exact: true })
    await step(t, 'dialogVisibleMs', () => dialog.waitFor())
    await step(t, 'policyFormVisibleMs', () => dialog.locator('.permission-policy-form').waitFor())
    await step(t, 'initialAllowControlVisibleMs', () => dialog.locator('.permission-card').first().getByRole('button', { name: 'Allow once', exact: true }).waitFor())
    t.totalOpenMs = performance.now() - totalOpen
    t.rendererMarkers = await page.evaluate(() => window.__ev12PermissionDiagnostic.markers)

    const projectId = state.fixture.fixture.projects[0].id
    const identity = { projectId, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: state.primary.exportPath, workSessionId: null, nodeId: null, runId: null, sessionId: null }
    const totalPending = performance.now()
    await step(t, 'submitExportMs', () => page.evaluate(id => { window.__ev12PerfPending = window.nodus.bundle.exportProject(id).catch(error => String(error)) }, projectId))
    let polls = 0
    let ipcTotal = 0
    const request = await step(t, 'pendingIdentityObservedMs', () => waitForPendingPermissionRequest(async () => {
      const started = performance.now()
      const snapshot = await page.evaluate(id => window.nodus.permissions.snapshot(id), projectId)
      polls += 1; ipcTotal += performance.now() - started
      return snapshot
    }, identity))
    t.pendingSnapshotPolls = polls
    t.pendingSnapshotIpcTotalMs = ipcTotal
    const matching = await step(t, 'matchingCardLookupMs', () => permissionRequestCard(dialog, request))
    await step(t, 'matchingAllowControlVisibleMs', () => matching.getByRole('button', { name: 'Allow once', exact: true }).waitFor())
    t.totalPendingMs = performance.now() - totalPending
    const continuation = await resolvePermissionUiExportWithAllowOnce({ matching, request, expectedExportPath: state.primary.exportPath,
      readPendingExport: () => page.evaluate(async () => window.__ev12PerfPending), snapshot: () => page.evaluate(id => window.nodus.permissions.snapshot(id), projectId) })
    record.scenarios.permissionUi = { timings: t, cssProbeRules: process.argv.includes('--css-probe-rules'), cssProbeCards: process.argv.includes('--css-probe-cards'), requestStatus: continuation.permission.status, pageErrors: launch.pageErrors, gpuPolicy: launch.app.spec.gpuMode, oracleReady: launch.ready.oracleReady }
  } finally {
    record.scenarios.permissionUi ??= { timings: t, error: 'diagnostic did not complete' }
    record.scenarios.permissionUi.cleanup = await cleanup(state, [launch])
  }
}

async function recoveryProfile() {
  const definition = { id: 'recovery', variant: 'paired' }
  const state = await createNativeScenarioState({ definition, attemptId: 'diagnostic-recovery', evidenceDir: evidence, desktop, environment: process.env })
  let clean
  let recovery
  const t = {}
  try {
    clean = await open(state, state.clean)
    t.cleanReadyMs = clean.ready.observedAtMonotonic
    t.cleanCleanup = await closePerformanceLaunch(clean)
    recovery = await open(state, state.recovery)
    const page = recovery.page
    await page.evaluate(() => {
      window.__ev12ActivityDiagnostic = { markers: [], initialCanvasNodes: document.querySelectorAll('.canvas-node').length, initialNoticeVisible: Boolean(document.querySelector('.recovery-notice')) }
      const markers = window.__ev12ActivityDiagnostic.markers
      markers.push({ event: 'observer-start', at: performance.now() })
      const attachNotice = () => {
        const notice = document.querySelector('.recovery-notice')
        if (notice && !markers.some(item => item.event === 'notice-dom')) {
          markers.push({ event: 'notice-dom', at: performance.now() })
          notice.querySelector('button')?.addEventListener('click', () => markers.push({ event: 'view-activity-click-dispatched', at: performance.now() }), true)
        }
      }
      attachNotice()
      const observer = new MutationObserver(() => {
        attachNotice()
        const dialog = document.querySelector('dialog[aria-label="Project environment"]')
        if (dialog && !markers.some(item => item.event === 'dialog-dom')) markers.push({ event: 'dialog-dom', at: performance.now() })
        const section = dialog?.querySelector('.environment-activity')
        if (section && !markers.some(item => item.event === 'activity-section-dom')) markers.push({ event: 'activity-section-dom', at: performance.now() })
        if (section?.textContent?.includes('Workspace recovered') && !markers.some(item => item.event === 'recovery-activity-dom')) {
          markers.push({ event: 'recovery-activity-dom', at: performance.now() })
          requestAnimationFrame(() => requestAnimationFrame(() => markers.push({ event: 'recovery-activity-painted-frame', at: performance.now() })))
        }
      })
      observer.observe(document.body, { childList: true, subtree: true, characterData: true })
    })
    const totalActivity = performance.now()
    const notice = page.getByRole('status').filter({ hasText: 'Workspace recovered' })
    await step(t, 'noticeVisibleMs', () => notice.waitFor())
    await step(t, 'viewActivityClickMs', () => notice.getByRole('button', { name: 'View Activity', exact: true }).click())
    const dialog = page.getByRole('dialog', { name: 'Project environment', exact: true })
    await step(t, 'activityDialogVisibleMs', () => dialog.waitFor())
    await step(t, 'recoveryActivityVisibleMs', () => dialog.getByText(/Workspace recovered/iu).first().waitFor())
    t.totalActivityMs = performance.now() - totalActivity
    t.rendererMarkers = await page.evaluate(() => window.__ev12ActivityDiagnostic)
    t.productMarks = await page.evaluate(() => performance.getEntriesByType('mark').filter(item => item.name.startsWith('ev12-profile-')).map(item => ({ name: item.name, at: item.startTime })))
    const projectId = state.fixture.fixture.projects[0].id
    const snapshot = await step(t, 'warmedEnvironmentSnapshotMs', () => page.evaluate(id => window.nodus.environment.snapshot(id), projectId))
    record.scenarios.recovery = { timings: t, activityCount: snapshot.activity.length, recoveryActivityCount: snapshot.activity.filter(item => item.summary.includes('Workspace recovered')).length,
      pageErrors: recovery.pageErrors, gpuPolicy: recovery.app.spec.gpuMode, oracleReady: recovery.ready.oracleReady }
  } finally {
    record.scenarios.recovery ??= { timings: t, error: 'diagnostic did not complete' }
    record.scenarios.recovery.cleanup = await cleanup(state, [recovery, clean])
  }
}

try {
  if (!process.argv.includes('--recovery-only')) await permissionProfile()
  if (!process.argv.includes('--permission-only')) await recoveryProfile()
  record.status = 'PROFILE_CAPTURED'
} catch (error) {
  record.status = 'DIAGNOSTIC_STOP'
  record.error = String(error)
  process.exitCode = 1
} finally {
  await writeFile(join(evidence, 'profile.json'), `${JSON.stringify(record, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify({ status: record.status, evidence, scenarios: record.scenarios, error: record.error })}\n`)
}
