/* global queueMicrotask */
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import {
  createEv12CdpLaunchSpec,
  createProcessExitObserver,
  requestObservedShutdown,
} from './ev12-cdp-launch.mjs'

function fakeChild() {
  const child = new EventEmitter()
  child.exitCode = null
  child.signalCode = null
  child.killCalls = 0
  child.kill = () => { child.killCalls += 1; child.signalCode = 'SIGTERM'; queueMicrotask(() => child.emit('exit', null, 'SIGTERM')); return true }
  return child
}

test('attaches only renderer CDP while preserving product GPU defaults', () => {
  const spec = createEv12CdpLaunchSpec({ executablePath: 'electron.exe', args: ['desktop', '--user-data-dir=profile'], cwd: 'fixture', env: {} })
  assert.deepEqual(spec.args, ['--remote-debugging-port=0', 'desktop', '--user-data-dir=profile'])
  assert.equal(spec.instrumentation, 'RENDERER_CDP_ONLY')
  assert.equal(spec.gpuMode, 'PRODUCT_DEFAULT')
  assert.equal(spec.args.some(value => /--inspect|--disable-(?:gpu|gpu-compositing|software-rasterizer)/u.test(value)), false)
})

test('exit observer records an authoritative normal exit code zero event', async () => {
  const child = fakeChild()
  const observer = createProcessExitObserver(child)
  child.exitCode = 0
  child.emit('exit', 0, null)
  const result = await observer.wait(20)
  assert.equal(typeof result.exitObservedAt, 'string')
  assert.deepEqual({ ...result, exitObservedAt: 'RECORDED' }, {
    processExitEventObserved: true,
    exitCodeObserved: true,
    exitCode: 0,
    exitSignalObserved: false,
    signalCode: null,
    exitObservedAt: 'RECORDED',
    observationTimedOut: false,
  })
})

test('exit observer preserves non-zero and signal-only exits without calling them clean', async () => {
  const nonzero = fakeChild()
  const nonzeroObserver = createProcessExitObserver(nonzero)
  nonzero.exitCode = 7
  nonzero.emit('exit', 7, null)
  assert.equal((await nonzeroObserver.wait(20)).exitCode, 7)

  const signalOnly = fakeChild()
  const signalObserver = createProcessExitObserver(signalOnly)
  signalOnly.signalCode = 'SIGTERM'
  signalOnly.emit('exit', null, 'SIGTERM')
  const signalResult = await signalObserver.wait(20)
  assert.equal(signalResult.processExitEventObserved, true)
  assert.equal(signalResult.exitCodeObserved, false)
  assert.equal(signalResult.exitCode, null)
  assert.equal(signalResult.exitSignalObserved, true)
  assert.equal(signalResult.signalCode, 'SIGTERM')
})

test('READY shutdown requests window close and proves clean only after observed exit code zero', async () => {
  const child = fakeChild()
  const observer = createProcessExitObserver(child)
  const order = []
  const result = await requestObservedShutdown({
    child,
    exitObserver: observer,
    page: { isClosed: () => false, close: async () => { order.push('SHUTDOWN_REQUESTED'); child.exitCode = 0; child.emit('exit', 0, null) } },
    browser: { close: async () => { order.push('BROWSER_CLEANUP') } },
    timeoutMs: 20,
  })
  assert.deepEqual(order, ['SHUTDOWN_REQUESTED', 'BROWSER_CLEANUP'])
  assert.equal(result.shutdownRequested, true)
  assert.equal(result.processExitEventObserved, true)
  assert.equal(result.exitCodeObserved, true)
  assert.equal(result.exitCode, 0)
  assert.equal(result.forcedTermination, false)
  assert.equal(result.cleanShutdownProven, true)
  assert.equal(result.cleanupComplete, true)
})

test('exit observed before the shutdown request cannot prove requested clean shutdown', async () => {
  const child = fakeChild()
  const observer = createProcessExitObserver(child)
  child.exitCode = 0
  child.emit('exit', 0, null)
  const result = await requestObservedShutdown({
    child,
    exitObserver: observer,
    page: { isClosed: () => false, close: async () => undefined },
    browser: { close: async () => undefined },
    timeoutMs: 20,
  })
  assert.equal(result.exitObservedBeforeShutdownRequest, true)
  assert.equal(result.cleanShutdownProven, false)
})

test('an already closed page is not reported as a shutdown request', async () => {
  const child = fakeChild()
  const observer = createProcessExitObserver(child)
  child.exitCode = 0
  child.emit('exit', 0, null)
  const result = await requestObservedShutdown({
    child,
    exitObserver: observer,
    page: { isClosed: () => true, close: async () => assert.fail('must not close twice') },
    browser: { close: async () => undefined },
    timeoutMs: 20,
  })
  assert.equal(result.shutdownRequested, false)
  assert.equal(result.cleanShutdownProven, false)
})

test('exit observation timeout forces cleanup and never proves clean shutdown', async () => {
  const child = fakeChild()
  const result = await requestObservedShutdown({
    child,
    exitObserver: createProcessExitObserver(child),
    page: { isClosed: () => false, close: async () => undefined },
    browser: { close: async () => undefined },
    timeoutMs: 5,
  })
  assert.equal(result.observationTimedOut, true)
  assert.equal(result.forcedTermination, true)
  assert.equal(child.killCalls, 1)
  assert.equal(result.processExitEventObserved, true)
  assert.equal(result.exitCodeObserved, false)
  assert.equal(result.cleanShutdownProven, false)
})
