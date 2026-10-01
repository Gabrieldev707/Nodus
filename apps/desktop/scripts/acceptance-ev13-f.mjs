/* global window, document, innerWidth, requestAnimationFrame, getComputedStyle, process */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { URL } from 'node:url'
import { Script } from 'node:vm'
import { chromium } from 'playwright'

const desktop = resolve(import.meta.dirname, '..')
const repository = resolve(desktop, '../..')
const output = resolve(repository, 'docs/evidence/ev13/f')
await mkdir(output, { recursive: true })
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')
const sourceNames = [
  'capture-pre-ev13-execution-connections.mjs',
  'acceptance-ev13-a.mjs',
  'acceptance-ev13-c.mjs',
  'acceptance-ev13-d.mjs',
]
const fixtureSources = await Promise.all(
  sourceNames.map(async (name) =>
    (await readFile(join(desktop, 'scripts', name), 'utf8')).replaceAll('\r\n', '\n'),
  ),
)
const extractInitializer = (source, end) => {
  const start = 'await context.addInitScript(() => {'
  assert(source.includes(start) && source.includes(end), 'Accepted fixture initializer boundary')
  const from = source.lastIndexOf(start) + start.length
  return `(() => {${source.slice(from, source.indexOf(end, from))}\n})()`
}
const initializers = [
  extractInitializer(fixtureSources[0], '\n})\n\nconst page'),
  extractInitializer(fixtureSources[1], '\n})\nconst page'),
  extractInitializer(fixtureSources[2], '\n})\nconst page'),
  extractInitializer(fixtureSources[3], '\n})\nconst page'),
]
for (const source of initializers) new Script(source)

const server = createServer(async (request, response) => {
  try {
    const base = resolve(desktop, 'dist')
    const url = new URL(request.url, 'http://127.0.0.1')
    const path = resolve(base, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    assert(path.startsWith(base + '/') || path.startsWith(base + '\\'))
    response.setHeader(
      'Content-Type',
      {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2',
      }[extname(path)] ?? 'application/octet-stream',
    )
    response.end(await readFile(path))
  } catch {
    response.statusCode = 404
    response.end('Not found')
  }
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
})
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  colorScheme: 'dark',
})
for (const source of initializers) await context.addInitScript({ content: source })
await context.addInitScript(() => {
  const api = window.nodus
  window.__ev13F = { browserMutations: 0, navigationCommands: [], structures: [] }
  for (const key of ['create', 'navigate', 'reload']) {
    const original = api.browser[key]
    api.browser[key] = async (...args) => {
      window.__ev13F.browserMutations++
      return original(...args)
    }
  }
  const navigationCommand = api.navigation.command
  api.navigation.command = async (input) => {
    window.__ev13F.navigationCommands.push(input)
    const value = await navigationCommand(input)
    if (input.type === 'PREFERENCES') value.preferences = { ...value.preferences, ...input.patch }
    return value
  }
  const commitStructure = api.canvasStructure.commit
  api.canvasStructure.commit = async (input) => {
    window.__ev13F.structures.push(input.structure)
    return commitStructure(input)
  }
  const name = 'Nodus EV13 Review'
  const listProjects = api.canvas.listProjects
  const openProject = api.canvas.openProject
  api.canvas.listProjects = async (...args) =>
    (await listProjects(...args)).map((project) => ({ ...project, name }))
  api.canvas.openProject = async (...args) => ({ ...(await openProject(...args)), name })
  const environmentSnapshot = api.environment.snapshot
  api.environment.snapshot = async (...args) => {
    const snapshot = await environmentSnapshot(...args)
    return {
      ...snapshot,
      project: { ...snapshot.project, name },
      git: { ...snapshot.git, revision: '5c29f719f287c4923efbf5b5c354b88cca37e867' },
    }
  }
})
await context.route('**/*', (route) =>
  route.request().url().startsWith(`http://127.0.0.1:${server.address().port}/`)
    ? route.continue()
    : route.abort(),
)
const page = await context.newPage()
page.setDefaultTimeout(9000)
const checks = [],
  screenshots = [],
  pageErrors = []
page.on('pageerror', (error) => pageErrors.push(error.message))
const settle = () =>
  page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
const check = async (name, action) => {
  try {
    await action()
    checks.push({ name, status: 'PASS' })
  } catch (error) {
    checks.push({ name, status: 'FAIL', error: error.message })
    process.stdout.write(`FAIL ${name}: ${error.message}\n`)
  }
}
const capture = async (name) => {
  assert(!screenshots.includes(`${name}.png`), `Duplicate screenshot: ${name}`)
  await settle()
  await page.screenshot({ path: join(output, `${name}.png`) })
  screenshots.push(`${name}.png`)
}
const inViewport = async (locator, label) => {
  const box = await locator.boundingBox()
  const viewport = page.viewportSize()
  assert(
    box &&
      box.width > 0 &&
      box.height > 0 &&
      box.x >= -1 &&
      box.y >= -1 &&
      box.x + box.width <= viewport.width + 1 &&
      box.y + box.height <= viewport.height + 1,
    `${label} offscreen`,
  )
}
const noGlobalOverflow = () =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
const sidebar = () => page.getByRole('complementary', { name: 'Workspace navigation' })
const themes = { Graphite: 'graphite', 'Pure Light': 'light', 'True Black': 'true-black' }
const load = async (width = 1280, theme = 'Graphite', scenario = 'content') => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`http://127.0.0.1:${server.address().port}/?scenario=${scenario}`, {
    waitUntil: 'networkidle',
  })
  await page.locator('.canvas-node').first().waitFor()
  if ((await page.evaluate(() => document.documentElement.dataset.theme)) !== themes[theme]) {
    await page.keyboard.press('Control+,')
    const appearance = page.getByRole('dialog', { name: 'Appearance', exact: true })
    if (theme !== 'Pure Light')
      await appearance.getByRole('button', { name: 'Dark', exact: true }).click()
    await appearance.getByRole('button', { name: theme, exact: true }).click()
    await page.waitForFunction(
      (expected) => document.documentElement.dataset.theme === expected,
      themes[theme],
    )
    await page.keyboard.press('Escape')
  }
  await settle()
}
const focus = async (title) => {
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const node = page.getByRole('article', { name: `${title} node`, exact: true }).locator('..')
  await node.focus()
  await node.press('Enter')
  await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
  await page.locator('.canvas-inspector').waitFor({ state: 'detached' })
  await settle()
  const origin = page.getByRole('button', { name: 'Focus', exact: true })
  await origin.focus()
  await origin.press('Enter')
  const surface = page.locator('.focus-mode')
  await surface.waitFor()
  await surface.evaluate((el) =>
    Promise.all(el.getAnimations().map((animation) => animation.finished)),
  )
  await settle()
  return { surface, origin }
}
const leaveFocus = async ({ surface, origin }) => {
  await surface.getByRole('button', { name: 'Back to Canvas', exact: true }).click()
  await surface.waitFor({ state: 'detached' })
  assert.equal(
    await origin.evaluate((el) => el === document.activeElement),
    true,
    'Focus returns to connected origin',
  )
}
const command = async (title) => {
  await page.keyboard.press('Control+k')
  await page
    .getByRole('combobox', { name: 'Search commands, projects and sessions', exact: true })
    .fill(title)
  await page.getByRole('option').first().press('Enter')
}
const containTabs = async (surface) => {
  for (let index = 0; index < 12; index++) {
    await page.keyboard.press('Tab')
    if (!(await surface.evaluate((el) => el.contains(document.activeElement)))) {
      assert.equal(
        await page.evaluate(() => document.activeElement === document.body),
        true,
        'Only native browser chrome may receive the cycle boundary',
      )
      await page.keyboard.press('Tab')
      assert.equal(await surface.evaluate((el) => el.contains(document.activeElement)), true)
    }
  }
}

try {
  for (const width of [1600, 1280, 1024, 900, 720, 640])
    await check(`Shell/Canvas ${width}`, async () => {
      await load(width)
      assert.equal(await noGlobalOverflow(), true, 'No global horizontal overflow')
      assert.equal(await page.locator('.canvas-node').count(), 6, 'All six node types present')
      await inViewport(page.getByRole('button', { name: 'Fit Canvas' }), 'Canvas Fit control')
      const canvas = await page.locator('.canvas-workspace').boundingBox()
      assert(canvas && canvas.width >= (width === 640 ? 560 : 560), 'Practical Canvas width')
      await capture(`canvas-${width}-graphite`)
    })
  for (const width of [1280, 900, 640])
    await check(`Inspector ${width}`, async () => {
      await load(width)
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
      const inspector = page.locator('.canvas-inspector')
      await inspector.waitFor()
      await inViewport(
        inspector.getByRole('button', { name: 'Close inspector' }),
        'Inspector close',
      )
      assert.equal(await noGlobalOverflow(), true)
      if (width >= 1024) {
        const canvas = await page.locator('.canvas-workspace').boundingBox()
        assert(canvas && canvas.width >= 560, 'Docked Canvas minimum')
      } else {
        assert.equal(
          await inspector.getAttribute('aria-modal'),
          'true',
          'Narrow Inspector owns modal focus',
        )
        await page.keyboard.press('Escape')
        await inspector.waitFor({ state: 'detached' })
        await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
        await inspector.waitFor()
      }
      await capture(`inspector-${width}-graphite`)
    })
  for (const [title, kind] of [
    ['Conversation', 'conversation'],
    ['Changed Files', 'files'],
    ['Browser', 'browser'],
    ['Implementation Brief', 'note'],
  ]) {
    for (const width of [1280, 640])
      await check(`${kind} Focus ${width}`, async () => {
        await load(width)
        const item = await focus(title)
        await inViewport(
          item.surface.getByRole('button', { name: 'Back to Canvas', exact: true }),
          'Focus exit',
        )
        assert.equal(await noGlobalOverflow(), true)
        if (kind === 'conversation') {
          assert.equal(
            await item.surface
              .getByText('Local selected excerpt · not live provider history')
              .count(),
            1,
          )
          await item.surface.getByRole('tab', { name: 'Sources', exact: true }).click()
          assert.equal(
            await item.surface.getByRole('region', { name: 'Project Sources' }).count(),
            1,
          )
          await item.surface.getByRole('tab', { name: 'Handoffs', exact: true }).click()
          assert.equal(
            await item.surface.getByRole('region', { name: 'Context Handoff' }).count(),
            1,
          )
          await item.surface.getByRole('tab', { name: 'Conversation', exact: true }).click()
        }
        if (kind === 'files') {
          const tree = item.surface.getByRole('navigation', { name: 'Workspace files' })
          await tree.getByRole('button', { name: /RunWorkspace.tsx/ }).click()
          assert.equal(await item.surface.getByRole('region', { name: 'Selected file' }).count(), 1)
        }
        if (kind === 'browser') {
          const observation = item.surface.getByRole('region', { name: 'Page observation' })
          assert(
            (await observation.boundingBox())?.height >= 300,
            'Observed page content remains primary',
          )
        }
        if (kind === 'note') {
          const editor = item.surface.getByRole('textbox', { name: 'Note Markdown' })
          assert((await editor.boundingBox())?.height >= 350, 'Note working area remains practical')
          if (width === 1280) {
            await capture(`focus-${kind}-${width}-graphite`)
            await editor.fill('# Unsaved EV13-F draft')
            await leaveFocus(item)
            const again = await focus(title)
            assert.equal(
              await again.surface.getByRole('textbox', { name: 'Note Markdown' }).inputValue(),
              '# Unsaved EV13-F draft',
            )
            await leaveFocus(again)
            return
          }
        }
        await capture(`focus-${kind}-${width}-graphite`)
        await leaveFocus(item)
      })
  }
  for (const [name, action] of [
    ['palette', async () => page.keyboard.press('Control+k')],
    [
      'settings',
      async () => sidebar().getByRole('button', { name: 'Settings', exact: true }).click(),
    ],
    [
      'permission',
      async () => sidebar().getByRole('button', { name: 'Permission Center', exact: true }).click(),
    ],
    [
      'notifications',
      async () =>
        sidebar()
          .getByRole('button', { name: /^Notifications/ })
          .click(),
    ],
    ['usage', async () => sidebar().getByRole('button', { name: 'Usage', exact: true }).click()],
    [
      'environment',
      async () => page.getByRole('button', { name: 'Project environment', exact: true }).click(),
    ],
  ])
    await check(`${name} surface`, async () => {
      await load(1280, 'Graphite', 'content-populated')
      await action()
      if (name === 'settings')
        await page
          .getByRole('dialog', { name: 'Appearance', exact: true })
          .evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)))
      assert.equal(await noGlobalOverflow(), true)
      await capture(`${name}-1280-graphite`)
    })
  for (const tab of ['Processes', 'Activity'])
    await check(`Environment ${tab}`, async () => {
      await load(1280)
      await page.getByRole('button', { name: 'Project environment', exact: true }).click()
      await page.getByRole('tab', { name: tab }).click()
      await capture(`environment-${tab.toLowerCase()}-1280-graphite`)
    })
  for (const theme of ['Pure Light', 'True Black'])
    for (const [name, action] of [
      ['canvas', async () => {}],
      [
        'focus',
        async () => {
          await focus('Conversation')
        },
      ],
      ['dialog', async () => page.keyboard.press('Control+k')],
    ])
      await check(`${theme} ${name}`, async () => {
        await load(name === 'canvas' ? 1024 : 720, theme)
        await action()
        assert.equal(await noGlobalOverflow(), true)
        await capture(
          `${name}-${name === 'canvas' ? 1024 : 720}-${theme.toLowerCase().replaceAll(' ', '-')}`,
        )
      })
  await check('Execute With / Run result fixture', async () => {
    await load(1280)
    await page.keyboard.press('Control+k')
    await page.getByPlaceholder(/search/i).fill('Execute with')
    await page.getByText('Execute with...', { exact: true }).click()
    await page.getByLabel('Instruction').fill('Review deterministic EV13-F regression fixture.')
    for (const name of [/Codex OpenAI/, /Claude Code Anthropic/, /API Configure provider/])
      assert.equal(await page.getByRole('button', { name }).count(), 1)
    await capture('execute-with-1280-graphite')
    await page.getByRole('button', { name: /API Configure provider/ }).click()
    assert.equal(
      await page.getByRole('button', { name: /Run with API/ }).isDisabled(),
      true,
      'Unconfigured API cannot fake execution',
    )
    await page.getByRole('button', { name: /Codex OpenAI/ }).click()
    await page.getByRole('button', { name: 'Run with Codex' }).click()
    const run = page.getByRole('complementary', { name: 'Run workspace' })
    await run.waitFor()
    await capture('run-1280-graphite')
    await page.evaluate(() => {
      window.__captureState.runStatus = 'FAILED'
    })
    await run.locator('.run-workspace__primary[data-state=FAILED]').waitFor()
    await run.getByText('Adapter process terminated unexpectedly', { exact: true }).waitFor()
    await capture('run-failed-1280-graphite')
    await page.getByText('Details', { exact: true }).click()
    await capture('run-failed-details-1280-graphite')
    await page.evaluate(() => {
      window.__captureState.runStatus = 'COMPLETED'
    })
    await run.locator('.run-workspace__primary[data-state=COMPLETED]').waitFor()
    await capture('run-success-1280-graphite')
    await run.getByRole('button', { name: 'View Changes' }).click()
    await run.getByText('Deterministic Diff', { exact: true }).waitFor()
    await capture('run-diff-1280-graphite')
    await page.getByRole('button', { name: 'Close Run workspace' }).click()
    assert.equal(await page.locator('.canvas-node').count(), 6)
  })
  await check('Quick Look and return', async () => {
    await load(1280)
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
    await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
    const origin = page.getByRole('button', { name: 'Quick Look', exact: true })
    await origin.focus()
    await origin.press('Enter')
    const dialog = page.getByRole('dialog', { name: /Quick Look/ })
    await dialog.waitFor()
    await capture('quick-look-1280-graphite')
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached' })
    assert.equal(await origin.evaluate((el) => el === document.activeElement), true)
  })
  await check('Operational states', async () => {
    await load(1440, 'Graphite', 'states')
    const states = await page.locator('.canvas-node .ui-status').evaluateAll((elements) =>
      elements.map((el) => ({
        text: el.textContent.trim(),
        tone: el.dataset.tone,
        mark: Boolean(el.querySelector('.ui-status__mark')),
      })),
    )
    for (const tone of ['running', 'waiting', 'blocked', 'failed'])
      assert(
        states.some((item) => item.tone === tone && item.text && item.mark),
        `Visible non-color status ${tone}`,
      )
    await capture('canvas-1440-operational-states')
  })
  await check('Keyboard palette, disabled command and roving tabs', async () => {
    await load()
    const trigger = page
      .locator('.project-header')
      .getByRole('button', { name: 'Commands', exact: true })
    await trigger.focus()
    await trigger.press('Enter')
    const input = page.getByRole('combobox')
    await input.press('ArrowDown')
    const active = await input.getAttribute('aria-activedescendant')
    assert(active)
    assert.equal(await page.locator(`[id="${active}"]`).getAttribute('aria-selected'), 'true')
    await input.fill('Remove selected visual items')
    assert.equal(await page.getByRole('option').first().isDisabled(), true)
    await input.press('Enter')
    assert.equal(await input.isVisible(), true)
    await input.press('Escape')
    assert.equal(await trigger.evaluate((el) => el === document.activeElement), true)
    await page.getByRole('button', { name: 'Project environment', exact: true }).press('Enter')
    const tabs = page.getByRole('tablist', { name: 'Project environment sections' })
    const overview = tabs.getByRole('tab', { name: 'Overview' })
    await overview.focus()
    await overview.press('ArrowRight')
    const processes = tabs.getByRole('tab', { name: /^Processes/ })
    assert.equal(await processes.getAttribute('aria-selected'), 'true')
    assert.equal(
      await page.getByRole('tabpanel').getAttribute('aria-labelledby'),
      await processes.getAttribute('id'),
    )
  })
  await check('Three-theme two-density focus and reduced motion', async () => {
    for (const theme of ['Graphite', 'Pure Light', 'True Black'])
      for (const density of ['Comfortable', 'Compact']) {
        await load(1280, theme)
        await page.keyboard.press('Control+,')
        const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true })
        await dialog.getByRole('button', { name: density, exact: true }).press('Enter')
        await dialog.evaluate((el) =>
          Promise.all(el.getAnimations().map((animation) => animation.finished)),
        )
        const close = dialog.getByRole('button', { name: 'Close appearance', exact: true })
        await close.focus()
        await close.press('Tab')
        await page.keyboard.press('Shift+Tab')
        const state = await close.evaluate((el) => ({
          visible: el.matches(':focus-visible'),
          width: getComputedStyle(el).outlineWidth,
        }))
        assert(state.visible && parseFloat(state.width) >= 2)
        const box = await close.boundingBox()
        assert(box.width >= 40 && box.height >= 40)
        await containTabs(dialog)
        await page.keyboard.press('Escape')
      }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await load()
    await page.keyboard.press('Control+,')
    const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true })
    assert.equal(await dialog.evaluate((el) => getComputedStyle(el).animationName), 'none')
    assert.equal(
      await dialog
        .getByRole('button')
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration),
      '0s',
    )
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  })
  await check('200 percent bounded renderer reflow', async () => {
    const cdp = await context.newCDPSession(page)
    try {
      for (const width of [1280, 900, 640]) {
        await load(width)
        await page.setViewportSize({ width: width / 2, height: 450 })
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width: width / 2,
          height: 450,
          deviceScaleFactor: 2,
          mobile: false,
        })
        await page.keyboard.press('Control+,')
        await inViewport(
          page.getByRole('button', { name: 'Close appearance', exact: true }),
          'Scaled Appearance close',
        )
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Edit', exact: true }).press('Enter')
        const node = page.locator('.react-flow__node').first()
        await node.focus()
        await node.press('Enter')
        const inspector = page.getByRole('dialog', { name: 'Contextual Inspector', exact: true })
        await inspector.waitFor()
        await inViewport(
          inspector.getByRole('button', { name: 'Close inspector', exact: true }),
          'Scaled Inspector close',
        )
        await inspector.getByRole('button', { name: 'Close inspector', exact: true }).press('Enter')
        await page.getByRole('button', { name: 'Focus', exact: true }).press('Enter')
        const surface = page.locator('.focus-mode')
        await surface.waitFor()
        await surface.evaluate((el) =>
          Promise.all(el.getAnimations().map((animation) => animation.finished)),
        )
        await inViewport(
          surface.getByRole('button', { name: 'Back to Canvas', exact: true }),
          'Scaled Focus back',
        )
        await surface.getByRole('button', { name: 'Back to Canvas', exact: true }).press('Enter')
      }
    } finally {
      await cdp.send('Emulation.clearDeviceMetricsOverride')
      await cdp.detach()
    }
  })
  await check('Continuous renderer product loop and bounded continuity', async () => {
    await load(1280, 'Graphite', 'content-populated')
    await page.getByRole('button', { name: 'Edit', exact: true }).press('Enter')
    await page.getByRole('button', { name: 'Add note node', exact: true }).press('Enter')
    await page.waitForFunction(() => document.querySelectorAll('.canvas-node').length === 7)
    await page.getByRole('button', { name: 'Undo Canvas change', exact: true }).press('Enter')
    await page.waitForFunction(() => document.querySelectorAll('.canvas-node').length === 6)
    await page.getByRole('button', { name: 'Redo Canvas change', exact: true }).press('Enter')
    await page.waitForFunction(() => document.querySelectorAll('.canvas-node').length === 7)
    await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
    await page.getByRole('button', { name: 'Close inspector', exact: true }).press('Enter')
    const note = await focus('Implementation Brief')
    await note.surface
      .getByRole('textbox', { name: 'Note Markdown' })
      .fill('# EV13-F continuity draft')
    await note.surface.getByText('Sources and Handoff', { exact: true }).click()
    assert.equal(await note.surface.getByRole('region', { name: 'Project Sources' }).count(), 1)
    await leaveFocus(note)
    await command('Execute with')
    await page.getByLabel('Instruction').fill('Offline integrated loop; no provider dispatch')
    await page.getByRole('button', { name: 'Run with Codex', exact: true }).press('Enter')
    const run = page.getByRole('complementary', { name: 'Run workspace' })
    await run.waitFor()
    await page.evaluate(() => {
      window.__captureState.runStatus = 'COMPLETED'
    })
    await run.locator('.run-workspace__primary[data-state=COMPLETED]').waitFor()
    await run.getByRole('button', { name: 'View Changes' }).press('Enter')
    await run.getByText('Deterministic Diff', { exact: true }).waitFor()
    await run.getByRole('button', { name: 'Close Run workspace' }).press('Enter')
    const files = await focus('Changed Files')
    await files.surface
      .getByRole('navigation', { name: 'Workspace files' })
      .getByRole('button', { name: /RunWorkspace.tsx/ })
      .press('Enter')
    assert.equal(await files.surface.getByRole('region', { name: 'Selected file' }).count(), 1)
    await leaveFocus(files)
    await page.getByRole('button', { name: 'Quick Look', exact: true }).press('Enter')
    const quick = page.getByRole('dialog', { name: /Quick Look/ })
    await quick.waitFor()
    await containTabs(quick)
    await page.keyboard.press('Escape')
    await quick.waitFor({ state: 'detached' })
    const again = await focus('Implementation Brief')
    assert.equal(
      await again.surface.getByRole('textbox', { name: 'Note Markdown' }).inputValue(),
      '# EV13-F continuity draft',
    )
    await containTabs(again.surface)
    await leaveFocus(again)
    const browserFocus = await focus('Browser')
    await leaveFocus(browserFocus)
    assert.equal(
      await page.evaluate(() => window.__ev13F.browserMutations),
      0,
      'Cosmetic Focus causes no Browser reload/navigation/create',
    )
    for (const name of ['Permission Center', 'Notifications', 'Appearance']) {
      await command(name)
      const dialog = page.getByRole('dialog', { name, exact: true })
      await dialog.waitFor()
      await containTabs(dialog)
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'detached' })
    }
    await command('Import or export project')
    const transfer = page.getByRole('dialog', { name: 'Project transfer', exact: true })
    await transfer.waitFor()
    assert.equal(
      await transfer.getByRole('button', { name: 'Export .nodus', exact: true }).count(),
      1,
    )
    assert.equal(
      await transfer.getByRole('button', { name: 'Choose import', exact: true }).count(),
      1,
    )
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.canvas-node').count(), 7)
    await page.getByRole('button', { name: 'Collapse sidebar', exact: true }).press('Enter')
    assert.equal(await sidebar().getAttribute('data-collapsed'), 'true')
    await page.getByRole('button', { name: 'Expand sidebar', exact: true }).press('Enter')
    assert.equal(await sidebar().getAttribute('data-collapsed'), 'false')
  })
  await check('Connection magnetic preview and clean cancellation', async () => {
    await load(1600)
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const source = page
      .getByRole('article', { name: 'Conversation node', exact: true })
      .locator('.canvas-handle--source')
    const targetNode = page.getByRole('article', { name: 'Implementation Brief node', exact: true })
    const target = targetNode.locator('.canvas-handle--target')
    assert.equal(
      await source.getAttribute('aria-hidden'),
      'true',
      'Pointer-only handle is not a meaningless keyboard stop',
    )
    assert.equal(await source.getAttribute('tabindex'), '-1')
    const start = await source.boundingBox()
    const end = await target.boundingBox()
    assert(start && end)
    const hitInset = await source.evaluate((el) => getComputedStyle(el, '::after').inset)
    assert.equal(
      hitInset,
      '-14px',
      'Hit area extends fourteen CSS pixels around the visible handle',
    )
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
    await page.mouse.down()
    await page.mouse.move(end.x - 26, end.y + end.height / 2, { steps: 7 })
    const preview = page.locator('.canvas-connect-line')
    await preview.waitFor()
    assert.equal(await preview.getAttribute('data-acquired'), 'true')
    assert.match(await targetNode.getAttribute('class'), /is-connect-acquired/)
    assert(await preview.locator('path').getAttribute('d'), 'Preview attaches to the source')
    assert.equal(
      await preview.locator('mask rect[fill=black]').count(),
      6,
      'Full six-node occlusion masks preserved',
    )
    await page.keyboard.press('Escape')
    await page.mouse.up()
    await preview.waitFor({ state: 'detached' })
    assert.equal(await page.locator('.react-flow__edge').count(), 1, 'Cancellation creates no edge')
  })
  await check('Terminal shell Focus and Diagram keyboard ownership', async () => {
    await load()
    const terminal = await focus('Project Shell')
    assert.equal(
      await terminal.surface.getByRole('button', { name: 'Start', exact: true }).count(),
      1,
      'Terminal remains a normal shell, not a Run executor chooser',
    )
    assert.equal(
      await terminal.surface.getByRole('button', { name: 'Run with Codex', exact: true }).count(),
      0,
    )
    await containTabs(terminal.surface)
    await leaveFocus(terminal)
    await page
      .getByRole('article', { name: 'System Diagram node', exact: true })
      .locator('..')
      .press('Enter')
    await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
    await page.getByRole('button', { name: 'Focus', exact: true }).press('Enter')
    const diagram = page.getByRole('dialog', { name: /Diagram editor/ })
    await diagram.waitFor()
    assert.equal(await page.locator('.canvas-flow-surface').evaluate((el) => el.inert), true)
    await containTabs(diagram)
    await page.keyboard.press('Escape')
    await diagram.waitFor({ state: 'detached' })
    assert.equal(await page.locator('.canvas-flow-surface').evaluate((el) => el.inert), false)
  })
  await check('Inspector pin and Sidebar preference survive width transitions', async () => {
    await load(1280)
    await sidebar().getByRole('button', { name: 'Collapse sidebar', exact: true }).click()
    await page.waitForFunction(
      () => document.querySelector('.navigation-sidebar').dataset.collapsed === 'true',
    )
    await sidebar().getByRole('button', { name: 'Expand sidebar', exact: true }).click()
    await page.waitForFunction(
      () => document.querySelector('.navigation-sidebar').dataset.collapsed === 'false',
    )
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page
      .getByRole('article', { name: 'Implementation Brief node', exact: true })
      .locator('..')
      .press('Enter')
    const inspector = page.locator('.canvas-inspector')
    await inspector.waitFor()
    await inspector.getByRole('button', { name: 'Pin Inspector', exact: true }).click()
    for (const width of [640, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await settle()
      assert.equal(
        await inspector
          .getByRole('button', { name: 'Unpin Inspector', exact: true })
          .getAttribute('aria-pressed'),
        'true',
      )
      assert.equal(await sidebar().getAttribute('data-collapsed'), width === 640 ? 'true' : 'false')
    }
    assert(
      await page.evaluate(() =>
        window.__ev13F.navigationCommands.some((item) => item.type === 'PREFERENCES'),
      ),
      'Preference sent through existing API',
    )
  })
} finally {
  const assetIndex = await readFile(join(desktop, 'dist/index.html'))
  const hashes = Object.fromEntries(
    await Promise.all(
      screenshots.map(async (name) => [name, sha256(await readFile(join(output, name)))]),
    ),
  )
  const result = {
    evidenceKind: 'DETERMINISTIC_OFFLINE_CHROMIUM_RENDERER_NOT_NATIVE_OR_PROVIDER_CERTIFICATION',
    sourceCommit: '5c29f719f287c4923efbf5b5c354b88cca37e867',
    capturedAt: new Date().toISOString(),
    browser: browser.version(),
    buildIndexSha256: sha256(assetIndex),
    fixtureSourceSha256LF: fixtureSources.map((source) => sha256(source.replaceAll('\r\n', '\n'))),
    scriptSha256: sha256(await readFile(import.meta.filename)),
    checks,
    screenshots,
    screenshotHashes: hashes,
    pageErrors,
  }
  await writeFile(join(output, 'result.json'), JSON.stringify(result, null, 2) + '\n')
  await browser.close()
  await new Promise((done) => server.close(done))
  process.stdout.write(
    `${checks.filter((item) => item.status === 'PASS').length}/${checks.length} checks, ${screenshots.length} screenshots, ${pageErrors.length} page errors\n`,
  )
  if (checks.some((item) => item.status === 'FAIL') || pageErrors.length) process.exitCode = 1
}
