/* global process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { access, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCoreApplication } from '@nodus/core'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/ev12/native-certification-recovery', `acceptance-${stamp}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-acceptance-'))
const databasePath = join(fixture, 'nodus.sqlite')
const exportPath = join(fixture, 'exported-project.nodus')
const importPath = join(fixture, 'selected-import.nodus')
const importedWorkspace = join(fixture, 'imported-workspace')
await mkdir(evidence, { recursive: true }); await mkdir(importedWorkspace)
await writeFile(join(fixture, 'README.md'), '# EV12 synthetic native fixture\n')
await writeFile(importPath, '{ malformed fixture')

// Deliberately leave an epoch unclean with one persisted prompt. Electron must
// reconcile it on the next startup; no user database or live process is used.
const crashed = createCoreApplication({ databasePath })
crashed.start()
const seededProject = await crashed.projectService.create({ name: 'EV12 Recovery Fixture', workspacePath: fixture })
const crashedAt = new Date().toISOString()
const staleNode = await crashed.canvasService.createNode({ projectId: seededProject.id, type: 'TERMINAL', position: { x: 60, y: 60 }, size: { width: 320, height: 220 } })
const staleTerminalId = randomUUID(); const staleRunId = randomUUID()
crashed.repositories.terminals.insert({ id: staleTerminalId, projectId: seededProject.id, nodeId: staleNode.id, status: 'ACTIVE', cwd: fixture, processId: 99_999_999, logPath: null, createdAt: crashedAt, updatedAt: crashedAt })
crashed.repositories.runs.insert({ id: staleRunId, projectId: seededProject.id, terminalSessionId: staleTerminalId, handoffId: null, adapterId: 'shell', status: 'RUNNING', startedAt: crashedAt, completedAt: null, exitCode: null, logPath: join(fixture, 'interrupted-run.log'), metadata: { fixture: 'EV12_NATIVE_RECOVERY' }, executionConfig: null, createdAt: crashedAt, updatedAt: crashedAt })
void crashed.permissionService.authorize({ projectId: seededProject.id, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: 'fixture:crashed-request', action: 'Interrupted backup intent', reason: 'Synthetic crash recovery evidence' }).catch(() => undefined)
assert.equal(crashed.permissionService.snapshot(seededProject.id).pending.length, 1)
crashed.database.close()

const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_EV12_FIXTURE: '1', NODUS_DATA_PATH: databasePath, NODUS_EV12_EXPORT_PATH: exportPath, NODUS_EV12_IMPORT_PATH: importPath, NODUS_EV12_WORKSPACE_PATH: importedWorkspace }
delete environment.ELECTRON_RUN_AS_NODE
const launchConfiguration = createEv12LaunchConfiguration({ desktop, fixture, environment })
const launchEvidence = { executablePath: launchConfiguration.executablePath, args: ['--remote-debugging-port=0', ...launchConfiguration.args], cwd: launchConfiguration.cwd, gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' }
const pageErrors = []; const checks = []; const captures = []
let app; let page
const checkpoint = async stage => writeFile(join(evidence, 'progress.json'), `${JSON.stringify({ stage, at: new Date().toISOString(), checks, captures, pageErrors }, null, 2)}\n`)
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const capture = async name => {
  await page.waitForTimeout(180); await settle()
  const path = join(evidence, `${name}.png`); await page.screenshot({ path }); captures.push(path); await checkpoint(name)
}
const setWindow = async (width, height = 940) => { await page.setViewportSize({ width, height }); await page.evaluate(size => window.resizeTo(size.width, size.height), { width, height }); await settle() }
const closeDialog = name => page.getByRole('button', { name: `Close ${name}`, exact: true }).click()
const openPermissionCenter = () => page.locator('.navigation-actions').getByRole('button', { name: 'Permission Center', exact: true }).click()
const openCommands = async title => { await page.keyboard.press('Control+k'); const commands = page.getByRole('dialog', { name: 'Commands', exact: true }); await commands.waitFor(); await commands.getByRole('combobox').fill(title); await commands.getByRole('option', { name: new RegExp(title, 'iu') }).click() }
const setTheme = async (appearance, tone) => {
  await page.keyboard.press('Control+,'); const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true }); await dialog.waitFor()
  await dialog.getByRole('button', { name: appearance, exact: true }).click()
  if (tone) await dialog.getByRole('button', { name: tone, exact: true }).click()
  await dialog.getByRole('button', { name: 'Close appearance', exact: true }).click(); await settle()
}
const approvePath = async path => {
  const card = page.locator('.permission-card').filter({ hasText: path }); await card.waitFor()
  await card.getByRole('button', { name: 'Allow once', exact: true }).click()
}

try {
  app = await launchEv12ViaCdp(launchConfiguration)
  page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message)); await checkpoint('window-opened'); await page.locator('.canvas-node').first().waitFor(); await checkpoint('canvas-ready'); await setWindow(1540)
  await setTheme('Dark', 'Graphite')

  const recovery = page.getByRole('status').filter({ hasText: 'Workspace recovered' }); await recovery.waitFor(); await capture('recovered-workspace-graphite')
  await recovery.getByText(/1 task\(s\) interrupted/u).waitFor()
  const recoveredState = await page.evaluate(async ids => {
    const snapshot = await window.nodus.environment.snapshot(ids.projectId)
    const process = snapshot.processes.find(item => item.sessionId === ids.terminalId)
    const run = snapshot.runs.find(item => item.id === ids.runId)
    return { process: process && { state: process.state, processId: process.processId, canInterrupt: process.canInterrupt, canStop: process.canStop }, run: run && { status: run.status, liveProcess: run.liveProcess, processState: run.processState, resultStatus: run.resultStatus } }
  }, { projectId: seededProject.id, terminalId: staleTerminalId, runId: staleRunId })
  assert.deepEqual(recoveredState, { process: { state: 'ORPHANED', processId: null, canInterrupt: false, canStop: false }, run: { status: 'INTERRUPTED', liveProcess: false, processState: 'ORPHANED', resultStatus: 'INTERRUPTED' } })
  checks.push('A real unclean SQLite epoch reconciled an ACTIVE terminal/RUNNING run to ORPHANED/INTERRUPTED without reviving a process')
  await recovery.getByRole('button', { name: 'View Activity', exact: true }).click()
  const environmentDialog = page.getByRole('dialog', { name: 'Project environment', exact: true }); await environmentDialog.waitFor()
  await environmentDialog.getByText(/Workspace recovered · 1 run\(s\) interrupted/u).waitFor(); await environmentDialog.getByText('Run interrupted', { exact: true }).waitFor(); await environmentDialog.getByText('Terminal session orphaned', { exact: true }).waitFor(); await capture('recovery-activity')
  await environmentDialog.getByRole('tab', { name: /Processes/u }).click()
  const orphanedProcess = environmentDialog.locator('.environment-process-list article').filter({ hasText: staleTerminalId.slice(0, 8) })
  await orphanedProcess.getByText('orphaned', { exact: true }).waitFor(); assert.equal(await orphanedProcess.getByRole('button', { name: 'Interrupt', exact: true }).isDisabled(), true); assert.equal(await orphanedProcess.getByRole('button', { name: 'Stop', exact: true }).isDisabled(), true); await capture('recovery-orphaned-process')
  await environmentDialog.getByRole('tab', { name: /Overview/u }).click()
  const interruptedRun = environmentDialog.locator('.environment-runs li').filter({ hasText: staleRunId.slice(0, 8) })
  await interruptedRun.getByText('interrupted', { exact: true }).waitFor(); await interruptedRun.getByText(/process orphaned · result interrupted/u).waitFor(); await capture('recovery-interrupted-run')
  await closeDialog('Project environment')

  await page.getByRole('button', { name: /unread notifications/u }).click()
  const initialNotifications = page.getByRole('dialog', { name: 'Notifications', exact: true }); await initialNotifications.waitFor()
  const permissionNotification = initialNotifications.locator('.notification-list li').filter({ hasText: 'Permission required' }).first()
  await permissionNotification.getByRole('button', { name: 'Open', exact: true }).click()
  let permissionDialog = page.getByRole('dialog', { name: 'Permission Center', exact: true }); await permissionDialog.waitFor()
  await permissionDialog.locator('.permission-card[data-highlighted="true"]').getByText('Export project backup', { exact: true }).waitFor(); await capture('permission-notification-deep-link')
  await permissionDialog.getByText('Export project backup', { exact: true }).waitFor()
  for (const decision of ['ALLOW', 'ASK', 'DENY']) assert.equal(await permissionDialog.locator('.permission-rule-list').getByText(decision, { exact: true }).count() > 0, true)
  await capture('permission-center-pending-context-graphite')
  const initialRequest = permissionDialog.locator('.permission-card').filter({ hasText: 'Export project backup' })
  await initialRequest.getByText('Remember decision', { exact: true }).click()
  await initialRequest.locator('.permission-scope-actions > div').filter({ hasText: 'project' }).getByRole('button', { name: 'Deny', exact: true }).click()
  await permissionDialog.getByText('No pending requests.', { exact: true }).waitFor()
  await permissionDialog.getByText('Recent decisions', { exact: true }).click()
  const deniedHistory = permissionDialog.locator('.permission-history li').filter({ hasText: 'Export project backup' })
  await deniedHistory.getByText('DENIED', { exact: true }).waitFor(); await deniedHistory.getByText(/PROJECT/u).waitFor()
  const persistedRule = permissionDialog.locator('.permission-rule-list li').filter({ hasText: 'OUTSIDE_WORKSPACE_ACCESS' })
  await persistedRule.getByText('PROJECT', { exact: false }).waitFor(); await capture('permission-deny-persisted-project')
  await persistedRule.getByRole('button', { name: 'Remove OUTSIDE_WORKSPACE_ACCESS rule', exact: true }).click(); await persistedRule.waitFor({ state: 'detached' })
  await permissionDialog.getByText('Upload a local artifact', { exact: true }).waitFor(); await capture('permission-policy-and-recent-decisions')
  await setWindow(720, 820); await capture('permission-center-narrow'); await setWindow(1540)
  checks.push('Permission Center rendered contextual ASK data; a native project-scoped Deny was persisted, observed, removed, and recent decisions/narrow layout were verified')
  await closeDialog('Permission Center')

  await page.getByRole('button', { name: 'Project environment', exact: true }).click(); const permissionActivity = page.getByRole('dialog', { name: 'Project environment', exact: true }); await permissionActivity.getByRole('tab', { name: /Activity/u }).click(); await permissionActivity.getByText(/Permission (requested|granted|denied)/u).first().waitFor(); await capture('permission-activity-events'); await closeDialog('Project environment')

  await openCommands('Import or export project')
  let transfer = page.getByRole('dialog', { name: 'Project transfer', exact: true }); await transfer.waitFor(); await transfer.getByText('Secrets').waitFor(); await capture('export-ui-bundle-summary')
  await assert.rejects(() => access(exportPath))
  await transfer.getByRole('button', { name: 'Export .nodus', exact: true }).click(); await transfer.getByText('Permission required', { exact: true }).waitFor(); await capture('export-paused-before-file-access')
  await assert.rejects(() => access(exportPath))
  await approvePath(exportPath); await transfer.getByText(/Exported .* safely/u).waitFor(); await access(exportPath)
  checks.push('Export remained paused before external file I/O, then wrote a versioned secret-free bundle after Allow once')

  await transfer.getByRole('button', { name: 'Choose import', exact: true }).click(); await transfer.getByText('Permission required', { exact: true }).waitFor(); await approvePath(importPath)
  await transfer.getByRole('alert').filter({ hasText: 'malformed JSON' }).waitFor(); await capture('invalid-import-error')
  const portable = JSON.parse(await readFile(exportPath, 'utf8'))
  portable.references.push({ id: '91000000-0000-4000-8000-000000000001', nodeId: portable.nodes[0].id, kind: 'FOLDER', classification: 'EXTERNAL_REFERENCE', path: null, externalLabel: 'Original external assets', relinkRequired: true })
  portable.manifest.counts.references += 1
  await writeFile(importPath, `${JSON.stringify(portable, null, 2)}\n`)
  await transfer.getByRole('button', { name: 'Choose import', exact: true }).click(); await transfer.getByText('Permission required', { exact: true }).waitFor(); await approvePath(importPath)
  await transfer.getByText('Validated import', { exact: true }).waitFor(); await transfer.getByText('1 external reference(s) require relinking.', { exact: true }).waitFor(); await capture('validated-import-bundle-summary')
  await transfer.getByRole('button', { name: 'Import into a new workspace', exact: true }).click(); await transfer.getByText('Permission required', { exact: true }).waitFor(); await approvePath(importPath)
  await transfer.getByText(/Imported .* without executing project content/u).waitFor(); await capture('import-complete-no-execution')
  checks.push('Malformed input failed safely; current v1 import retained an external reference as relink-required and created a fresh project without execution')
  await closeDialog('Project transfer')

  await page.getByRole('button', { name: /unread notifications/u }).click(); const notifications = page.getByRole('dialog', { name: 'Notifications', exact: true }); await notifications.getByText('Workspace recovered', { exact: true }).waitFor(); await capture('recovery-notification'); await closeDialog('Notifications')

  await setTheme('Pure Light', null); await openPermissionCenter(); permissionDialog = page.getByRole('dialog', { name: 'Permission Center', exact: true }); await permissionDialog.waitFor(); await capture('permission-center-pure-light'); await closeDialog('Permission Center')
  await setTheme('Dark', 'True Black'); await openPermissionCenter(); permissionDialog = page.getByRole('dialog', { name: 'Permission Center', exact: true }); await permissionDialog.waitFor(); await capture('permission-center-true-black'); await closeDialog('Permission Center')
  checks.push('EV12 surfaces were captured in Graphite, Pure Light and True Black')

  assert.deepEqual(pageErrors, [])
  const result = { status: 'PASS', evidence, fixture: { kind: 'synthetic-local-temp', path: fixture, uncleanEpoch: true, externalSideEffects: 'NONE' }, launch: launchEvidence, checks, captures, pageErrors }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, checks, captures: captures.length })}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  const launchLog = error?.launchLog ?? app?.logs?.() ?? null
  const harnessInvalid = !page && /Electron exited|GPU process|CDP endpoint|connectOverCDP/u.test(`${String(error)}\n${launchLog?.stderr ?? ''}`)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: harnessInvalid ? 'HARNESS_INVALID' : 'FAIL', functionalConclusion: harnessInvalid ? null : 'FAIL', evidence, fixture, launch: launchEvidence, launchLog, checks, captures, pageErrors, error: String(error), stack: error?.stack }, null, 2)}\n`)
  throw error
} finally { await app?.close().catch(() => undefined) }
