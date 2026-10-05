import { describe, expect, it } from 'vitest'

import {
  createMainWindowOptions,
  isAllowedNavigation,
  rejectWindowOpen,
} from './window-options.js'

describe('Electron privileged boundary', () => {
  it('keeps Node and renderer capabilities isolated', () => {
    const options = createMainWindowOptions('C:/safe/preload.js')

    expect(options.backgroundColor).toBe('#181818')
    expect(options.webPreferences).toMatchObject({
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      preload: 'C:/safe/preload.js',
    })
  })

  it('preserves native controls with platform-appropriate chrome', () => {
    expect(createMainWindowOptions('preload', 'win32')).toMatchObject({ titleBarStyle: 'hidden', titleBarOverlay: { height: 36 } })
    expect(createMainWindowOptions('preload', 'darwin').titleBarStyle).toBe('hiddenInset')
    expect(createMainWindowOptions('preload', 'linux').titleBarStyle).toBe('default')
  })

  it('does not permit renderer-created windows', () => {
    expect(rejectWindowOpen()).toEqual({ action: 'deny' })
  })

  it('allows only the configured application origin to navigate', () => {
    expect(isAllowedNavigation('http://127.0.0.1:5173/project', 'http://127.0.0.1:5173')).toBe(
      true,
    )
    expect(isAllowedNavigation('https://example.com', 'http://127.0.0.1:5173')).toBe(false)
    expect(isAllowedNavigation('file:///C:/Nodus/dist/index.html', 'file:///C:/Nodus/dist/index.html')).toBe(true)
  })

  it('rejects malformed navigation targets', () => {
    expect(isAllowedNavigation('not a url', 'http://127.0.0.1:5173')).toBe(false)
  })
  it('rejects other local documents and UNC hosts in the privileged renderer', () => {
    const entry = 'file:///C:/Nodus/dist/index.html'
    expect(isAllowedNavigation(entry + '?locale=pt#workspace', entry)).toBe(true)
    for (const target of ['file:///C:/private/credential.txt', 'file://server/share/index.html', 'file:///C:/Nodus/dist/other.html', 'file://', 'https://example.com']) expect(isAllowedNavigation(target, entry)).toBe(false)
  })
})
