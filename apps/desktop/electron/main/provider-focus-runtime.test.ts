import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EventEmitter } from 'node:events'
import type { BrowserWindow } from 'electron'
import { ProviderFocusRuntime } from './provider-focus-runtime.js'

interface TestView {
  visible: boolean
  webContents: EventEmitter & { loadURL: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; isDestroyed(): boolean; close(): void }
}
const fixture = vi.hoisted(() => ({ views: [] as TestView[], nextLoad: undefined as ((view: TestView) => Promise<void>) | undefined }))
vi.mock('electron', async () => {
  const { EventEmitter } = await import('node:events')
  class TestContents extends EventEmitter {
    destroyed = false
    loadURL = vi.fn(async () => { await fixture.nextLoad?.(fixture.views.at(-1)!) })
    stop = vi.fn()
    isDestroyed() { return this.destroyed }
    close() { this.destroyed = true; this.emit('destroyed') }
    setWindowOpenHandler() { /* tested navigation does not create a window */ }
  }
  class View {
    visible = true
    webContents = new TestContents()
    constructor() { fixture.views.push(this) }
    setVisible(value: boolean) { this.visible = value }
    setBounds() { /* geometry validated by runtime */ }
  }
  const partition = { setPermissionRequestHandler: vi.fn(), setPermissionCheckHandler: vi.fn(), setDevicePermissionHandler: vi.fn(), setDisplayMediaRequestHandler: vi.fn(), on: vi.fn() }
  return { WebContentsView: View, session: { fromPartition: () => partition }, Menu: {} }
})
const window = { isDestroyed: () => false, getContentSize: () => [1000, 800], contentView: { addChildView: vi.fn(), removeChildView: vi.fn() } } as unknown as BrowserWindow
const bounds = { x: 10, y: 10, width: 600, height: 300 }
afterEach(() => { fixture.views.length = 0; fixture.nextLoad = undefined; vi.useRealTimers() })

describe('Provider sign-in load failures', () => {
  it('retains only category and code for private navigation failures and clears diagnostics on retry', async () => {
    const runtime = new ProviderFocusRuntime()
    runtime.connect('chatgpt'); await runtime.open('chatgpt', 'owner', window, bounds)
    fixture.views[0]!.webContents.emit('did-fail-load', {}, -202, 'private-description', 'https://auth.openai.com/private-path?private_code=do-not-retain', true)
    expect(runtime.snapshot('chatgpt').diagnostic).toEqual({ kind: 'CERTIFICATE_FAILURE', stage: 'AUTHENTICATION', code: -202 })
    expect(JSON.stringify(runtime.snapshot('chatgpt'))).not.toMatch(/private-description|private-path|private_code|do-not-retain/)
    expect(runtime.connect('chatgpt').diagnostic).toBeNull()
    runtime.shutdown()
  })
  it('drops human-confirmed auth when its surface is released, expired or restarted', async () => {
    const runtime = new ProviderFocusRuntime()
    runtime.connect('chatgpt'); await runtime.open('chatgpt', 'owner', window, bounds)
    runtime.confirmAuth('chatgpt', 'owner', 'USER_SIGNED_IN')
    expect(runtime.confirmAuth('chatgpt', 'owner', 'EXPIRE').authentication).toBe('UNKNOWN')
    runtime.release('owner')
    expect(runtime.snapshot('chatgpt').authentication).toBe('UNKNOWN')
    const restarted = new ProviderFocusRuntime()
    expect(restarted.snapshot('chatgpt').authentication).toBe('UNKNOWN')
    expect(() => restarted.confirmAuth('chatgpt', 'owner', 'USER_SIGNED_IN')).toThrow('owned')
    runtime.shutdown(); restarted.shutdown()
  })
  it('replaces a failed subsequent email navigation with a visible local fallback state', async () => {
    const runtime = new ProviderFocusRuntime()
    runtime.connect('chatgpt'); await runtime.open('chatgpt', 'owner', window, bounds)
    const view = fixture.views[0]!
    expect(runtime.snapshot('chatgpt').state).toBe('AUTH_IN_PROGRESS')
    view.webContents.emit('did-fail-load', {}, -105, 'not retained', 'https://auth.openai.com/synthetic', true)
    expect(runtime.snapshot('chatgpt')).toMatchObject({ state: 'ERROR', page: 'FAILED', authentication: 'UNKNOWN' })
    runtime.bounds('owner', bounds)
    expect(view.visible).toBe(false)
    expect(runtime.snapshot('chatgpt')).toMatchObject({ diagnostic: { kind: 'NETWORK_FAILURE', stage: 'AUTHENTICATION', code: -105 } })
    runtime.shutdown()
  })
  it('preserves the external-auth explanation when a denied OAuth redirect aborts loading', async () => {
    const prevented = vi.fn()
    fixture.nextLoad = async view => {
      view.webContents.emit('will-redirect', { url: 'https://accounts.google.com/synthetic', isMainFrame: true, preventDefault: prevented })
      throw new Error('ERR_ABORTED')
    }
    const runtime = new ProviderFocusRuntime()
    runtime.connect('chatgpt'); await runtime.open('chatgpt', 'owner', window, bounds)
    expect(prevented).toHaveBeenCalledOnce()
    expect(runtime.snapshot('chatgpt').state).toBe('EXTERNAL_AUTH_REQUIRED')
    expect(runtime.snapshot('chatgpt')).toMatchObject({ diagnostic: { kind: 'ORIGIN_BLOCKED', stage: 'IDENTITY_PROVIDER', code: null } })
    expect(fixture.views[0]!.visible).toBe(false)
    runtime.shutdown()
  })
  it('times out a later main-frame navigation without interpreting page content or retaining URLs', async () => {
    vi.useFakeTimers()
    const runtime = new ProviderFocusRuntime()
    runtime.connect('chatgpt'); await runtime.open('chatgpt', 'owner', window, bounds)
    const view = fixture.views[0]!
    view.webContents.emit('did-start-navigation', { isMainFrame: true, isSameDocument: false })
    await vi.advanceTimersByTimeAsync(30_001)
    expect(runtime.snapshot('chatgpt')).toMatchObject({ state: 'ERROR', page: 'FAILED' })
    expect(view.webContents.stop).toHaveBeenCalledOnce()
    expect(view.visible).toBe(false)
    runtime.shutdown()
  })
  it('requires the owned active surface for human sign-in confirmation', async () => {
    const runtime = new ProviderFocusRuntime()
    runtime.connect('chatgpt'); await runtime.open('chatgpt', 'owner', window, bounds)
    expect(() => runtime.confirmAuth('chatgpt', 'foreign', 'USER_SIGNED_IN')).toThrow('owned')
    expect(() => runtime.confirmAuth('claude', 'owner', 'USER_SIGNED_IN')).toThrow('owned')
    expect(runtime.confirmAuth('chatgpt', 'owner', 'USER_SIGNED_IN').authentication).toBe('USER_CONFIRMED')
    runtime.shutdown()
  })
})
