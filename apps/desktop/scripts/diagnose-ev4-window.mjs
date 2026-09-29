/* global document, process, setInterval, setTimeout, window */
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { _electron as electron } from 'playwright'
import { classifyMeasurement } from './benchmark-window-contract.mjs'
import { seedBenchmark } from './ev3-fixture.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(desktop, '../../docs/evidence/ev4/harness-reliability', `diagnostic-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev4-window-'))
const foregroundLog = join(evidence, 'win32-foreground.jsonl')
await mkdir(evidence, { recursive: true })
await seedBenchmark(fixture, 320, 640)
const electronEnvironment = { ...process.env }
delete electronEnvironment.ELECTRON_RUN_AS_NODE
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const execFileAsync = promisify(execFile)

let app
let monitor
const lifecycleEvents = []
const phases = []

try {
  app = await electron.launch({
    executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'),
    args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`],
    cwd: fixture,
    env: { ...electronEnvironment, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') },
    timeout: 60000,
  })
  const page = await app.firstWindow()
  page.on('close', () => lifecycleEvents.push({ event: 'page-close', timestamp: new Date().toISOString() }))
  page.on('crash', () => lifecycleEvents.push({ event: 'page-crash', timestamp: new Date().toISOString() }))
  app.on('close', () => lifecycleEvents.push({ event: 'app-close', timestamp: new Date().toISOString() }))
  await page.locator('.canvas-node').first().waitFor()
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const native = await app.browserWindow(page)
  const hwnd = await native.evaluate(win => win.getNativeWindowHandle().readBigInt64LE().toString())
  const readWin32 = async recover => {
    const { stdout } = await execFileAsync('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(desktop, 'scripts/window-win32-state.ps1'),
      '-TargetHwnd', hwnd, ...(recover ? ['-Recover'] : []),
    ], { windowsHide: true, timeout: 15000 })
    return JSON.parse(stdout.trim().replace(/^\uFEFF/, ''))
  }

  await native.evaluate(win => {
    win.__nodusWindowDiagnostic = { phase: 'startup', events: [], samples: [] }
    const record = event => win.__nodusWindowDiagnostic.events.push({ event, phase: win.__nodusWindowDiagnostic.phase, timestamp: new Date().toISOString() })
    for (const event of ['focus', 'blur', 'minimize', 'restore', 'show', 'hide', 'move', 'resize', 'unresponsive', 'responsive', 'close', 'closed']) win.on(event, () => record(event))
    win.__nodusWindowDiagnostic.timer = setInterval(() => {
      win.__nodusWindowDiagnostic.samples.push({
        phase: win.__nodusWindowDiagnostic.phase,
        timestamp: new Date().toISOString(),
        visible: win.isVisible(),
        minimized: win.isMinimized(),
        focused: win.isFocused(),
        bounds: win.getBounds(),
        contentBounds: win.getContentBounds(),
        destroyed: win.isDestroyed(),
        crashed: win.webContents.isCrashed(),
        loading: win.webContents.isLoading(),
      })
    }, 100)
  })
  await page.evaluate(() => {
    window.__nodusRendererDiagnostic = { phase: 'startup', events: [], samples: [] }
    const record = event => window.__nodusRendererDiagnostic.events.push({ event, phase: window.__nodusRendererDiagnostic.phase, timestamp: new Date().toISOString() })
    window.addEventListener('focus', () => record('window-focus'))
    window.addEventListener('blur', () => record('window-blur'))
    window.addEventListener('resize', () => record('window-resize'))
    document.addEventListener('visibilitychange', () => record(`visibility-${document.visibilityState}`))
    window.__nodusRendererDiagnostic.timer = setInterval(() => {
      const surface = document.querySelector('.canvas-flow-surface')
      const bounds = surface?.getBoundingClientRect()
      window.__nodusRendererDiagnostic.samples.push({
        phase: window.__nodusRendererDiagnostic.phase,
        timestamp: new Date().toISOString(),
        responsive: true,
        readyState: document.readyState,
        visibilityState: document.visibilityState,
        hasFocus: document.hasFocus(),
        viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio },
        surface: { exists: Boolean(surface), active: Boolean(surface?.isConnected && bounds?.width > 0 && bounds?.height > 0), bounds: bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : null },
      })
    }, 100)
  })

  const readState = async () => {
    const [nativeState, renderer, osResult] = await Promise.all([
      native.evaluate(win => ({
        exists: !win.isDestroyed(), destroyed: win.isDestroyed(), visible: win.isVisible(), minimized: win.isMinimized(), focused: win.isFocused(), bounds: win.getBounds(),
      })),
      page.evaluate(() => {
        const surface = document.querySelector('.canvas-flow-surface')
        const bounds = surface?.getBoundingClientRect()
        return {
          responsive: true, readyState: document.readyState, visibilityState: document.visibilityState, hasFocus: document.hasFocus(),
          viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio },
          surface: { exists: Boolean(surface), active: Boolean(surface?.isConnected && bounds?.width > 0 && bounds?.height > 0), bounds: bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : null },
        }
      }),
      readWin32(false),
    ])
    return { timestamp: new Date().toISOString(), os: osResult.after, native: nativeState, renderer }
  }

  const recoverBeforePhase = async phase => {
    const before = await readState()
    await native.evaluate(win => {
      if (win.isMinimized()) win.restore()
      win.show()
      win.setAlwaysOnTop(true)
      win.moveTop()
      win.focus()
    })
    await page.bringToFront()
    const win32 = await readWin32(true)
    await page.waitForFunction(() => document.visibilityState === 'visible' && document.hasFocus(), undefined, { polling: 50, timeout: 10000 })
    const after = await readState()
    const recovery = { phase, timestamp: new Date().toISOString(), before, win32, after }
    await writeFile(join(evidence, `${phase}-recovery.json`), JSON.stringify(recovery, null, 2))
    return recovery
  }

  monitor = spawn('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(desktop, 'scripts/window-foreground-monitor.ps1'),
    '-TargetHwnd', hwnd, '-OutputPath', foregroundLog, '-IntervalMs', '100', '-DurationSeconds', '180',
  ], { windowsHide: true, stdio: 'ignore' })
  const monitorErrors = []
  monitor.unref()
  await sleep(1000)
  await recoverBeforePhase('initial')
  const initial = await readState()
  const expected = { osBounds: initial.os.bounds, bounds: initial.native.bounds, viewport: initial.renderer.viewport, surfaceBounds: initial.renderer.surface.bounds }

  const runPhase = async (name, action, { requireFocus = true } = {}) => {
    const recovery = await recoverBeforePhase(name)
    await native.evaluate((win, phase) => { win.__nodusWindowDiagnostic.phase = phase }, name)
    await page.evaluate(phase => { window.__nodusRendererDiagnostic.phase = phase }, name)
    const before = await readState()
    const nativeStart = await native.evaluate(win => win.__nodusWindowDiagnostic.samples.length)
    const rendererStart = await page.evaluate(() => window.__nodusRendererDiagnostic.samples.length)
    const started = Date.now()
    await action()
    const durationMs = Date.now() - started
    await sleep(250)
    const after = await readState()
    const nativeSamples = await native.evaluate((win, start) => win.__nodusWindowDiagnostic.samples.slice(start), nativeStart)
    const rendererSamples = await page.evaluate(start => window.__nodusRendererDiagnostic.samples.slice(start), rendererStart)
    const osSamples = (await readFile(foregroundLog, 'utf8')).replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line.replace(/^\uFEFF/, ''))).filter(sample => sample.timestamp >= before.timestamp && sample.timestamp <= after.timestamp)
    const nearest = (samples, timestamp, fallback) => samples.length ? samples.reduce((best, sample) => Math.abs(Date.parse(sample.timestamp) - Date.parse(timestamp)) < Math.abs(Date.parse(best.timestamp) - Date.parse(timestamp)) ? sample : best) : fallback
    const checkpoints = [...new Set([...nativeSamples, ...rendererSamples, ...osSamples].map(sample => sample.timestamp))].sort().map(timestamp => {
      const nativeSample = nearest(nativeSamples, timestamp, before.native)
      const rendererSample = nearest(rendererSamples, timestamp, before.renderer)
      const osSample = nearest(osSamples, timestamp, before.os)
      return {
        timestamp,
        os: { exists: osSample.targetExists ?? osSample.exists, visible: osSample.targetVisible ?? osSample.visible, minimized: osSample.targetMinimized ?? osSample.minimized, targetIsForeground: osSample.targetIsForeground, bounds: osSample.targetBounds ?? osSample.bounds },
        native: { exists: nativeSample.exists ?? !nativeSample.destroyed, destroyed: nativeSample.destroyed ?? false, visible: nativeSample.visible, minimized: nativeSample.minimized, focused: nativeSample.focused, bounds: nativeSample.bounds },
        renderer: rendererSample.responsive === undefined ? before.renderer : rendererSample,
      }
    })
    const classification = classifyMeasurement({ before, checkpoints, after, expected, rawFps: null, requireFocus })
    const phaseResult = { timestamp: new Date().toISOString(), scenario: 'stress', phase: name, durationMs, recovery, before, after, nativeSamples, rendererSamples, osSamples, ...classification }
    phases.push(phaseResult)
    await writeFile(join(evidence, `${name}.json`), JSON.stringify(phaseResult, null, 2))
    return phaseResult
  }

  const surface = page.locator('.canvas-flow-surface')
  const box = await surface.boundingBox()
  assert.ok(box)
  await runPhase('idle', () => sleep(8000))
  await runPhase('capture-page', async () => {
    await native.evaluate(async win => { await win.webContents.capturePage() })
    await sleep(3000)
  })
  await runPhase('pan', async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down({ button: 'middle' })
    for (let step = 0; step < 90; step++) {
      await page.mouse.move(box.x + box.width / 2 + Math.sin(step / 12) * 110, box.y + box.height / 2 + Math.cos(step / 12) * 60)
      await sleep(16)
    }
    await page.mouse.up({ button: 'middle' })
  })
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  await runPhase('zoom', async () => {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.keyboard.down('Control')
    for (let step = 0; step < 60; step++) { await page.mouse.wheel(0, step < 30 ? -4 : 4); await sleep(16) }
    await page.keyboard.up('Control')
  })
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await runPhase('frame-capture-drag', async () => {
    await native.evaluate(async win => { await win.webContents.capturePage() })
    const title = await page.locator('.canvas-frame__title').boundingBox()
    assert.ok(title)
    await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2)
    await page.mouse.down()
    for (let step = 1; step <= 60; step++) { await page.mouse.move(title.x + title.width / 2 + step, title.y + title.height / 2 + step / 2); await sleep(16) }
    await page.mouse.up()
  })

  const diagnostics = await native.evaluate(win => ({ events: win.__nodusWindowDiagnostic.events, samples: win.__nodusWindowDiagnostic.samples }))
  const rendererDiagnostics = await page.evaluate(() => ({ events: window.__nodusRendererDiagnostic.events, samples: window.__nodusRendererDiagnostic.samples }))
  await writeFile(join(evidence, 'electron-window.json'), JSON.stringify(diagnostics, null, 2))
  await writeFile(join(evidence, 'renderer-window.json'), JSON.stringify(rendererDiagnostics, null, 2))
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: phases.every(phase => phase.valid) ? 'NO_INVALID_STATE_REPRODUCED' : 'INVALID_STATE_REPRODUCED', evidence, fixture, expected, phases, lifecycleEvents, monitorErrors }, null, 2))
  process.stdout.write(`${JSON.stringify({ status: phases.every(phase => phase.valid) ? 'NO_INVALID_STATE_REPRODUCED' : 'INVALID_STATE_REPRODUCED', evidence, phases: phases.map(({ phase, status, reasonCodes }) => ({ phase, status, reasonCodes })) })}\n`)
} catch (error) {
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'DIAGNOSTIC_FAILED', evidence, fixture, phases, lifecycleEvents, error: String(error), stack: error.stack }, null, 2))
  throw error
} finally {
  if (monitor && !monitor.killed) monitor.kill()
  if (app) await app.close()
}
