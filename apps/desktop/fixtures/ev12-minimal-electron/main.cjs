/* eslint-disable @typescript-eslint/no-require-imports */
/* global __dirname, process, require */
process.stdout.write(`${JSON.stringify({ event: 'EV12_MINIMAL_MAIN_CJS_EXECUTED' })}\n`)
const { app, BrowserWindow } = require('electron')
const path = require('node:path')

app.on('child-process-gone', (_event, details) => {
  process.stderr.write(`${JSON.stringify({ event: 'CHILD_PROCESS_GONE', ...details })}\n`)
})

app.whenReady().then(async () => {
  const window = new BrowserWindow({
    width: 640,
    height: 480,
    show: false,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  })
  await window.loadFile(path.join(__dirname, 'index.html'))
  process.stdout.write(`${JSON.stringify({ event: 'EV12_MINIMAL_ELECTRON_READY' })}\n`)
  const gpuFeatureStatus = app.getGPUFeatureStatus()
  process.stdout.write(`${JSON.stringify({ event: 'EV12_MINIMAL_GPU_FEATURE_STATUS', gpuFeatureStatus })}\n`)
})

app.on('window-all-closed', () => app.quit())
