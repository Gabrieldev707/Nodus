/* global process, console, window, document, requestAnimationFrame, DOMMatrixReadOnly, getComputedStyle, Element, MutationObserver */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, open, readFile } from 'node:fs/promises'
import { join, resolve, relative } from 'node:path'
import { createHash } from 'node:crypto'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'
import { seedRuntimeFixture } from './ev14-runtime-fixture.mjs'
import { readCanvasState, samePositions, stateDelta } from './ev14-canvas-observation.mjs'

if (process.argv.slice(2).join(' ') !== '--verify-only') {
  console.log('EV14_A_FRAME_FIX_VERIFICATION_ONLY')
  process.exitCode = 2
} else await main()

async function main() {
  const repo = resolve(import.meta.dirname, '../../..')
  const desktop = join(repo, 'apps/desktop')
  const runId = `frame-undo-fix-verification-${new Date().toISOString().replaceAll(/[:.]/g, '-')}`
  const root = join(repo, 'docs/evidence/ev14/fixes', runId)
  await mkdir(join(repo, 'docs/evidence/ev14/fixes'), { recursive: true })
  await mkdir(root, { recursive: false })
  const fixtureDir = await mkdtemp(join(repo, '.tmp', 'ev14-frame-undo-'))
  const graph = await seedRuntimeFixture(fixtureDir, 24, 48)
  const scriptHash = createHash('sha256').update(await readFile(import.meta.filename)).digest('hex')
  let app = null, nativeObserved = false, stage = 'FIXTURE', status = 'BLOCKED'
  const emit = async (name, data) => {
    const destination = join(root, `${name}.json`)
    const handle = await open(destination, 'wx')
    try { await handle.writeFile(JSON.stringify({ RUN_ID: runId, DEFECT_ID: 'EV14-A-FRAME-UNDO-001', EVIDENCE_PURPOSE: 'NON_ACCEPTANCE', CLASSIFICATION: 'DEFECT_VERIFICATION', NATIVE_OBSERVATION_BEGAN: nativeObserved, stage, ...data }, null, 2)); await handle.sync() }
    finally { await handle.close() }
  }
  await emit('00-metadata', { fixture: { nodes: 24, edges: 48, fixtureSha256: graph.fixtureSha256, frameId: graph.frameId, children: graph.frameChildren }, scriptSha256: scriptHash, head: process.env.GIT_HEAD ?? 'NOT_CAPTURED', productBehaviorModified: true, automaticRetry: false })
  try {
    stage = 'NATIVE_LAUNCH'
    const env = { ...process.env, NODUS_DATA_PATH: join(fixtureDir, 'nodus.sqlite') }
    for (const key of Object.keys(env)) if (/^NODUS_(EV\d|CANVAS_FIXTURE|SMOKE_TEST)|^VITE_DEV_SERVER_URL$|^ELECTRON_RUN_AS_NODE$/.test(key)) delete env[key]
    app = await launchEv12ViaCdp({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixtureDir, 'profile')}`], cwd: repo, env }, 30000)
    const page = await app.firstWindow()
    page.setDefaultTimeout(15000)
    stage = 'RUNTIME_LOAD'
    await page.waitForSelector('.canvas-flow-surface')
    await page.waitForFunction(count => document.querySelectorAll('.react-flow__node-nodus').length === count, 24)
    await page.bringToFront()
    await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const checkpoint = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    await checkpoint()
    const runtime = () => readCanvasState(page, graph.frameId, graph.frameChildren)
    const persisted = () => page.evaluate(async projectId => window.nodus.canvasStructure.snapshot(projectId), graph.projectId)
    const compactPersisted = value => ({ version: value.version, frame: value.structure.frames.find(frame => frame.id === graph.frameId) ?? null,
      children: graph.frameChildren.map(id => value.structure.nodes.find(node => node.id === id) ?? null) })
    stage = 'PRE_DRAG'
    const pre = await runtime()
    const initialPersisted = await persisted()
    assert.equal(initialPersisted.structure.nodes.length, 24)
    assert.equal(initialPersisted.structure.nodes.filter(node => node.frameId === graph.frameId).length, 6)
    assert(samePositions(pre, { items: [compactPersisted(initialPersisted).frame, ...compactPersisted(initialPersisted).children].map(item => ({ id: item.id, x: item.position.x, y: item.position.y })) }), 'INITIAL_RUNTIME_PERSISTENCE_MISMATCH')
    await emit('01-pre-drag', { PRE_DRAG_STATE: pre, PERSISTED_PRE_DRAG: compactPersisted(initialPersisted), HISTORY_OBSERVATION_STATUS: 'UI_CAN_UNDO_REDO_ONLY' })
    await page.evaluate(() => {
      const observer = { trustedFramePointerDown: 0, onPointer: event => { if (event.isTrusted && event.target instanceof Element && event.target.closest('.canvas-frame__title')) observer.trustedFramePointerDown++ } }
      document.addEventListener('pointerdown', observer.onPointer, true)
      window.__ev14FrameUndoDiagnostic = observer
    })
    const title = await page.locator('.canvas-frame__title').boundingBox()
    assert(title, 'FRAME_TITLE_NOT_MOUNTED')
    const zoom = await page.locator('.react-flow__viewport').evaluate(node => new DOMMatrixReadOnly(getComputedStyle(node).transform).a)
    assert(Number.isFinite(zoom) && zoom > 0, 'INVALID_VIEWPORT_ZOOM')
    const start = { x: title.x + title.width / 2, y: title.y + title.height / 2 }
    stage = 'DRAG_FRAME'
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    nativeObserved = await page.evaluate(() => window.__ev14FrameUndoDiagnostic.trustedFramePointerDown > 0)
    assert(nativeObserved, 'TRUSTED_FRAME_POINTERDOWN_NOT_OBSERVED')
    for (let step = 1; step <= 12; step++) await page.mouse.move(start.x + 38 * zoom * step / 12, start.y + 28 * zoom * step / 12)
    await page.mouse.up()
    await checkpoint()
    stage = 'POST_DRAG'
    const postDrag = await runtime()
    await emit('02-post-drag', { POST_DRAG_STATE: postDrag, DELTA_FROM_PRE_DRAG: stateDelta(pre, postDrag), requestedWorldDelta: { x: 38, y: 28 }, observedZoom: zoom })
    assert(!samePositions(pre, postDrag), 'FRAME_DID_NOT_MOVE')
    stage = 'UNDO'
    await page.getByRole('button', { name: 'Undo Canvas change', exact: true }).click()
    await page.waitForFunction(() => { const redo = document.querySelector('[aria-label="Redo Canvas change"]'); return redo && !redo.disabled })
    await checkpoint()
    const firstAfterUndo = await runtime()
    await checkpoint()
    stage = 'POST_UNDO_RUNTIME'
    const postUndo = await runtime()
    const undoSettled = samePositions(firstAfterUndo, postUndo) && postUndo.canRedo === true
    await emit('03-post-undo-runtime', { POST_UNDO_RUNTIME_STATE: postUndo, DELTA_FROM_PRE_DRAG: stateDelta(pre, postUndo),
      UNDO_DISPATCHED: true, UNDO_STATE_CHANGED: !samePositions(postDrag, postUndo), UNDO_SETTLED: undoSettled,
      undoCompletionSignal: 'Redo Canvas change enabled and stable DOM geometry across two rAF checkpoints' })
    assert(undoSettled, 'UNDO_SETTLEMENT_UNQUALIFIED')
    stage = 'SAVE'
    await page.evaluate(() => {
      const label = document.querySelector('.canvas-save-status')
      const record = { transitions: [label?.textContent ?? null] }
      record.observer = new MutationObserver(() => record.transitions.push(label?.textContent ?? null))
      if (label) record.observer.observe(label, { childList: true, characterData: true, subtree: true })
      window.__ev14SaveDiagnostic = record
    })
    await page.keyboard.press('Control+s')
    await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally' && !document.querySelector('.canvas-error'))
    await checkpoint()
    stage = 'POST_SAVE_RUNTIME'
    const postSave = await runtime()
    const saveTransitions = await page.evaluate(() => { const record = window.__ev14SaveDiagnostic; record.observer?.disconnect(); return record.transitions })
    await emit('04-post-save-runtime', { POST_SAVE_RUNTIME_STATE: postSave, SAVE_DISPATCHED: true,
      SAVE_STARTED_UI: saveTransitions.some(value => value === 'Saving…' || value === 'Unsaved changes'),
      SAVE_SETTLED_UI: postSave.saveStatus === 'Saved locally', saveTransitions, DELTA_FROM_POST_UNDO: stateDelta(postUndo, postSave) })
    stage = 'PERSISTED_AFTER_UNDO'
    const persistedAfter = await persisted()
    await emit('05-persisted-after-undo', { PERSISTED_AFTER_UNDO: compactPersisted(persistedAfter),
      PERSISTED_MATCHES_RUNTIME: samePositions(postSave, { items: [compactPersisted(persistedAfter).frame, ...compactPersisted(persistedAfter).children].map(item => ({ id: item.id, x: item.position.x, y: item.position.y })) }) })
    assert(samePositions(pre, postUndo), 'ONE_UNDO_DID_NOT_RESTORE_PRE_DRAG_RUNTIME')
    assert(samePositions(pre, postSave), 'SAVE_CHANGED_RESTORED_RUNTIME')
    const persistedItems = [compactPersisted(persistedAfter).frame, ...compactPersisted(persistedAfter).children]
    assert(persistedItems.every(item => item && (item.id === graph.frameId || item.frameId === graph.frameId)), 'FRAME_CHILD_MEMBERSHIP_CHANGED')
    assert(samePositions(pre, { items: persistedItems.map(item => ({ id: item.id, x: item.position.x, y: item.position.y })) }), 'PERSISTED_STATE_NOT_RESTORED')
    stage = 'REDO'
    await page.getByRole('button', { name: 'Redo Canvas change', exact: true }).click()
    await checkpoint()
    const postRedo = await runtime()
    await emit('06-post-redo-runtime', { POST_REDO_RUNTIME_STATE: postRedo, DELTA_FROM_POST_DRAG: stateDelta(postDrag, postRedo) })
    assert(samePositions(postDrag, postRedo), 'ONE_REDO_DID_NOT_RESTORE_POST_DRAG_RUNTIME')
    status = 'DEFECT_VERIFIED'
  } catch (error) {
    await emit('90-blocked', { errorType: error instanceof Error ? error.name : 'UnknownError', reason: error instanceof Error ? error.message : String(error), status: 'BLOCKED' })
  } finally {
    stage = 'CLEANUP'
    let cleanupStatus
    try {
      if (app) { const result = await app.close(); cleanupStatus = result.cleanShutdownProven ? 'COMPLETE' : 'FAILED' }
      else cleanupStatus = 'COMPLETE_NO_OWNED_APP'
    } catch { cleanupStatus = 'FAILED' }
    await emit('91-cleanup', { CLEANUP_STATUS: cleanupStatus })
    if (cleanupStatus === 'FAILED') status = 'BLOCKED'
    stage = 'SUMMARY'
    await emit('99-summary', { status, output: relative(repo, root).replaceAll('\\', '/') })
    console.log(JSON.stringify({ status, output: relative(repo, root).replaceAll('\\', '/') }))
    if (status !== 'DEFECT_VERIFIED') process.exitCode = 2
  }
}
