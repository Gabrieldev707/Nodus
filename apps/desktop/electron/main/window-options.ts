import type {
  BrowserWindowConstructorOptions,
  WindowOpenHandlerResponse,
} from 'electron'
import { themePalettes, windowChromeHeight } from '../shared/theme-palette.js'

export function createMainWindowOptions(preloadPath: string, platform: NodeJS.Platform = process.platform): BrowserWindowConstructorOptions {
  return {
    width: 1440,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: themePalettes.graphite.background,
    titleBarStyle: platform === 'darwin' ? 'hiddenInset' : platform === 'win32' ? 'hidden' : 'default',
    ...(platform === 'win32' ? { titleBarOverlay: { color: themePalettes.graphite.surface, symbolColor: themePalettes.graphite.text, height: windowChromeHeight } } : {}),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      preload: preloadPath,
    },
  }
}

export function rejectWindowOpen(): WindowOpenHandlerResponse {
  return { action: 'deny' }
}

export function isAllowedNavigation(target: string, applicationOrigin: string): boolean {
  try {
    const targetUrl = new URL(target)

    if (applicationOrigin.startsWith('file:')) {
      const entry = new URL(applicationOrigin)
      return targetUrl.protocol === 'file:' && !targetUrl.host && !entry.host && targetUrl.pathname === entry.pathname
    }

    return targetUrl.origin === new URL(applicationOrigin).origin
  } catch {
    return false
  }
}
