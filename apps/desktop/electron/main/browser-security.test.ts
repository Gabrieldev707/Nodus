import { describe, expect, it } from 'vitest'

import { agentBrowserWindowOptions, browserRequestAllowed } from './browser-security.js'

describe('agent Browser Electron boundary', () => {
  it('rejects default/persistent partitions and grants no privileged preload or runtime', () => {
    for (const partition of ['', 'persist:user', 'default', 'nodus-browser-shared']) {
      expect(() => agentBrowserWindowOptions(partition)).toThrow('partition')
    }
    const options = agentBrowserWindowOptions('nodus-browser-10000000-0000-4000-8000-000000000001')
    expect(options.webPreferences).toMatchObject({ sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, webviewTag: false })
    expect(options.webPreferences?.preload).toBeUndefined()
  })

  it('independently rejects off-origin subrequests and non-web navigation', () => {
    const origins = ['http://127.0.0.1:4317']
    expect(browserRequestAllowed('http://127.0.0.1:4317/app.js', origins)).toBe(true)
    for (const url of ['http://127.0.0.1:4318', 'https://external.test', 'file:///C:/private', 'data:text/html,private', 'https://user:secret@external.test']) {
      expect(browserRequestAllowed(url, origins)).toBe(false)
    }
  })
})
