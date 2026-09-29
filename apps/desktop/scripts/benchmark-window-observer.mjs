/* global document, setInterval, clearInterval, setTimeout, window */
import { execFile, spawn } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { classifyMeasurement, classifyWindowState } from './benchmark-window-contract.mjs'

const execFileAsync = promisify(execFile)
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))

const sanitizeJsonControlCharacters = value => [...value].map(character => {
  const code = character.charCodeAt(0)
  return code <= 31 || code === 127 ? ' ' : character
}).join('')

export const parseWin32Json = value => JSON.parse(sanitizeJsonControlCharacters(value.trim().replace(/^\uFEFF/, '')))

const normalizeOsSample = sample => ({
  exists: sample.targetExists ?? sample.exists,
  visible: sample.targetVisible ?? sample.visible,
  minimized: sample.targetMinimized ?? sample.minimized,
  targetIsForeground: sample.targetIsForeground,
  bounds: sample.targetBounds ?? sample.bounds,
  foregroundHwnd: sample.foregroundHwnd,
  foregroundPid: sample.foregroundPid,
  foregroundProcess: sample.foregroundProcess,
  foregroundTitle: sample.foregroundTitle,
})

const eventReasonCodes = events => {
  const reasons = []
  const remember = reason => { if (!reasons.includes(reason)) reasons.push(reason) }
  for (const event of events) {
    if (event.event === 'minimize') remember('WINDOW_MINIMIZED')
    if (event.event === 'hide') remember('WINDOW_HIDDEN')
    if (event.event === 'blur') remember('WINDOW_UNFOCUSED')
    if (event.event === 'move' || event.event === 'resize') remember('WINDOW_BOUNDS_CHANGED')
    if (event.event === 'unresponsive') remember('RENDERER_UNRESPONSIVE')
    if (event.event === 'window-blur') remember('DOCUMENT_UNFOCUSED')
    if (event.event === 'window-resize') remember('VIEWPORT_CHANGED')
    if (event.event === 'visibility-hidden') remember('DOCUMENT_HIDDEN')
  }
  return reasons
}

export async function createWindowValidityObserver({ native, page, desktop, evidence, scenario, sampleIntervalMs = 250, surfaceSelector = '.canvas-flow-surface' }) {
  const hwnd = await native.evaluate(win => win.getNativeWindowHandle().readBigInt64LE().toString())
  const foregroundLog = join(evidence, `${scenario}-win32-foreground.jsonl`)
  const monitor = spawn('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(desktop, 'scripts/window-foreground-monitor.ps1'),
    '-TargetHwnd', hwnd, '-OutputPath', foregroundLog, '-IntervalMs', String(sampleIntervalMs), '-DurationSeconds', '300',
  ], { windowsHide: true, stdio: 'ignore' })
  monitor.unref()

  await native.evaluate((win, intervalMs) => {
    win.__nodusBenchmarkWindowObserver = { phase: 'startup', events: [], samples: [] }
    const record = event => win.__nodusBenchmarkWindowObserver.events.push({ event, phase: win.__nodusBenchmarkWindowObserver.phase, timestamp: new Date().toISOString() })
    for (const event of ['focus', 'blur', 'minimize', 'restore', 'show', 'hide', 'move', 'resize', 'unresponsive', 'responsive', 'close', 'closed']) win.on(event, () => record(event))
    win.__nodusBenchmarkWindowObserver.timer = setInterval(() => {
      win.__nodusBenchmarkWindowObserver.samples.push({
        phase: win.__nodusBenchmarkWindowObserver.phase,
        timestamp: new Date().toISOString(),
        exists: !win.isDestroyed(), destroyed: win.isDestroyed(), visible: win.isVisible(), minimized: win.isMinimized(), focused: win.isFocused(),
        bounds: win.getBounds(), contentBounds: win.getContentBounds(), crashed: win.webContents.isCrashed(), loading: win.webContents.isLoading(),
      })
    }, intervalMs)
  }, sampleIntervalMs)

  await page.evaluate(({ intervalMs, surfaceSelector }) => {
    window.__nodusBenchmarkRendererObserver = { phase: 'startup', events: [], samples: [] }
    const record = event => window.__nodusBenchmarkRendererObserver.events.push({ event, phase: window.__nodusBenchmarkRendererObserver.phase, timestamp: new Date().toISOString() })
    window.addEventListener('focus', () => record('window-focus'))
    window.addEventListener('blur', () => record('window-blur'))
    window.addEventListener('resize', () => record('window-resize'))
    document.addEventListener('visibilitychange', () => record(`visibility-${document.visibilityState}`))
    window.__nodusBenchmarkRendererObserver.timer = setInterval(() => {
      const surface = document.querySelector(surfaceSelector)
      const bounds = surface?.getBoundingClientRect()
      window.__nodusBenchmarkRendererObserver.samples.push({
        phase: window.__nodusBenchmarkRendererObserver.phase,
        timestamp: new Date().toISOString(), responsive: true, readyState: document.readyState, visibilityState: document.visibilityState, hasFocus: document.hasFocus(),
        viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio },
        surface: { exists: Boolean(surface), active: Boolean(surface?.isConnected && bounds?.width > 0 && bounds?.height > 0), bounds: bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : null },
      })
    }, intervalMs)
  }, { intervalMs: sampleIntervalMs, surfaceSelector })

  const readWin32 = async recover => {
    const { stdout } = await execFileAsync('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', [
      '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', join(desktop, 'scripts/window-win32-state.ps1'),
      '-TargetHwnd', hwnd, ...(recover ? ['-Recover'] : []),
    ], { windowsHide: true, timeout: 15000 })
    return parseWin32Json(stdout)
  }

  const readState = async () => {
    const [nativeState, renderer, osResult] = await Promise.all([
      native.evaluate(win => ({ exists: !win.isDestroyed(), destroyed: win.isDestroyed(), visible: win.isVisible(), minimized: win.isMinimized(), focused: win.isFocused(), bounds: win.getBounds() })),
      page.evaluate(surfaceSelector => {
        const surface = document.querySelector(surfaceSelector)
        const bounds = surface?.getBoundingClientRect()
        return {
          responsive: true, readyState: document.readyState, visibilityState: document.visibilityState, hasFocus: document.hasFocus(),
          viewport: { width: window.innerWidth, height: window.innerHeight, devicePixelRatio: window.devicePixelRatio },
          surface: { exists: Boolean(surface), active: Boolean(surface?.isConnected && bounds?.width > 0 && bounds?.height > 0), bounds: bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : null },
        }
      }, surfaceSelector),
      readWin32(false),
    ])
    return { timestamp: new Date().toISOString(), os: normalizeOsSample(osResult.after), native: nativeState, renderer }
  }

  const recoverBefore = async phase => {
    const before = await readState()
    await native.evaluate(win => {
      if (win.isMinimized()) win.restore()
      win.show(); win.setAlwaysOnTop(true); win.moveTop(); win.focus()
    })
    await page.bringToFront()
    const win32 = await readWin32(true)
    await page.waitForFunction(() => document.visibilityState === 'visible' && document.hasFocus(), undefined, { polling: 50, timeout: 10000 })
    const after = await readState()
    const recovery = { phase, timestamp: new Date().toISOString(), before, win32, after }
    await writeFile(join(evidence, `${scenario}-${phase}-window-recovery.json`), JSON.stringify(recovery, null, 2))
    return recovery
  }

  await sleep(sampleIntervalMs * 2)
  const initialRecovery = await recoverBefore('scenario-preflight')
  const initial = initialRecovery.after
  const expected = { osBounds: initial.os.bounds, bounds: initial.native.bounds, viewport: initial.renderer.viewport, surfaceBounds: initial.renderer.surface.bounds }
  const initialValidity = classifyWindowState(initial, expected, { requireFocus: true })

  const begin = async phase => {
    const recovery = await recoverBefore(phase)
    const precondition = classifyWindowState(recovery.after, expected, { requireFocus: true })
    await native.evaluate((win, nextPhase) => { win.__nodusBenchmarkWindowObserver.phase = nextPhase }, phase)
    await page.evaluate(nextPhase => { window.__nodusBenchmarkRendererObserver.phase = nextPhase }, phase)
    const indices = await Promise.all([
      native.evaluate(win => ({ samples: win.__nodusBenchmarkWindowObserver.samples.length, events: win.__nodusBenchmarkWindowObserver.events.length })),
      page.evaluate(() => ({ samples: window.__nodusBenchmarkRendererObserver.samples.length, events: window.__nodusBenchmarkRendererObserver.events.length })),
    ])
    const before = await readState()
    return { phase, recovery, precondition, indices, before, startedAt: before.timestamp }
  }

  const finish = async (token, rawFps) => {
    await sleep(sampleIntervalMs)
    const after = await readState()
    const nativeData = await native.evaluate((win, start) => ({ samples: win.__nodusBenchmarkWindowObserver.samples.slice(start.samples), events: win.__nodusBenchmarkWindowObserver.events.slice(start.events) }), token.indices[0])
    const rendererData = await page.evaluate(start => ({ samples: window.__nodusBenchmarkRendererObserver.samples.slice(start.samples), events: window.__nodusBenchmarkRendererObserver.events.slice(start.events) }), token.indices[1])
    let osSamples = []
    try {
      osSamples = (await readFile(foregroundLog, 'utf8')).replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean).map(parseWin32Json).filter(sample => sample.timestamp >= token.startedAt && sample.timestamp <= after.timestamp)
    } catch { osSamples = [] }
    const nearest = (samples, timestamp, fallback) => samples.length ? samples.reduce((best, sample) => Math.abs(Date.parse(sample.timestamp) - Date.parse(timestamp)) < Math.abs(Date.parse(best.timestamp) - Date.parse(timestamp)) ? sample : best) : fallback
    const timestamps = [...new Set([...nativeData.samples, ...rendererData.samples, ...osSamples].map(sample => sample.timestamp))].sort()
    const checkpoints = timestamps.map(timestamp => {
      const nativeSample = nearest(nativeData.samples, timestamp, token.before.native)
      const rendererSample = nearest(rendererData.samples, timestamp, token.before.renderer)
      const osSample = normalizeOsSample(nearest(osSamples, timestamp, token.before.os))
      return { timestamp, os: osSample, native: nativeSample, renderer: rendererSample }
    })
    const events = [...nativeData.events, ...rendererData.events].sort((a, b) => a.timestamp.localeCompare(b.timestamp))
    const classification = classifyMeasurement({ before: token.before, checkpoints, after, expected, rawFps, requireFocus: true })
    for (const reason of eventReasonCodes(events)) {
      if (!classification.reasonCodes.includes(reason)) classification.reasonCodes.push(reason)
    }
    if (!token.precondition.valid) {
      for (const reason of token.precondition.reasonCodes) if (!classification.reasonCodes.includes(reason)) classification.reasonCodes.push(reason)
    }
    if (classification.reasonCodes.length) {
      classification.status = 'BENCHMARK_INVALID'
      classification.valid = false
      classification.fps = null
    }
    return { expected, recovery: token.recovery, before: token.before, after, checkpoints, events, osSamples, ...classification }
  }

  const stop = async () => {
    let diagnostics
    let rendererDiagnostics
    try {
      diagnostics = await native.evaluate(win => {
        clearInterval(win.__nodusBenchmarkWindowObserver.timer)
        return { events: win.__nodusBenchmarkWindowObserver.events, samples: win.__nodusBenchmarkWindowObserver.samples }
      })
      rendererDiagnostics = await page.evaluate(() => {
        clearInterval(window.__nodusBenchmarkRendererObserver.timer)
        return { events: window.__nodusBenchmarkRendererObserver.events, samples: window.__nodusBenchmarkRendererObserver.samples }
      })
    } finally {
      if (!monitor.killed) monitor.kill()
    }
    await writeFile(join(evidence, `${scenario}-electron-window.json`), JSON.stringify(diagnostics, null, 2))
    await writeFile(join(evidence, `${scenario}-renderer-window.json`), JSON.stringify(rendererDiagnostics, null, 2))
    return { diagnostics, rendererDiagnostics, foregroundLog }
  }

  return { hwnd, expected, initialRecovery, initialValidity, begin, finish, stop }
}
