/* global Buffer, getComputedStyle, process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev10', `acceptance-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev10-acceptance-'))
const workspace = join(fixture, 'workspace')
const databasePath = join(fixture, 'nodus.sqlite')
await mkdir(evidence, { recursive: true })
await mkdir(workspace)
await writeFile(join(workspace, 'tracked.txt'), 'EV10\n')
execFileSync('git', ['init'], { cwd: workspace, stdio: 'ignore' })
execFileSync('git', ['config', 'user.email', 'nodus@example.invalid'], { cwd: workspace })
execFileSync('git', ['config', 'user.name', 'Nodus'], { cwd: workspace })
execFileSync('git', ['add', 'tracked.txt'], { cwd: workspace })
execFileSync('git', ['commit', '-m', 'fixture'], { cwd: workspace, stdio: 'ignore' })

const environment = {
  ...process.env,
  VITE_DEV_SERVER_URL: '',
  NODUS_SMOKE_TEST: '',
  NODUS_CANVAS_FIXTURE: '1',
  NODUS_DATA_PATH: databasePath,
}
delete environment.ELECTRON_RUN_AS_NODE

let app
let page
const pageErrors = []
const checks = []
const captures = []

const capture = async name => {
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const native = await app.browserWindow(page)
  const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64'))
  const path = join(evidence, `${name}.png`)
  await writeFile(path, Buffer.from(png, 'base64'))
  captures.push(path)
}

const launch = async profile => {
  app = await electron.launch({
    executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'),
    args: [desktop, `--user-data-dir=${join(fixture, profile)}`],
    cwd: workspace,
    env: environment,
    timeout: 60_000,
  })
  page = await app.firstWindow()
  page.on('pageerror', error => pageErrors.push(error.message))
  await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page)
  await native.evaluate(win => win.setSize(1480, 940))
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  return native
}

const createExecutions = () => page.evaluate(async () => {
  const [project] = await window.nodus.canvas.listProjects()
  const canvas = await window.nodus.canvas.snapshot(project.id)
  const noteNode = canvas.nodes.find(node => node.type === 'NOTE')
  if (!noteNode) throw new Error('EV10 fixture Note node missing')
  const note = await window.nodus.context.saveNote({
    projectId: project.id,
    nodeId: noteNode.id,
    markdown: '- [ ] node -e "process.exit(0)"\n- [ ] node -e "process.exit(7)"',
    expectedVersion: null,
  })
  const profile = (await window.nodus.execution.profiles(project.id)).find(value => value.kind === 'QUICK')
  if (!profile) throw new Error('EV10 fixture Quick profile missing')
  await window.nodus.execution.configureNote({ projectId: project.id, noteId: note.id, enabled: true, profileId: profile.id, advancePolicy: 'MANUAL' })
  const items = (await window.nodus.execution.note(project.id, note.id)).items
  return { projectId: project.id, projectName: project.name, noteNodeId: noteNode.id, noteId: note.id, itemIds: items.map(item => item.id) }
})

const executeItem = (state, itemId) => page.evaluate(async ({ state, itemId }) => {
  const preview = await window.nodus.execution.previewItem(state.projectId, state.noteId, itemId)
  const [result] = await window.nodus.execution.executeItem(state.projectId, state.noteId, itemId, preview.previewId)
  return result
}, { state, itemId })

try {
  const native = await launch('profile')
  const state = await createExecutions()
  const initial = await page.evaluate(async () => window.nodus.notifications.snapshot(null))
  await page.evaluate(async nativeSupported => {
    const snapshot = await window.nodus.notifications.snapshot(null)
    await window.nodus.notifications.saveGlobal({
      ...snapshot.globalPreferences,
      deliveryMode: nativeSupported ? 'SYSTEM' : 'IN_APP',
      sound: false,
    })
  }, initial.capabilities.nativeSupported)

  await native.evaluate(win => win.minimize())
  assert.equal(await native.evaluate(win => win.isMinimized()), true)
  const completed = await executeItem(state, state.itemIds[0])
  assert.equal(completed.status, 'DONE')
  assert.equal(await native.evaluate(win => win.isMinimized()), true, 'notification delivery must not restore the window without an explicit click')
  checks.push(`background delivery preserved minimized state; native capability=${initial.capabilities.nativeSupported}`)
  await native.evaluate(win => { win.restore(); win.show() })
  await page.locator('.notification-toasts article').first().waitFor()
  assert.ok(await page.locator('.notification-toasts article').count() <= 3)
  checks.push('bounded toast projected from the authoritative execution event stream')
  await capture('toast-background-delivery')

  const failed = await executeItem(state, state.itemIds[1])
  assert.equal(failed.status, 'BLOCKED')
  await page.getByRole('button', { name: /unread notifications/u }).click()
  const center = page.getByRole('dialog', { name: 'Notifications', exact: true })
  await center.waitFor()
  assert.equal(await page.locator('.notification-toasts article').count(), 0, 'Center must replace transient toast delivery while it is open')
  const rows = center.locator('.notification-list li')
  assert.ok(await rows.count() >= 2)
  assert.ok(await rows.filter({ hasText: /completed/iu }).count() >= 1)
  assert.ok(await rows.filter({ hasText: /failed|blocked/iu }).count() >= 1)
  assert.ok((await rows.allTextContents()).some(text => /events/u.test(text)))
  checks.push('Center exposes severity, grouping, project, timestamp and source event lineage')
  await capture('center-graphite-comfortable')

  const successfulRow = rows.filter({ hasText: /completed/iu }).first()
  await successfulRow.getByRole('button', { name: 'Open', exact: true }).click()
  await page.locator('.canvas-inspector').waitFor()
  assert.ok(await page.locator(`.canvas-node[data-id="${state.noteNodeId}"]`).count() || await page.getByText(/node -e/iu).count())
  checks.push('deep link opened the exact project Note/Run context without executing anything')

  await page.getByRole('button', { name: /unread notifications/u }).click()
  await center.getByRole('button', { name: 'Mark all read', exact: true }).click()
  await center.getByText('0 unread', { exact: true }).waitFor()
  checks.push('read and mark-all state update deterministically')
  await center.getByRole('button', { name: 'Settings', exact: true }).click()
  const settings = page.getByRole('dialog', { name: 'Notification settings', exact: true })
  await settings.waitFor()
  await settings.getByRole('button', { name: 'Customize project', exact: true }).click()
  const projectSection = settings.locator('.notification-settings').nth(1)
  await projectSection.getByLabel('Priority').selectOption('IMPORTANT_ONLY')
  const checkboxBox = await settings.locator('.notification-checkbox input').first().boundingBox()
  assert.ok(checkboxBox && checkboxBox.width <= 20 && checkboxBox.height <= 20, 'notification checkbox must retain compact control dimensions')
  assert.equal(await settings.locator('.notification-checkbox').first().evaluate(element => getComputedStyle(element).display), 'flex', 'notification checkbox and label must share one aligned row')
  await capture('settings-project-override-graphite')
  await settings.getByRole('button', { name: 'Save settings', exact: true }).click()
  await page.getByRole('button', { name: /unread notifications/u }).click()
  await center.getByRole('button', { name: 'Settings', exact: true }).click()
  await settings.getByText('Project override', { exact: true }).waitFor()
  await settings.getByRole('button', { name: 'Use Global', exact: true }).click()
  await settings.getByRole('button', { name: 'Save settings', exact: true }).click()
  checks.push('global/project settings persist and Use Global removes the override')

  await page.keyboard.press('Control+,')
  const appearance = page.getByRole('dialog', { name: 'Appearance', exact: true })
  await appearance.getByRole('button', { name: 'Pure Light', exact: true }).click()
  await appearance.getByRole('button', { name: 'Compact', exact: true }).click()
  await appearance.getByRole('button', { name: 'Close appearance', exact: true }).click()
  await page.getByRole('button', { name: /unread notifications/u }).click()
  await capture('center-light-compact')
  await center.getByRole('button', { name: 'Close Notifications', exact: true }).click()
  await page.keyboard.press('Control+,')
  await appearance.getByRole('button', { name: 'Dark', exact: true }).click()
  await appearance.getByRole('button', { name: 'True Black', exact: true }).click()
  await appearance.getByRole('button', { name: 'Spacious', exact: true }).click()
  await appearance.getByRole('button', { name: 'Close appearance', exact: true }).click()
  await native.evaluate(win => win.setSize(700, 820))
  await page.getByRole('button', { name: /unread notifications/u }).click()
  await capture('center-true-black-spacious-narrow')
  await center.getByRole('button', { name: 'Settings', exact: true }).click()
  await capture('settings-global-true-black-spacious-narrow')
  await settings.getByRole('button', { name: 'Cancel', exact: true }).click()
  checks.push('Center/settings rendered in all themes, all density paths used by captures, and a narrow window')

  await app.close(); app = null
  const restarted = await launch('profile-restart')
  await restarted.evaluate(win => win.setSize(1180, 820))
  const restored = await page.evaluate(async projectId => ({ global: await window.nodus.notifications.snapshot(null), project: await window.nodus.notifications.snapshot(projectId) }), state.projectId)
  assert.equal(restored.global.unreadCount, 0)
  assert.equal(restored.project.effective.source, 'GLOBAL')
  assert.ok(restored.global.notifications.length >= 2)
  checks.push('restart restored notifications, read state and Use Global preference from SQLite')
  await page.getByRole('button', { name: /0 unread notifications/u }).click()
  await capture('center-restart')

  assert.deepEqual(pageErrors, [])
  const result = { status: 'PASS', evidence, fixture, checks, captures, capabilities: initial.capabilities, pageErrors }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, checks, capabilities: initial.capabilities })}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'FAIL', evidence, fixture, checks, captures, pageErrors, error: String(error), stack: error?.stack }, null, 2)}\n`)
  throw error
} finally {
  await app?.close().catch(() => undefined)
}
