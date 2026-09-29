/* global document, getComputedStyle, process, requestAnimationFrame, URL, window */
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

import { assessPermissionContextLayout } from './ev12-ux-closure-001-oracle.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/ev12/final-certification/ux-closure-001-repair', `deterministic-renderer-${stamp}`)
const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
const expectedContext = {
  Project: '10000000-0000-4000-8000-000000000001',
  Session: '20000000-0000-4000-8000-000000000002',
  Node: '30000000-0000-4000-8000-000000000003',
  Run: '40000000-0000-4000-8000-000000000004',
}
const states = [
  { name: 'graphite-normal', theme: 'graphite', width: 1200, height: 900 },
  { name: 'graphite-720', theme: 'graphite', width: 720, height: 900 },
  { name: 'graphite-below-720', theme: 'graphite', width: 640, height: 900 },
  { name: 'pure-light-below-720', theme: 'light', width: 640, height: 900 },
  { name: 'true-black-below-720', theme: 'true-black', width: 640, height: 900 },
]

await mkdir(evidence, { recursive: true })
const server = await createServer({ root: desktop, logLevel: 'error', server: { host: '127.0.0.1', port: 0, strictPort: false } })
let browser
const observations = []
const captures = []
const pageErrors = []

const observe = async (card, state) => card.evaluate((element, metadata) => {
  const rectangle = node => {
    if (!node) return null
    const value = node.getBoundingClientRect()
    return { x: value.x, y: value.y, width: value.width, height: value.height, right: value.right, bottom: value.bottom }
  }
  const visible = node => {
    if (!node) return false
    const style = getComputedStyle(node)
    const value = node.getBoundingClientRect()
    return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && value.width > 0 && value.height > 0
  }
  const rowByLabel = label => [...element.querySelectorAll('dl div')].find(row => row.querySelector('dt')?.textContent?.trim() === label)
  const context = Object.fromEntries(['Project', 'Session', 'Node', 'Run'].map(label => {
    const row = rowByLabel(label)
    const value = row?.querySelector('dd')
    return [label, { visible: visible(row) && visible(value), text: value?.textContent?.trim() ?? '', box: rectangle(row) }]
  }))
  const button = label => [...element.querySelectorAll('button')].find(candidate => candidate.textContent?.trim() === label)
  const deny = button('Deny once')
  const allow = button('Allow once')
  const projectRow = rowByLabel('Project')
  const projectValue = projectRow?.querySelector('dd')
  const action = element.querySelector('header strong')
  const contextBlock = element.querySelector('dl')
  return {
    state: metadata.name,
    theme: document.documentElement.dataset.theme,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    card: { visible: visible(element), box: rectangle(element), clientWidth: element.clientWidth, scrollWidth: element.scrollWidth },
    requestingEntity: { visible: visible(projectRow) && visible(projectValue), text: projectValue?.textContent?.trim() ?? '' },
    permissionAction: { visible: visible(action), text: action?.textContent?.trim() ?? '' },
    contextBlock: { visible: visible(contextBlock), box: rectangle(contextBlock), display: contextBlock ? getComputedStyle(contextBlock).display : null, visibility: contextBlock ? getComputedStyle(contextBlock).visibility : null },
    context,
    expectedContext: metadata.expectedContext,
    actions: {
      deny: { visible: visible(deny), enabled: Boolean(deny && !deny.disabled), box: rectangle(deny) },
      allow: { visible: visible(allow), enabled: Boolean(allow && !allow.disabled), box: rectangle(allow) },
    },
  }
}, { ...state, expectedContext })

try {
  await server.listen()
  const baseUrl = server.resolvedUrls?.local[0]
  if (!baseUrl) throw new Error('Vite did not expose a local deterministic-renderer URL')
  browser = await chromium.launch({ executablePath, headless: true })
  const page = await browser.newPage({ viewport: { width: states[0].width, height: states[0].height } })
  page.on('pageerror', error => pageErrors.push(error.message))
  await page.goto(new URL('scripts/fixtures/ev12-ux-closure-001-renderer.html', baseUrl).href)
  const card = page.locator('.permission-card').filter({ hasText: 'Authorize controlled UX validation' })
  await card.waitFor()

  for (const state of states) {
    await page.setViewportSize({ width: state.width, height: state.height })
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme }, state.theme)
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    const observation = await observe(card, state)
    observations.push({ ...observation, assessment: assessPermissionContextLayout(observation) })
    const capture = join(evidence, `${state.name}.png`)
    await page.screenshot({ path: capture })
    captures.push(capture)
  }

  const failures = observations.flatMap(observation => observation.assessment.failures.map(failure => `${observation.state}:${failure}`))
  if (pageErrors.length) failures.push(...pageErrors.map(error => `PAGE_ERROR:${error}`))
  const result = {
    status: failures.length ? 'FAIL' : 'PASS',
    evidenceType: 'DETERMINISTIC_RENDERER_EVIDENCE',
    finding: 'EV12-UX-CLOSURE-001',
    renderer: { engine: 'system Chrome via Playwright', executablePath, productionComponent: 'PermissionCenter', productionStyles: ['styles.css', 'navigation.css', 'permissions.css'], preloadBoundary: 'deterministic local adapter only' },
    expectedContext,
    observations,
    captures,
    pageErrors,
    failures,
  }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: result.status, evidence, observations: observations.length, captures: captures.length, failures }, null, 2)}\n`)
  if (failures.length) process.exitCode = 1
} catch (error) {
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'HARNESS_INVALID', evidenceType: 'DETERMINISTIC_RENDERER_EVIDENCE', finding: 'EV12-UX-CLOSURE-001', observations, captures, pageErrors, error: String(error), stack: error?.stack }, null, 2)}\n`)
  throw error
} finally {
  await browser?.close()
  await server.close()
}
