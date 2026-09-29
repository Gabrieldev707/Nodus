const { app, BrowserWindow } = require('electron')
app.on('child-process-gone', (_event, details) => process.stderr.write(`CHILD_PROCESS_GONE ${JSON.stringify(details)}\n`))
app.on('render-process-gone', (_event, _contents, details) => process.stderr.write(`RENDER_PROCESS_GONE ${JSON.stringify(details)}\n`))
app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
  window.webContents.on('did-fail-load', (_event, code, description) => process.stderr.write(`DID_FAIL_LOAD ${JSON.stringify({ code, description })}\n`))
  await window.loadURL('data:text/html,<title>EV12 minimal Electron</title><main>ready</main>')
  process.stdout.write(`${JSON.stringify({ event: 'DIAGNOSTIC_READY', title: window.getTitle(), versions: process.versions })}\n`)
  app.quit()
}).catch(error => {
  process.stderr.write(`MINIMAL_APP_ERROR ${error?.stack ?? String(error)}\n`)
  app.exit(1)
})
