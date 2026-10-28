import { assertChildBinding, boundIdentity } from './ev14-d-host-identity.mjs'
/* global process, window, document, performance, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { _electron as electron } from 'playwright'
import { createWindowValidityObserver } from './benchmark-window-observer.mjs'
import { seedRuntimeFixture } from './ev14-runtime-fixture.mjs'
import { assertReset } from './ev14-reset-policy.ts'
import { waitForFixtureReady } from './ev14-d-fixture-ready.mjs'

const assertActive = signal => { if (signal?.aborted) throw new Error('FORMAL_CANCELLED') }
const checkpoint = page => page.evaluate(() => new Promise(resolveRaf => requestAnimationFrame(() => requestAnimationFrame(resolveRaf))))
const snapshot = (page, projectId) => page.evaluate(async id => ({
  canvas: await window.nodus.canvas.snapshot(id), structure: await window.nodus.canvasStructure.snapshot(id),
  viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style'),
  renderedNodes: document.querySelectorAll('.react-flow__node-nodus').length,
  renderedEdges: document.querySelectorAll('.semantic-edge').length,
}), projectId)

export function createEv4Adapter({ repo, seriesRoot, seriesId, binding }) {
  const desktop = resolve(repo, 'apps/desktop')
  let active = null
  const ownedClose = async () => {
    if (!active) return
    const item = active; active = null
    let observerError = null
    if (item.observer) try { await item.observer.stop() } catch (error) { observerError = error }
    const closeError = await item.app.close().then(() => null, error => error)
    if (observerError || closeError) throw new Error(`EV4_OWNED_CLEANUP_FAILED:${observerError?.message ?? closeError?.message}`)
  }
  return {
    async prepareWorkload(segment, { signal }) {
      if (binding) assertChildBinding(segment, binding)
      assertActive(signal)
      if (active) throw new Error('EV4_WORKLOAD_ALREADY_ACTIVE')
      const workloadId = `${segment.invocation}-${segment.workload.label}`
      const fixtureDir = join(repo, '.tmp', 'ev14-d-formal-fixtures', seriesId, workloadId)
      const windowEvidence = join(seriesRoot, 'window', workloadId)
      await mkdir(resolve(repo, '.tmp', 'ev14-d-formal-fixtures', seriesId), { recursive: true })
      await mkdir(fixtureDir) // duplicate workload/fixture identity is fatal
      await mkdir(resolve(seriesRoot, 'window'), { recursive: true })
      await mkdir(windowEvidence)
      const graph = await seedRuntimeFixture(fixtureDir, segment.workload.nodes, segment.workload.edges,
        { projectName: `EV14-D FORMAL ${seriesId} ${workloadId}` })
      const env = { ...process.env, NODUS_DATA_PATH: join(fixtureDir, 'nodus.sqlite') }
      for (const key of Object.keys(env)) if (/^NODUS_(EV\d|CANVAS_FIXTURE|SMOKE_TEST)|^VITE_DEV_SERVER_URL$|^ELECTRON_RUN_AS_NODE$/.test(key)) delete env[key]
      const app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixtureDir, 'profile')}`], cwd: fixtureDir, env, timeout: 60000 })
      active = { workloadId, app, graph, fixtureDir, windowEvidence, observer: null, page: null, pageErrors: [] }
      const page = await app.firstWindow()
      active.page = page
      page.setDefaultTimeout(15000)
      page.on('pageerror', error => active?.pageErrors.push(error.message))
      page.on('crash', () => active?.pageErrors.push('PAGE_CRASH'))
      await page.locator('.canvas-flow-surface').waitFor()
      await page.bringToFront()
      const expected = { nodes: segment.workload.nodes, edges: segment.workload.edges,
        frameId: graph.frameId, frameChildren: graph.frameChildren }
      try { await waitForFixtureReady(() => snapshot(page, graph.projectId), expected, { signal, timeoutMs: 15000 }) }
      catch (error) {
        error.fixtureReadiness = { expected, last: error.last ?? null }
        throw error
      }
      active.observer = await createWindowValidityObserver({ native: await app.browserWindow(page), page, desktop, evidence: windowEvidence, scenario: workloadId })
      if (!active.observer.initialValidity.valid) throw new Error('EV4_INITIAL_NATIVE_WINDOW_INVALID')
    },
    async runSegment(segment, { signal, identity }) {
      if (binding) { assertChildBinding(segment, binding); assertChildBinding(identity, binding) }
      assertActive(signal)
      if (!active || active.workloadId !== `${segment.invocation}-${segment.workload.label}`) throw new Error('EV4_WORKLOAD_IDENTITY_MISMATCH')
      const { page, graph, observer, pageErrors } = active
      let rawFps = null, windowContract = null, frameUndo = 'NOT_APPLICABLE', stateAssertion = 'BLOCKED', cleanupStatus
      let frames = [], actionObserved = false, viewportTransforms = 0, before = null, after = null, errorDetail = null
      try {
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
        if (segment.interaction === 'frame-drag-with-children') {
          const edit = page.getByRole('button', { name: 'Edit', exact: true })
          if (await edit.getAttribute('aria-pressed') !== 'true') await edit.click()
        }
        await checkpoint(page)
        before = await snapshot(page, graph.projectId)
        const surface = await page.locator('.canvas-flow-surface').boundingBox()
        assert(surface, 'EV4_SURFACE_UNAVAILABLE')
        const target = segment.interaction === 'frame-drag-with-children'
          ? await page.locator('.canvas-frame__title').boundingBox() : surface
        assert(target, 'EV4_INTERACTION_TARGET_UNAVAILABLE')
        const x = target.x + target.width / 2, y = target.y + target.height / 2
        await page.mouse.move(x, y)
        const token = await observer.begin(segment.id)
        if (!token.precondition.valid) throw new Error('EV4_NATIVE_WINDOW_PRECONDITION_INVALID')
        await page.evaluate(() => {
          const state = { active: true, frames: [], trusted: 0, transforms: new Set(), last: performance.now() }
          state.onInput = event => { if (event.isTrusted && ['pointerdown', 'wheel'].includes(event.type)) state.trusted++ }
          document.addEventListener('pointerdown', state.onInput, true)
          document.addEventListener('wheel', state.onInput, true)
          window.__ev14DFrames = state
          const tick = now => { if (!state.active) return; state.frames.push(now - state.last); state.transforms.add(document.querySelector('.react-flow__viewport')?.getAttribute('style')); state.last = now; requestAnimationFrame(tick) }
          requestAnimationFrame(tick)
        })
        if (segment.interaction === 'pan') {
          await page.mouse.down({ button: 'middle' })
          for (let step = 0; step < 90; step++) { assertActive(signal); await page.mouse.move(x + Math.sin(step / 12) * 110, y + Math.cos(step / 12) * 60); await delay(16, undefined, { signal }) }
          await page.mouse.up({ button: 'middle' })
        } else if (segment.interaction === 'pinch-wheel-zoom') {
          await page.keyboard.down('Control')
          try { for (let step = 0; step < 60; step++) { assertActive(signal); await page.mouse.wheel(0, step < 30 ? -4 : 4); await delay(16, undefined, { signal }) } }
          finally { await page.keyboard.up('Control') }
        } else {
          await page.mouse.down()
          for (let step = 1; step <= 60; step++) { assertActive(signal); await page.mouse.move(x + step, y + step / 2); await delay(16, undefined, { signal }) }
          await page.mouse.up()
        }
        await checkpoint(page)
        const capture = await page.evaluate(() => {
          const state = window.__ev14DFrames
          state.active = false
          document.removeEventListener('pointerdown', state.onInput, true)
          document.removeEventListener('wheel', state.onInput, true)
          return { frames: state.frames.slice(1), trusted: state.trusted, viewportTransforms: state.transforms.size }
        })
        frames = capture.frames
        actionObserved = capture.trusted > 0
        viewportTransforms = capture.viewportTransforms
        rawFps = frames.length && frames.every(value => Number.isFinite(value) && value > 0)
          ? frames.length * 1000 / frames.reduce((sum, frame) => sum + frame, 0) : null
        windowContract = await observer.finish(token, rawFps)
        after = await snapshot(page, graph.projectId)
        assert(actionObserved, 'EV4_TRUSTED_ACTION_NOT_OBSERVED')
        assert.equal(pageErrors.length, 0)
        if (segment.interaction !== 'frame-drag-with-children') {
          assert(viewportTransforms > 1, 'EV4_VIEWPORT_DID_NOT_CHANGE')
          assertReset(before.structure.structure, after.structure.structure)
          assertReset(before.canvas.connections, after.canvas.connections)
          stateAssertion = 'PASS'
        } else {
          const frameBefore = before.structure.structure.frames.find(frame => frame.id === graph.frameId)
          const frameAfter = after.structure.structure.frames.find(frame => frame.id === graph.frameId)
          assert(frameBefore && frameAfter, 'EV4_FRAME_IDENTITY_MISSING')
          const dx = frameAfter.position.x - frameBefore.position.x, dy = frameAfter.position.y - frameBefore.position.y
          assert(dx !== 0 || dy !== 0, 'EV4_FRAME_NOT_MOVED')
          for (const id of graph.frameChildren) {
            const a = before.structure.structure.nodes.find(node => node.id === id), b = after.structure.structure.nodes.find(node => node.id === id)
            assert(a && b && Math.abs(b.position.x - a.position.x - dx) < .01 && Math.abs(b.position.y - a.position.y - dy) < .01, 'EV4_CHILD_DID_NOT_FOLLOW_FRAME')
          }
          stateAssertion = 'PASS'
          await page.getByRole('button', { name: 'Undo Canvas change', exact: true }).click()
          await page.keyboard.press('Control+s')
          await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
          const restored = await snapshot(page, graph.projectId)
          assertReset(before.structure.structure, restored.structure.structure)
          frameUndo = 'PASS'
        }
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
        await page.keyboard.press('Control+s')
        await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
        cleanupStatus = 'COMPLETE'
      } catch (error) {
        errorDetail = { name: error.name, message: error.message, expected: error.EXPECTED_STATE ?? null, actual: error.ACTUAL_STATE ?? null, fieldDiff: error.FIELD_DIFF ?? null }
        cleanupStatus = 'FAILED'
      }
      const validity = errorDetail || !windowContract?.valid || !Number.isFinite(rawFps) ? 'INVALID' : 'VALID'
      return { ...(binding ? boundIdentity(binding) : {}), segmentId: segment.id, validity, stateAssertion, cleanupStatus, frameUndo, fps: validity === 'VALID' ? windowContract.fps : null,
        raw: { rawFps, frameIntervals: frames, actionObserved, viewportTransforms, windowContract, fixtureSha256: graph.fixtureSha256, errorDetail,
          before: before ? { nodes: before.renderedNodes, edges: before.renderedEdges, viewport: before.viewport } : null,
          after: after ? { nodes: after.renderedNodes, edges: after.renderedEdges, viewport: after.viewport } : null } }
    },
    async cleanupWorkload(workloadId) {
      if (active && active.workloadId !== workloadId) throw new Error('EV4_CLEANUP_IDENTITY_MISMATCH')
      await ownedClose()
    },
    cancel: ownedClose,
  }
}
