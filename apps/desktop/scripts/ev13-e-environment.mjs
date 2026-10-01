/* global document, devicePixelRatio, process */
import { chromium } from 'playwright'

const browser = await chromium.launch({
  headless: false,
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
  await page.goto('about:blank')
  await page.bringToFront()
  const state = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl')
    const debug = gl?.getExtension('WEBGL_debug_renderer_info')
    return {
      visibility: document.visibilityState,
      focus: document.hasFocus(),
      dpr: devicePixelRatio,
      renderer: gl && debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null,
    }
  })
  process.stdout.write(`${JSON.stringify({ browser: browser.version(), ...state })}\n`)
} finally {
  await browser.close()
}
