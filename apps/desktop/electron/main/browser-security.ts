import { isAllowedBrowserUrl } from '@nodus/domain'
import type { BrowserWindowConstructorOptions } from 'electron'

export function agentBrowserWindowOptions(partition: string): BrowserWindowConstructorOptions {
  if (!/^nodus-browser-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(partition)) {
    throw new Error('Agent Browser requires a unique nonpersistent partition')
  }
  return {
    title: 'Nodus Browser', width: 1100, height: 800, minWidth: 600, minHeight: 400,
    show: false, autoHideMenuBar: true, backgroundColor: '#ffffff',
    webPreferences: {
      partition, sandbox: true, contextIsolation: true, nodeIntegration: false,
      nodeIntegrationInSubFrames: false, nodeIntegrationInWorker: false, webviewTag: false,
      webSecurity: true, allowRunningInsecureContent: false, plugins: false,
      disableDialogs: true, safeDialogs: true, navigateOnDragDrop: false,
    },
  }
}

export const browserRequestAllowed = isAllowedBrowserUrl
