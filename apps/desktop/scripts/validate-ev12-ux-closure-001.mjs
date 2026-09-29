/* global document, getComputedStyle, process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCoreApplication } from '@nodus/core'
import { assessPermissionContextLayout } from './ev12-ux-closure-001-oracle.mjs'
import { expectedPermissionContext, sanitizeNativeLaunchLog } from './ev12-ux-closure-001-evidence.mjs'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/ev12/final-certification/ux-closure-001-repair', `run-${stamp}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-ux-closure-001-'))
const databasePath = join(fixture, 'nodus.sqlite')
await mkdir(evidence, { recursive: true })
await writeFile(join(fixture, 'README.md'), '# EV12 UX closure 001 synthetic fixture\n')

const seeded = createCoreApplication({ databasePath })
seeded.start()
const project = await seeded.projectService.create({ name: 'EV12 UX authority fixture', workspacePath: fixture })
const node = await seeded.canvasService.createNode({ projectId: project.id, type: 'TERMINAL', position: { x: 60, y: 60 }, size: { width: 320, height: 220 } })
const now = new Date().toISOString()
const terminalSessionId = randomUUID()
const runId = randomUUID()
const workSessionId = randomUUID()
const requestId = randomUUID()
const expectedContext = expectedPermissionContext({ projectId: project.id, workSessionId, nodeId: node.id, runId })
seeded.repositories.terminals.insert({ id: terminalSessionId, projectId: project.id, nodeId: node.id, status: 'STOPPED', cwd: fixture, processId: null, logPath: null, createdAt: now, updatedAt: now })
seeded.repositories.runs.insert({ id: runId, projectId: project.id, terminalSessionId, handoffId: null, adapterId: 'shell', status: 'COMPLETED', startedAt: now, completedAt: now, exitCode: 0, logPath: join(fixture, 'controlled.log'), metadata: { fixture: 'EV12_UX_CLOSURE_001' }, executionConfig: null, createdAt: now, updatedAt: now })
seeded.repositories.permissionRequests.insert({
  id: requestId,
  projectId: project.id,
  workSessionId,
  nodeId: node.id,
  runId,
  sessionId: terminalSessionId,
  capability: 'EXTERNAL_INTEGRATION_ACTION',
  resource: 'fixture:ev12-ux-closure-001',
  action: 'Authorize controlled UX validation',
  reason: 'Confirm requesting context remains visible before authority is granted',
  intentKey: 'EV12_UX_CLOSURE_001',
  status: 'PENDING',
  decisionScope: null,
  resolvedByRuleId: null,
  createdAt: now,
  resolvedAt: null,
})
await seeded.stop()

const environment = {
  ...process.env,
  VITE_DEV_SERVER_URL: '',
  NODUS_SMOKE_TEST: '',
  NODUS_CANVAS_FIXTURE: '1',
  NODUS_EV12_FIXTURE: '1',
  NODUS_DATA_PATH: databasePath,
  NODUS_EV12_WORKSPACE_PATH: fixture,
}
delete environment.ELECTRON_RUN_AS_NODE
const launchConfiguration = createEv12LaunchConfiguration({ desktop, fixture, environment })
const observations = []
const captures = []
const pageErrors = []
let app
let page

const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const setWindow = async (width, height) => {
  await page.setViewportSize({ width, height })
  await page.evaluate(size => window.resizeTo(size.width, size.height), { width, height })
  await settle()
}
const capture = async name => {
  const path = join(evidence, `${name}.png`)
  await page.screenshot({ path })
  captures.push(path)
}
const openPermissionCenter = async () => {
  await page.locator('.navigation-actions').getByRole('button', { name: 'Permission Center', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Permission Center', exact: true })
  await dialog.waitFor()
  return dialog
}
const closePermissionCenter = dialog => dialog.getByRole('button', { name: 'Close Permission Center', exact: true }).click()
const setTheme = async (appearance, tone) => {
  await page.keyboard.press('Control+,')
  const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true })
  await dialog.waitFor()
  await dialog.getByRole('button', { name: appearance, exact: true }).click()
  if (tone) await dialog.getByRole('button', { name: tone, exact: true }).click()
  await dialog.getByRole('button', { name: 'Close appearance', exact: true }).click()
  await settle()
}
const observe = async (dialog, state) => {
  const card = dialog.locator('.permission-card').filter({ hasText: 'Authorize controlled UX validation' })
  await card.waitFor()
  const observation = await card.evaluate((element, metadata) => {
    const rectangle = node => {
      if (!node) return null
      const value = node.getBoundingClientRect()
      return { x: value.x, y: value.y, width: value.width, height: value.height, right: value.right, bottom: value.bottom }
    }
    const visible = node => {
      if (!node) return false
      const style = getComputedStyle(node)
      const value = node.getBoundingClientRect()
      return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && value.width > 0 && value.height > 0
    }
    const rowByLabel = label => [...element.querySelectorAll('dl div')].find(row => row.querySelector('dt')?.textContent?.trim() === label)
    const context = Object.fromEntries(['Project', 'Session', 'Node', 'Run'].map(label => {
      const row = rowByLabel(label)
      const value = row?.querySelector('dd')
      return [label, { visible: visible(row) && visible(value), text: value?.textContent?.trim() ?? '', box: rectangle(row) }]
    }))
    const button = label => [...element.querySelectorAll('button')].find(candidate => candidate.textContent?.trim() === label)
    const deny = button('Deny once')
    const allow = button('Allow once')
    const projectRow = rowByLabel('Project')
    const projectValue = projectRow?.querySelector('dd')
    const action = element.querySelector('header strong')
    const contextBlock = element.querySelector('dl')
    const box = rectangle(element)
    return {
      state: metadata.state,
      theme: document.documentElement.dataset.theme,
      viewport: { width: window.innerWidth, height: window.innerHeight },
      card: { visible: visible(element), box, clientWidth: element.clientWidth, scrollWidth: element.scrollWidth },
      requestingEntity: { visible: visible(projectRow) && visible(projectValue), text: projectValue?.textContent?.trim() ?? '' },
      permissionAction: { visible: visible(action), text: action?.textContent?.trim() ?? '' },
      contextBlock: { visible: visible(contextBlock), box: rectangle(contextBlock) },
      context,
      expectedContext: metadata.expectedContext,
      actions: {
        deny: { visible: visible(deny), enabled: Boolean(deny && !deny.disabled), box: rectangle(deny) },
        allow: { visible: visible(allow), enabled: Boolean(allow && !allow.disabled), box: rectangle(allow) },
      },
    }
  }, { state, expectedContext })
  const assessment = assessPermissionContextLayout(observation)
  const result = { ...observation, assessment }
  observations.push(result)
  return result
}

try {
  app = await launchEv12ViaCdp(launchConfiguration)
  page = await app.firstWindow()
  page.on('pageerror', error => pageErrors.push(error.message))
  await page.locator('.canvas-node').first().waitFor()
  await setWindow(1540, 940)
  await setTheme('Dark', 'Graphite')

  let dialog = await openPermissionCenter()
  const normal = await observe(dialog, 'graphite-normal')
  await capture('graphite-normal-pending')
  assert.deepEqual(normal.assessment, { pass: true, failures: [] })

  await setWindow(720, 900)
  const graphiteNarrow = await observe(dialog, 'graphite-narrow')
  await capture('graphite-narrow-pending')
  assert.deepEqual(graphiteNarrow.assessment, { pass: true, failures: [] })
  await closePermissionCenter(dialog)

  await setTheme('Pure Light', null)
  dialog = await openPermissionCenter()
  const lightNarrow = await observe(dialog, 'pure-light-narrow')
  await capture('pure-light-narrow-pending')
  assert.deepEqual(lightNarrow.assessment, { pass: true, failures: [] })
  await closePermissionCenter(dialog)

  await setTheme('Dark', 'True Black')
  dialog = await openPermissionCenter()
  const blackNarrow = await observe(dialog, 'true-black-narrow')
  await capture('true-black-narrow-pending')
  assert.deepEqual(blackNarrow.assessment, { pass: true, failures: [] })

  assert.deepEqual(pageErrors, [])
  const result = {
    status: 'PASS',
    finding: 'EV12-UX-CLOSURE-001',
    evidence,
    fixture: { kind: 'synthetic-local-temp', path: '<TEMP_FIXTURE>', externalSideEffects: 'LOCAL_TEMP_FIXTURE_CREATED', cleanupStatus: 'NOT_ATTEMPTED_BY_VALIDATOR' },
    request: { id: requestId, projectId: project.id, workSessionId, nodeId: node.id, runId, terminalSessionId },
    launch: { gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' },
    observations,
    captures,
    pageErrors,
  }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, observations: observations.length, captures: captures.length })}\n`)
} catch (error) {
  const rawLaunchLog = error?.launchLog ?? app?.logs?.() ?? null
  const launchLog = sanitizeNativeLaunchLog(rawLaunchLog, fixture)
  const harnessInvalid = !page && /Electron exited|GPU process|CDP endpoint|connectOverCDP/u.test(`${String(error)}\n${launchLog?.stderr ?? ''}`)
  const result = {
    status: harnessInvalid ? 'HARNESS_INVALID' : 'FAIL',
    finding: 'EV12-UX-CLOSURE-001',
    evidence,
    fixture: { kind: 'synthetic-local-temp', path: '<TEMP_FIXTURE>', externalSideEffects: 'LOCAL_TEMP_FIXTURE_CREATED', cleanupStatus: 'NOT_ATTEMPTED_BY_VALIDATOR' },
    request: { id: requestId, projectId: project.id, workSessionId, nodeId: node.id, runId, terminalSessionId },
    launch: { gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' },
    observations,
    captures,
    pageErrors,
    launchLog,
    error: String(error),
    stack: error?.stack,
  }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  throw error
} finally {
  await app?.close().catch(() => undefined)
}
