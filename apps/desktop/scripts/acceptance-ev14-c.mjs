/* global window, document, innerWidth, requestAnimationFrame, getComputedStyle, process, TextEncoder */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { URL } from 'node:url'
import { Script } from 'node:vm'
import { chromium } from 'playwright'

const desktop = resolve(import.meta.dirname, '..')
const repository = resolve(desktop, '../..')
const [runArgument, onlyArgument] = process.argv.slice(2)
assert.match(
  runArgument ?? '',
  /^--run-id=ev14-c-[a-z0-9-]+$/,
  'Explicit EV14-C run identity required',
)
assert(
  [3, 4].includes(process.argv.length),
  'One run identity and optional focused selector required',
)
assert(
  onlyArgument === undefined ||
    [
      '--only=provenance',
      '--only=source-preview',
      '--only=connections',
      '--only=connect-tool',
      '--only=handoff',
      '--only=handoff-loop',
      '--only=contrast',
      '--only=adaptive',
      '--only=adaptive-operations',
      '--only=diagram-edit',
      '--only=source-range',
      '--only=connection-restrictions',
      '--only=handoff-artifact',
      '--only=inspector-resize',
      '--only=focus-continuity',
      '--only=run-lifecycle',
      '--only=navigation-coverage',
      '--only=operational-coverage',
      '--only=canvas-structure',
      '--only=accessibility-sweep',
      '--only=edge-pointer',
    ].includes(onlyArgument),
  'Unknown focused selector',
)
const runId = runArgument.slice('--run-id='.length)
const outputParent = resolve(repository, 'docs/evidence/ev14/c/runtime')
const output = resolve(outputParent, runId)
await mkdir(outputParent, { recursive: true })
await mkdir(output, { recursive: false }) // EEXIST is intentional: never overwrite prior evidence.
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: repository,
  encoding: 'utf8',
}).trim()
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
].map((source) =>
  source
    .replaceAll('Nodus PRE-EV13', 'Nodus EV14-C offline fixture')
    .replaceAll('codex/ev13-accessibility-performance-polish', 'offline/ev14-c-fixture')
    .replaceAll('74951a6f9bccbfd540ca76dcc439ae08a43e3378', 'fixture-only'),
)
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
await context.addInitScript((sourceCommit) => {
  const api = window.nodus
  window.__ev14C = { browserMutations: 0, navigationCommands: [], structures: [], stopCalls: [] }
  if (window.location.search.includes('scenario=navigation-rows')) {
    const snapshot = api.navigation.snapshot
    api.navigation.snapshot = async () => {
      const value = await snapshot()
      return {
        ...value,
        sessions: [
          ...value.sessions,
          {
            ...value.sessions[0],
            id: '20000000-0000-4000-8000-000000000099',
            title: 'Recent fixture session',
            pinned: false,
          },
        ],
      }
    }
  }
  if (window.location.search.includes('scenario=navigation-empty')) {
    const snapshot = api.navigation.snapshot
    api.navigation.snapshot = async () => {
      const value = await snapshot()
      return {
        ...value,
        projects: [],
        sessions: [],
        preferences: { ...value.preferences, activeSessionId: null },
      }
    }
  }
  if (window.location.search.includes('scenario=navigation-error')) {
    api.navigation.snapshot = async () => {
      throw new Error('Offline navigation fixture failed')
    }
  }
  if (window.location.search.includes('scenario=operational-populated')) {
    const notificationSnapshot = api.notifications.snapshot
    let readIds = new Set(JSON.parse(window.localStorage.getItem('ev14-c-read-ids') ?? '[]'))
    let savedGlobal = JSON.parse(window.localStorage.getItem('ev14-c-global-preferences') ?? 'null')
    api.notifications.snapshot = async (...args) => {
      const value = await notificationSnapshot(...args)
      return {
        ...value,
        notifications: value.notifications.map((item) =>
          readIds.has(item.id) ? { ...item, readAt: '2026-10-02T12:01:00.000Z' } : item,
        ),
        unreadCount: value.notifications.filter((item) => !item.readAt && !readIds.has(item.id))
          .length,
        globalPreferences: savedGlobal ?? value.globalPreferences,
        effective: savedGlobal ? { ...value.effective, preferences: savedGlobal } : value.effective,
      }
    }
    api.notifications.markRead = async (id) => {
      readIds.add(id)
      window.localStorage.setItem('ev14-c-read-ids', JSON.stringify([...readIds]))
    }
    api.notifications.saveGlobal = async (preferences) => {
      savedGlobal = preferences
      window.localStorage.setItem('ev14-c-global-preferences', JSON.stringify(preferences))
    }
    window.__ev14C.operationalState = {
      get savedGlobal() {
        return savedGlobal
      },
      get readIds() {
        return [...readIds]
      },
    }
    const permissionSnapshot = api.permissions.snapshot
    let decision = null
    api.permissions.snapshot = async (...args) => {
      const value = await permissionSnapshot(...args)
      return decision ? { ...value, pending: [], recent: [decision] } : value
    }
    api.permissions.resolve = async (input) => {
      const value = await permissionSnapshot()
      decision = {
        ...value.pending[0],
        status: input.decision === 'ALLOW' ? 'ALLOWED' : 'DENIED',
        decisionScope: input.persistScope,
        resolvedAt: '2026-10-02T12:01:00.000Z',
      }
    }
  }
  if (window.location.search.includes('scenario=terminal-input')) {
    const session = {
      id: '70000000-0000-4000-8000-000000000099',
      status: 'ACTIVE',
      processId: 4312,
      cwd: 'C:/offline-fixture',
    }
    api.terminal.snapshot = async () => ({
      session,
      scrollback: 'Offline renderer input fixture\r\n',
    })
    api.terminal.write = async (input) => {
      window.__ev14C.terminalWrites.push(input)
    }
    window.__ev14C.terminalWrites = []
  }
  if (window.location.search.includes('scenario=canvas-continuity')) {
    const structureSnapshot = api.canvasStructure.snapshot
    const structureCommit = api.canvasStructure.commit
    api.canvasStructure.snapshot = async (...args) => {
      const saved = window.localStorage.getItem('ev14-c-structure')
      return saved ? JSON.parse(saved) : structureSnapshot(...args)
    }
    api.canvasStructure.commit = async (input) => {
      const saved = await structureCommit(input)
      window.localStorage.setItem('ev14-c-structure', JSON.stringify(saved))
      return saved
    }
    const navigationCommand = api.navigation.command
    api.navigation.command = async (input) => {
      if (input.type === 'RESTORE') {
        const original = await navigationCommand(input)
        const saved = window.localStorage.getItem('ev14-c-session')
        return saved ? { ...original, session: JSON.parse(saved) } : original
      }
      const value = await navigationCommand(input)
      if (input.type === 'SAVE')
        window.localStorage.setItem('ev14-c-session', JSON.stringify(value))
      return value
    }
  }
  const stop = api.environment.stop
  api.environment.stop = async (...args) => {
    window.__ev14C.stopCalls.push(args)
    return stop(...args)
  }
  for (const key of ['create', 'navigate', 'reload']) {
    const original = api.browser[key]
    api.browser[key] = async (...args) => {
      window.__ev14C.browserMutations++
      return original(...args)
    }
  }
  const navigationCommand = api.navigation.command
  api.navigation.command = async (input) => {
    window.__ev14C.navigationCommands.push(input)
    const value = await navigationCommand(input)
    if (input.type === 'PREFERENCES') value.preferences = { ...value.preferences, ...input.patch }
    return value
  }
  const commitStructure = api.canvasStructure.commit
  api.canvasStructure.commit = async (input) => {
    window.__ev14C.structures.push(input.structure)
    return commitStructure(input)
  }
  const name = 'Nodus EV14 Renderer Review'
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
      git: { ...snapshot.git, revision: sourceCommit },
    }
  }
  if (window.location.search.includes('scenario=handoff')) {
    const projectId = '10000000-0000-4000-8000-000000000001'
    const sourceId = '30000000-0000-4000-8000-000000000001'
    const destinationId = '30000000-0000-4000-8000-000000000002'
    const connectionId = '40000000-0000-4000-8000-000000000001'
    const capturedAt = '2026-10-02T12:00:00.000Z'
    const content = 'Deterministic selected file content. No provider dispatch.'
    const snapshot = {
      items: [
        {
          id: 'fixture-file-source',
          type: 'FILE',
          ordinal: 0,
          source: { sourceId: 'fixture-file-source' },
          content,
          characters: content.length,
          bytes: content.length,
          estimatedTokens: 12,
        },
      ],
      metrics: {
        itemCount: 1,
        characters: content.length,
        bytes: content.length,
        estimatedTokens: 12,
        perType: {},
      },
      serialization: content,
      manifest: {
        version: 1,
        items: [
          {
            contextItemId: 'fixture-file-source',
            sourceId: 'fixture-file-source',
            sourceType: 'FILE',
            origin: 'workspace',
            pathOrUrl: 'apps/desktop/src/execution/RunWorkspace.tsx',
            capturedAt,
            characters: content.length,
            byteSize: content.length,
            estimatedTokens: 12,
            sha256: '51f15785e6f5481c63183495ff1c35eeab44bf512c34149e74a11ff025129f47',
            selectedRange: { startLine: 1, endLine: 3 },
            gitRevision: null,
            inclusionReason: 'EXPLICIT_SAVED_SELECTION',
            snapshotArtifact: null,
            trust: 'TRUSTED_LOCAL_DATA',
          },
        ],
        itemCount: 1,
        byteSize: content.length,
        estimatedTokens: 12,
        serializationSha256: '51f15785e6f5481c63183495ff1c35eeab44bf512c34149e74a11ff025129f47',
      },
    }
    const state = {
      previews: 0,
      confirmations: 0,
      runStarts: 0,
      previewInput: null,
      handoff: null,
      runId: null,
    }
    window.__ev14C.handoff = state
    api.context.previewHandoff = async (input) => {
      if (
        input.projectId !== projectId ||
        input.nodeId !== sourceId ||
        input.destinationNodeId !== destinationId ||
        !input.sourceIds?.includes('fixture-file-source')
      )
        throw new Error(
          'Handoff preview must use the selected Source and directed fixture connection',
        )
      state.previews++
      return {
        previewId: 'fixture-preview',
        projectId,
        connectionId,
        source: { kind: 'CONVERSATION', id: sourceId },
        destination: { kind: 'TERMINAL', id: destinationId },
        instruction: input.instruction,
        snapshot,
        excluded: [],
        warnings: ['No executor profile is selected for this capture.'],
        executorProfile: null,
        expiresAt: '2026-10-02T12:10:00.000Z',
      }
    }
    api.context.confirmHandoff = async (input) => {
      if (input.projectId !== projectId || input.previewId !== 'fixture-preview')
        throw new Error('Only the reviewed preview may be confirmed')
      state.confirmations++
      state.handoff = {
        id: '80000000-0000-4000-8000-000000000014',
        projectId,
        source: { kind: 'CONVERSATION', id: sourceId },
        destination: { kind: 'TERMINAL', id: destinationId },
        instruction: 'Review the exact selected Source.',
        status: 'READY',
        createdAt: capturedAt,
        sentAt: null,
        metadata: {},
      }
      return { handoff: state.handoff, snapshot }
    }
    api.context.listHandoffs = async () => (state.handoff ? [state.handoff] : [])
    api.context.handoffSnapshot = async () => snapshot
    const previewRun = api.execution.previewRun
    api.execution.previewRun = async (input) => {
      state.previewInput = input
      return previewRun(input)
    }
    const startRun = api.execution.startRun
    api.execution.startRun = async (...args) => {
      state.runStarts++
      const handle = await startRun(...args)
      state.runId = handle.runId
      return handle
    }
    const runDetail = api.execution.runDetail
    api.execution.runDetail = async (...args) => {
      const detail = await runDetail(...args)
      detail.run.handoffId = state.handoff?.id ?? null
      return detail
    }
    if (window.location.search.includes('scenario=handoff-artifact')) {
      const listSources = api.context.listSources
      const inspectSource = api.context.inspectSource
      const compileSources = api.context.compileSources
      const added = []
      const artifactContent = async () => {
        const detail = await api.execution.runDetail(projectId, state.runId)
        if (detail?.result?.status !== 'COMPLETED')
          throw new Error('Completed observed Run Result required')
        return `Offline fixture Run Result ${state.runId}: exit ${detail.result.exitCode}; changed ${detail.result.changedFiles.join(', ')}; diff ${detail.result.diffArtifact}`
      }
      api.context.listSources = async (id) => [...(await listSources(id)), ...added]
      api.context.createSource = async (input) => {
        if (input.type !== 'RUN_RESULT' || input.locator?.runId !== state.runId)
          throw new Error('Only the observed Run Result may become a Source')
        const content = await artifactContent()
        const digest = await window.crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(content),
        )
        const hash = [...new Uint8Array(digest)]
          .map((byte) => byte.toString(16).padStart(2, '0'))
          .join('')
        const source = {
          ...input,
          id: 'b0000000-0000-4000-8000-000000000014',
          trust: 'TRUSTED_LOCAL_DATA',
          referenceMode: 'LIVE_REFERENCE',
          baselineBytes: new TextEncoder().encode(content).byteLength,
          baselineSha256: hash,
          createdAt: capturedAt,
        }
        added.push(source)
        state.artifactContent = content
        state.artifactHash = hash
        return source
      }
      api.context.inspectSource = async (id, sourceId) => {
        const source = added.find((item) => item.id === sourceId)
        return source
          ? {
              status: 'AVAILABLE',
              source,
              currentBytes: source.baselineBytes,
              currentSha256: source.baselineSha256,
            }
          : inspectSource(id, sourceId)
      }
      api.context.compileSources = async (id, sourceIds) =>
        sourceIds.length === 1 && sourceIds[0] === added[0]?.id
          ? {
              selections: [
                {
                  id: added[0].id,
                  type: 'RUN_RESULT',
                  ordinal: 0,
                  included: true,
                  source: { sourceId: added[0].id },
                  content: await artifactContent(),
                },
              ],
              excluded: [],
            }
          : compileSources(id, sourceIds)
    }
  }
  if (window.location.search.includes('scenario=diagram')) {
    let savedDiagram = null
    api.context.getDiagram = async () => savedDiagram
    api.context.saveDiagram = async (input) => {
      if (savedDiagram && input.expectedVersion !== savedDiagram.version)
        throw new Error('Diagram fixture version conflict')
      savedDiagram = {
        ...input,
        id: savedDiagram?.id ?? '90000000-0000-4000-8000-000000000014',
        version: (savedDiagram?.version ?? 0) + 1,
        createdAt: savedDiagram?.createdAt ?? '2026-10-02T12:00:00.000Z',
        updatedAt: '2026-10-02T12:01:00.000Z',
      }
      return savedDiagram
    }
  }
  if (window.location.search.includes('scenario=source-range')) {
    const listExisting = api.context.listSources
    const sources = []
    api.context.listSources = async (projectId) => [...(await listExisting(projectId)), ...sources]
    api.context.createSource = async (input) => {
      if (
        input.type !== 'FILE' ||
        input.locator?.range?.startLine !== 1 ||
        input.locator?.range?.endLine !== 3
      )
        throw new Error('Expected explicit L1–L3 FILE Source fixture')
      const source = {
        ...input,
        id: 'a0000000-0000-4000-8000-000000000014',
        trust: 'TRUSTED_LOCAL_DATA',
        referenceMode: 'LIVE_REFERENCE',
        baselineBytes: 77,
        baselineSha256: 'e22f003ec0b9ad6cd0cb83c46b63c9dd66e02ce8d8b4124c007a24e713243430',
        createdAt: '2026-10-02T12:00:00.000Z',
      }
      sources.push(source)
      return source
    }
    api.context.inspectSource = async (_projectId, sourceId) => ({
      status: 'AVAILABLE',
      source: sources.find((item) => item.id === sourceId),
      currentBytes: 77,
      currentSha256: 'e22f003ec0b9ad6cd0cb83c46b63c9dd66e02ce8d8b4124c007a24e713243430',
    })
    api.context.compileSources = async (_projectId, sourceIds) => ({
      selections: sourceIds.map((id) => ({
        id,
        type: 'FILE',
        ordinal: 0,
        included: true,
        source: { sourceId: id },
        content: 'export function RunWorkspace() {\n  // Offline fixture: selected lines only.\n}',
      })),
      excluded: [],
    })
  }
}, sourceCommit)
await context.route('**/*', (route) =>
  route.request().url().startsWith(`http://127.0.0.1:${server.address().port}/`)
    ? route.continue()
    : route.abort(),
)
const page = await context.newPage()
page.setDefaultTimeout(9000)
const checks = [],
  screenshots = [],
  pageErrors = [],
  observations = []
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
const unoccluded = async (locator, label) => {
  const visible = await locator.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    return hit === element || element.contains(hit)
  })
  assert.equal(visible, true, `${label} primary action occluded`)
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
  if (onlyArgument === '--only=accessibility-sweep') {
    const audit = async (surface) => {
      const result = await page.evaluate(() => {
        const elements = [
          ...document.querySelectorAll('button, input, select, textarea, summary, [role="button"]'),
        ].filter((element) => {
          const box = element.getBoundingClientRect()
          const style = getComputedStyle(element)
          return (
            box.width > 0 &&
            box.height > 0 &&
            style.visibility !== 'hidden' &&
            style.display !== 'none' &&
            !element.closest('[hidden], [inert], [aria-hidden="true"]')
          )
        })
        const unnamed = elements
          .filter((element) => {
            const labelledBy = element.getAttribute('aria-labelledby')
            const reference = labelledBy
              ?.split(/\s+/)
              .map((id) => document.getElementById(id)?.textContent ?? '')
              .join(' ')
            const labels =
              'labels' in element
                ? [...(element.labels ?? [])].map((label) => label.textContent).join(' ')
                : ''
            const name =
              element.getAttribute('aria-label') ||
              reference ||
              labels ||
              element.textContent ||
              element.getAttribute('title') ||
              element.getAttribute('placeholder')
            return !name?.trim()
          })
          .map((element) => ({
            tag: element.tagName,
            className: element.className,
            html: element.outerHTML.slice(0, 180),
          }))
        return { count: elements.length, unnamed }
      })
      observations.push({ contractId: 'E01', surface, ...result })
      assert.deepEqual(result.unnamed, [], `${surface} visible unnamed interactive controls`)
    }
    await check('E01 accessible names across named renderer surfaces', async () => {
      await load()
      await audit('Canvas and Sidebar')
      await page.keyboard.press('Control+k')
      await audit('Palette')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Implementation Brief node' }).click()
      await audit('Inspector')
      await page.getByRole('button', { name: 'Close inspector' }).click()
      const item = await focus('Implementation Brief')
      await audit('Note Focus')
      await leaveFocus(item)
      await page.keyboard.press('Control+,')
      await audit('Appearance')
      await page.keyboard.press('Escape')
      await sidebar().getByRole('button', { name: 'Permission Center' }).click()
      await audit('Permission Center')
      await page.keyboard.press('Escape')
      await sidebar()
        .getByRole('button', { name: /^Notifications/ })
        .click()
      await audit('Notifications')
      await page.keyboard.press('Escape')
      await sidebar().getByRole('button', { name: 'Usage' }).click()
      await audit('Usage')
      await page.getByRole('button', { name: 'Back to Canvas' }).click()
      await page.getByRole('button', { name: 'Project environment' }).click()
      await audit('Environment')
      await page.keyboard.press('Escape')
      await command('Execute with')
      await audit('Execute With')
    })
  } else if (onlyArgument === '--only=edge-pointer') {
    await check('C07 visible edge pointer selects Connection inspector', async () => {
      await load()
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      const point = await page.evaluate(() => {
        const edge = document.querySelector('.react-flow__edge')
        const path = edge?.querySelector(
          'path.react-flow__edge-interaction, path.react-flow__edge-path',
        )
        if (!edge || !path) return null
        const svg = path.ownerSVGElement
        for (let index = 1; index < 20; index++) {
          const sampled = path.getPointAtLength((path.getTotalLength() * index) / 20)
          const coordinate = svg.createSVGPoint()
          coordinate.x = sampled.x
          coordinate.y = sampled.y
          const screen = coordinate.matrixTransform(path.getScreenCTM())
          if (document.elementFromPoint(screen.x, screen.y)?.closest('.react-flow__edge') === edge)
            return { x: screen.x, y: screen.y, sample: index }
        }
        return null
      })
      assert(point, 'No unobscured point on the first saved edge')
      await page.mouse.click(point.x, point.y)
      await page.locator('.canvas-inspector__header strong').getByText('Connection').waitFor()
      observations.push({ contractId: 'C07', edgePointer: point, inspector: 'Connection' })
    })
  } else if (onlyArgument === '--only=navigation-coverage') {
    await check('C01 project, pinned, recent, collapse and search', async () => {
      await load(1280, 'Graphite', 'navigation-rows')
      assert.equal(
        await sidebar().getByRole('button', { name: 'Nodus EV14-C offline fixture' }).count(),
        1,
      )
      assert.equal(
        await sidebar().getByRole('button', { name: 'Execution and connections refresh' }).count(),
        1,
      )
      assert.equal(
        await sidebar().getByRole('button', { name: 'Recent fixture session' }).count(),
        1,
      )
      await sidebar().getByRole('button', { name: 'Collapse sidebar' }).click()
      await page.waitForFunction(
        () => document.querySelector('.navigation-sidebar')?.dataset.collapsed === 'true',
      )
      await sidebar().getByRole('button', { name: 'Expand sidebar' }).click()
      await page.waitForFunction(
        () => document.querySelector('.navigation-sidebar')?.dataset.collapsed === 'false',
      )
      await page.keyboard.press('Control+k')
      await page.getByRole('combobox').fill('Recent fixture session')
      assert.equal(await page.getByRole('option', { name: /Recent fixture session/ }).count(), 1)
      observations.push({
        contractId: 'C01',
        states: ['project', 'pinned', 'recent', 'collapse', 'search'],
      })
    })
    await check('C01 empty project state', async () => {
      await page.goto(`http://127.0.0.1:${server.address().port}/?scenario=navigation-empty`, {
        waitUntil: 'networkidle',
      })
      await page.getByText('Open a project to begin.').waitFor()
      assert.equal(await page.getByRole('button', { name: 'Open project folder' }).count(), 2)
    })
    await check('C01 navigation failure is explicit', async () => {
      await page.goto(`http://127.0.0.1:${server.address().port}/?scenario=navigation-error`, {
        waitUntil: 'networkidle',
      })
      await page.getByText(/Navigation could not be loaded/).waitFor()
      assert.equal(await page.getByText('Open a project to begin.').count(), 1)
    })
  } else if (onlyArgument === '--only=operational-coverage') {
    await check('C09 unavailable integration is explicit', async () => {
      await load()
      await sidebar().getByRole('button', { name: 'GitHub' }).click()
      await page.getByRole('heading', { name: 'GitHub integration is not connected' }).waitFor()
      await page.getByText(/does not authenticate/).waitFor()
    })
    await check('C09 Environment category and process filters', async () => {
      await load()
      await page.getByRole('button', { name: 'Project environment' }).click()
      await page.getByRole('tab', { name: /^Processes/ }).click()
      await page.getByRole('combobox', { name: 'Process filter' }).selectOption('BROWSER')
      await page.getByText('No managed process history matches this filter.').waitFor()
      await page.getByRole('combobox', { name: 'Process filter' }).selectOption('TERMINAL')
      await page.getByRole('article').filter({ hasText: 'Terminal' }).first().waitFor()
      await page.getByRole('tab', { name: 'Activity' }).click()
      await page.getByRole('combobox', { name: 'Category' }).selectOption('PROCESS')
      await page.getByText('No activity matches this category.').waitFor()
      await page.getByRole('combobox', { name: 'Category' }).selectOption('ALL')
      await page.getByText('Local run completed').waitFor()
    })
    await check('C09 Usage project scope and honest unavailable counters', async () => {
      await load()
      await sidebar().getByRole('button', { name: 'Usage' }).click()
      const usage = page.getByRole('region', { name: 'Local Usage' })
      await usage.waitFor()
      await usage.getByRole('combobox', { name: 'Project' }).selectOption('ALL')
      assert((await usage.getByRole('row').count()) > 3)
      await usage
        .getByRole('combobox', { name: 'Project' })
        .selectOption('10000000-0000-4000-8000-000000000001')
      await usage.getByText('Sampled', { exact: false }).first().waitFor()
    })
    await check('C09 notifications keep historical entry after read', async () => {
      await load(1280, 'Graphite', 'operational-populated')
      await sidebar()
        .getByRole('button', { name: /^Notifications/ })
        .click()
      const dialog = page.getByRole('dialog', { name: 'Notifications' })
      const item = dialog.getByRole('listitem').filter({ hasText: 'Run failed' })
      await item.waitFor()
      await item.getByRole('button', { name: 'Mark read' }).click()
      assert.equal(await item.count(), 1, 'Read keeps historical notification row')
      await page.waitForFunction(() =>
        document.querySelector('.notification-list li[data-read="true"]'),
      )
      await dialog.getByRole('button', { name: 'Settings' }).click()
      await page.getByRole('dialog', { name: 'Notification settings' }).waitFor()
      await page
        .getByRole('dialog', { name: 'Notification settings' })
        .locator('.notification-settings')
        .first()
        .getByRole('combobox', { name: 'Priority' })
        .selectOption('IMPORTANT_ONLY')
      await page.getByRole('button', { name: 'Save settings' }).click()
      await page.waitForFunction(
        () => window.__ev14C.operationalState.savedGlobal?.importance === 'IMPORTANT_ONLY',
      )
      await load(1280, 'Graphite', 'operational-populated')
      await sidebar()
        .getByRole('button', { name: /^Notifications/ })
        .click()
      assert.equal(
        await page
          .getByRole('dialog', { name: 'Notifications' })
          .getByRole('listitem')
          .filter({ hasText: 'Run failed' })
          .getAttribute('data-read'),
        'true',
      )
      await page
        .getByRole('dialog', { name: 'Notifications' })
        .getByRole('button', { name: 'Settings' })
        .click()
      assert.equal(
        await page
          .getByRole('dialog', { name: 'Notification settings' })
          .locator('.notification-settings')
          .first()
          .getByRole('combobox', { name: 'Priority' })
          .inputValue(),
        'IMPORTANT_ONLY',
      )
      await page.keyboard.press('Escape')
      await sidebar().getByRole('button', { name: 'Permission Center' }).click()
      await page.getByRole('button', { name: 'Deny once' }).click()
      await page.getByText('No pending requests.').waitFor()
      await page.getByText('Recent decisions').click()
      await page.getByText('Access the project documentation origin').waitFor()
      observations.push({
        contractId: 'C09',
        states: ['unavailable', 'filters', 'scope', 'history'],
      })
    })
    await check('C09 notification deep link and scoped permission decision', async () => {
      await load(1280, 'Graphite', 'operational-populated')
      await sidebar()
        .getByRole('button', { name: /^Notifications/ })
        .click()
      const notification = page
        .getByRole('dialog', { name: 'Notifications' })
        .getByRole('listitem')
        .filter({ hasText: 'Run failed' })
      await notification.getByRole('button', { name: 'Open', exact: true }).click()
      await page.getByRole('dialog', { name: 'Project environment' }).waitFor()
      await page.getByRole('tab', { name: 'Activity' }).waitFor()
      await page.keyboard.press('Escape')
      await sidebar().getByRole('button', { name: 'Permission Center' }).click()
      const pending = page.getByRole('region', { name: 'Pending permission requests' })
      await pending.getByText('Remember decision').click()
      await pending
        .locator('.permission-scope-actions')
        .getByText('project', { exact: true })
        .locator('..')
        .getByRole('button', { name: 'Deny' })
        .click()
      await page.getByText('Recent decisions').click()
      const history = page.locator('.permission-history')
      await history
        .locator('small')
        .filter({ hasText: /^PROJECT/ })
        .waitFor()
      observations.push({ contractId: 'C09', deepLink: 'Activity', decisionScope: 'PROJECT' })
    })
  } else if (onlyArgument === '--only=canvas-structure') {
    await check('C02 multi-selection, Frame assignment, undo and save', async () => {
      await load(1280, 'Graphite', 'canvas-continuity')
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      const nodes = page.locator('.react-flow__node-nodus')
      await nodes.nth(0).click()
      await nodes.nth(1).click({ modifiers: ['Shift'] })
      await page.getByLabel('Structure tools').getByText('2 selected', { exact: true }).waitFor()
      await page.getByRole('button', { name: 'Frame selection' }).click()
      await page.locator('.react-flow__node-frame').first().waitFor()
      await page.keyboard.press('Control+s')
      await page.waitForFunction(() => window.__ev14C.structures.length > 0)
      const structure = await page.evaluate(() => window.__ev14C.structures.at(-1))
      assert.equal(structure.frames.length, 1)
      assert.equal(
        structure.nodes.filter((item) => item.frameId === structure.frames[0].id).length,
        2,
      )
      await page.getByRole('button', { name: 'Undo Canvas change' }).click()
      await page.locator('.react-flow__node-frame').first().waitFor({ state: 'detached' })
      await page.getByRole('button', { name: 'Redo Canvas change' }).click()
      await page.locator('.react-flow__node-frame').first().waitFor()
      await page.keyboard.press('Control+s')
      await page.getByText('Saved locally').waitFor()
      observations.push({
        contractId: 'C02',
        frameChildren: 2,
        undoRedo: true,
        saveStatus: 'Saved locally',
      })
      await capture('canvas-frame-1280-graphite')
      await load(1280, 'Graphite', 'canvas-continuity')
      await page.locator('.react-flow__node-frame').first().waitFor()
      assert.equal(await page.locator('.react-flow__node-nodus').count(), 6)
      assert.equal(await page.getByText('Saved locally').count(), 1)
      observations.push({ contractId: 'C02', restoredFromFixtureBackend: true, frameCount: 1 })
    })
  } else if (onlyArgument === '--only=contrast') {
    const contrast = async (locator, label, theme, state = 'normal', minimum = 4.5) => {
      const value = await locator.first().evaluate((element) => {
        const parse = (value) => {
          if (value.startsWith('color(srgb ')) {
            const parts = value.match(/[\d.]+/g)?.map(Number) ?? []
            return [parts[0] * 255, parts[1] * 255, parts[2] * 255, parts[3] ?? 1]
          }
          const parts = value.match(/[\d.]+/g)?.map(Number) ?? []
          return [parts[0], parts[1], parts[2], parts[3] ?? 1]
        }
        const over = (front, back) =>
          front.slice(0, 3).map((channel, i) => channel * front[3] + back[i] * (1 - front[3]))
        const fg = parse(getComputedStyle(element).color)
        let background = [255, 255, 255]
        const layers = []
        for (let node = element; node; node = node.parentElement)
          layers.push(parse(getComputedStyle(node).backgroundColor))
        for (const layer of layers.reverse()) background = over(layer, background)
        const foreground = over(fg, background)
        const lum = (rgb) =>
          rgb
            .map((channel) => channel / 255)
            .map((channel) =>
              channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
            )
            .reduce((sum, channel, i) => sum + channel * [0.2126, 0.7152, 0.0722][i], 0)
        const a = lum(foreground),
          b = lum(background)
        return {
          foreground: getComputedStyle(element).color,
          background: background.map(Math.round),
          ratio: Number(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2)),
          text: element.textContent?.trim().slice(0, 80),
        }
      })
      observations.push({ contractId: 'E02', theme, state, label, minimum, ...value })
      assert(
        Number.isFinite(value.ratio) && value.ratio >= minimum,
        `${theme} ${state} ${label} contrast ${value.ratio}:1 < ${minimum}:1`,
      )
    }
    for (const theme of ['Graphite', 'Pure Light', 'True Black'])
      await check(`E02 computed contrast ${theme}`, async () => {
        await load(1280, theme)
        await contrast(page.locator('.project-header h1'), 'project heading', theme)
        await contrast(page.locator('.canvas-node__type'), 'node type', theme)
        await contrast(page.locator('.canvas-node__header strong'), 'node title', theme)
        await contrast(
          sidebar().getByRole('button', { name: 'Settings', exact: true }),
          'sidebar action',
          theme,
        )
        await page.keyboard.press('Control+k')
        await contrast(page.getByRole('option').first(), 'command option', theme)
        await page.getByRole('option').first().hover()
        await contrast(page.getByRole('option').first(), 'hovered command option', theme, 'hover')
        await page.getByRole('combobox').fill('Remove selected visual items')
        const disabled = page.getByRole('option').first()
        assert.equal(await disabled.isDisabled(), true)
        const color = await disabled.evaluate((el) => getComputedStyle(el).color)
        observations.push({
          contractId: 'E02',
          theme,
          state: 'disabled',
          label: 'disabled command',
          foreground: color,
          disabled: true,
          minimum: null,
        })
        await page.keyboard.press('Escape')
        await page.keyboard.press('Control+,')
        const close = page.getByRole('button', { name: 'Close appearance', exact: true })
        await close.focus()
        assert.equal(await close.evaluate((el) => el.matches(':focus-visible')), true)
        await contrast(
          page.getByRole('dialog', { name: 'Appearance' }).getByRole('heading').first(),
          'focus dialog heading',
          theme,
          'focus',
        )
        await page.keyboard.press('Escape')
        await load(1280, theme, 'states')
        await contrast(
          page.locator('.canvas-node .ui-status[data-tone=failed]'),
          'failure status',
          theme,
          'error/status',
        )
      })
  } else if (onlyArgument === '--only=adaptive-operations') {
    for (const width of [1600, 1440, 1280, 1024, 900, 720, 640])
      await check(`F01 operational surfaces ${width}`, async () => {
        await load(width, 'Graphite', 'content-populated')
        const state = {
          contractId: 'F01',
          width,
          theme: 'Graphite',
          density: 'Comfortable',
          surfaces: [],
        }
        const record = async (name, target) => {
          assert.equal(await noGlobalOverflow(), true, `${name} overflow ${width}`)
          await inViewport(target, `${name} primary action ${width}`)
          await unoccluded(target, `${name} primary action ${width}`)
          state.surfaces.push(name)
        }
        await sidebar().getByRole('button', { name: 'Usage' }).click()
        const usage = page.getByRole('region', { name: 'Local Usage' })
        await usage.waitFor()
        await record('Usage', usage.getByRole('button', { name: 'Back to Canvas' }))
        await usage.getByRole('button', { name: 'Back to Canvas' }).click()
        await sidebar()
          .getByRole('button', { name: /^Notifications/ })
          .click()
        const notifications = page.getByRole('dialog', { name: 'Notifications' })
        await record('Notifications', notifications.getByRole('button', { name: 'Mark all read' }))
        await page.keyboard.press('Escape')
        await sidebar().getByRole('button', { name: 'Permission Center' }).click()
        const permissions = page.getByRole('dialog', { name: 'Permission Center' })
        await record(
          'Permission Center',
          permissions.getByRole('button', { name: 'Save global rule' }),
        )
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Project environment' }).click()
        const environment = page.getByRole('dialog', { name: 'Project environment' })
        await record('Environment', environment.getByRole('tab', { name: 'Overview' }))
        await environment.getByRole('tab', { name: /^Processes/ }).click()
        await record('Processes', environment.getByRole('combobox', { name: 'Process filter' }))
        await environment.getByRole('tab', { name: 'Activity' }).click()
        await record('Activity', environment.getByRole('combobox', { name: 'Category' }))
        observations.push(state)
        if (width === 640) await capture('operations-640-graphite')
      })
  } else if (onlyArgument === '--only=adaptive') {
    for (const width of [1600, 1440, 1280, 1024, 900, 720, 640])
      await check(`F01 named surfaces ${width}`, async () => {
        await load(width)
        const state = {
          contractId: 'F01',
          width,
          theme: 'Graphite',
          density: 'Comfortable',
          surfaces: [],
        }
        const record = async (name, primary) => {
          assert.equal(await noGlobalOverflow(), true, `${name} global overflow at ${width}`)
          await inViewport(primary, `${name} primary control at ${width}`)
          await unoccluded(primary, `${name} primary control at ${width}`)
          state.surfaces.push(name)
        }
        await record('Canvas', page.getByRole('button', { name: 'Fit Canvas' }))
        await record('Sidebar', sidebar().getByRole('button', { name: 'Settings', exact: true }))
        await page.keyboard.press('Control+k')
        await record(
          'Palette',
          page.getByRole('combobox', { name: 'Search commands, projects and sessions' }),
        )
        await page.keyboard.press('Escape')
        await page.keyboard.press('Control+,')
        await record('Appearance', page.getByRole('button', { name: 'Close appearance' }))
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Edit', exact: true }).click()
        await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
        const inspector = page.locator('.canvas-inspector')
        await inspector.waitFor()
        await record('Inspector', inspector.getByRole('button', { name: 'Close inspector' }))
        if (width < 1024) assert.equal(await inspector.getAttribute('aria-modal'), 'true')
        await inspector.getByRole('button', { name: 'Close inspector' }).click()
        const item = await focus('Implementation Brief')
        await record('Focus', item.surface.getByRole('button', { name: 'Back to Canvas' }))
        await leaveFocus(item)
        observations.push(state)
      })
    for (const density of ['Comfortable', 'Compact', 'Spacious'])
      await check(`F01 ${density} reference density`, async () => {
        await load(1280)
        await page.keyboard.press('Control+,')
        const dialog = page.getByRole('dialog', { name: 'Appearance' })
        await dialog.getByRole('button', { name: density, exact: true }).click()
        await page.waitForFunction(
          (expected) => document.documentElement.dataset.density === expected,
          density.toLowerCase(),
        )
        await recordDensity(dialog, density)
      })
    async function recordDensity(dialog, density) {
      assert.equal(await noGlobalOverflow(), true)
      await inViewport(
        dialog.getByRole('button', { name: 'Close appearance' }),
        `${density} Appearance close`,
      )
      await page.keyboard.press('Escape')
      await inViewport(page.getByRole('button', { name: 'Fit Canvas' }), `${density} Canvas Fit`)
      observations.push({
        contractId: 'F01',
        width: 1280,
        theme: 'Graphite',
        density,
        surfaces: ['Appearance', 'Canvas'],
      })
      await capture(`density-${density.toLowerCase()}-1280-graphite`)
    }
  } else if (onlyArgument === '--only=run-lifecycle') {
    await check('C08 waiting, stop dispatch and result provenance', async () => {
      await load(1280)
      await command('Execute with')
      await page.getByLabel('Instruction').fill('Offline C08 lifecycle fixture')
      await page.getByRole('button', { name: 'Run with Codex' }).click()
      const run = page.getByRole('complementary', { name: 'Run workspace' })
      await run.waitFor()
      await page.evaluate(() => {
        window.__captureState.runStatus = 'WAITING_FOR_INPUT'
      })
      await run.locator('.run-workspace__primary[data-state=WAITING_FOR_INPUT]').waitFor()
      assert.match(
        await run.locator('.run-workspace__primary [role=status]').innerText(),
        /waiting for input/i,
      )
      await capture('run-waiting-1280-graphite')
      await run.getByRole('button', { name: 'Stop', exact: true }).click()
      assert.equal(await page.evaluate(() => window.__ev14C.stopCalls.length), 1)
      await page.evaluate(() => {
        window.__captureState.runStatus = 'COMPLETED'
      })
      await run.locator('.run-workspace__primary[data-state=COMPLETED]').waitFor()
      await run.getByText('Details', { exact: true }).click()
      const details = run.locator('.run-workspace__facts')
      const runId = await details.locator('code').innerText()
      assert.match(runId, /^[0-9a-f-]{36}$/)
      await run.getByText('Observed changes', { exact: true }).waitFor()
      await run.getByText('2 changed file(s)', { exact: true }).waitFor()
      await run.getByRole('button', { name: 'View Changes' }).click()
      await run.getByText('Deterministic Diff', { exact: true }).waitFor()
      observations.push({
        contractId: 'C08',
        waiting: true,
        stopDispatched: true,
        runId,
        changedFiles: 2,
        diffVisible: true,
      })
    })
    await check('C08 terminal keyboard input reaches renderer bridge', async () => {
      await load(1280, 'Graphite', 'terminal-input')
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Project Shell node' }).click()
      const terminal = page.locator('.react-flow__node-nodus').filter({ hasText: 'Project Shell' })
      const input = terminal.locator('.xterm-helper-textarea')
      await input.waitFor()
      await input.focus()
      await page.keyboard.type('echo C08 input')
      await page.waitForFunction(() => window.__ev14C.terminalWrites.length > 0)
      const writes = await page.evaluate(() => window.__ev14C.terminalWrites)
      assert.equal(writes.map((item) => item.data).join(''), 'echo C08 input')
      assert(writes.every((item) => item.sessionId === '70000000-0000-4000-8000-000000000099'))
      observations.push({ contractId: 'C08', terminalInput: 'echo C08 input', lane: 'RENDERER' })
    })
  } else if (onlyArgument === '--only=inspector-resize') {
    await check('C03 Inspector resize, context and viewport continuity', async () => {
      await load(1280)
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
      const inspector = page.locator('.canvas-inspector')
      await inspector.waitFor()
      const viewportBefore = await page.locator('.react-flow__viewport').getAttribute('transform')
      const resize = inspector.getByRole('separator', { name: 'Resize Inspector' })
      const widthBefore = Number(await resize.getAttribute('aria-valuenow'))
      await resize.focus()
      await resize.press('ArrowLeft')
      const widthAfter = Number(await resize.getAttribute('aria-valuenow'))
      assert.equal(widthAfter, widthBefore + 20)
      const canvas = await page.locator('.canvas-workspace').boundingBox()
      assert(canvas && canvas.width >= 560)
      assert.equal(
        await page.locator('.react-flow__viewport').getAttribute('transform'),
        viewportBefore,
      )
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      await inspector
        .locator('.canvas-inspector__header strong')
        .getByText('Conversation')
        .waitFor()
      assert.equal(
        await page.locator('.react-flow__viewport').getAttribute('transform'),
        viewportBefore,
      )
      observations.push({
        contractId: 'C03',
        widthBefore,
        widthAfter,
        viewportBefore,
        contextChanged: true,
      })
    })
  } else if (onlyArgument === '--only=focus-continuity') {
    await check('C04 exact selected entity and viewport return', async () => {
      await load(1280)
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      const node = page.getByRole('article', { name: 'Implementation Brief node', exact: true })
      const nodeId = await node.evaluate((element) =>
        element.closest('.react-flow__node')?.getAttribute('data-id'),
      )
      assert(nodeId)
      await node.click()
      const viewportBefore = await page.locator('.react-flow__viewport').getAttribute('transform')
      await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
      await page.getByRole('button', { name: 'Focus', exact: true }).click()
      const focused = page.getByRole('dialog', { name: 'Implementation Brief Focus Mode' })
      await focused.waitFor()
      await focused.getByText('Implementation Brief', { exact: true }).waitFor()
      await focused.getByRole('button', { name: 'Back to Canvas' }).click()
      await focused.waitFor({ state: 'detached' })
      assert.equal(
        await page.locator('.react-flow__viewport').getAttribute('transform'),
        viewportBefore,
      )
      assert.equal(await page.locator('.react-flow__node.selected').getAttribute('data-id'), nodeId)
      observations.push({ contractId: 'C04', nodeId, viewportBefore, selectedEntityReturned: true })
    })
  } else if (onlyArgument === '--only=diagram-edit') {
    await check('C05 structured Diagram edit and persistence', async () => {
      await load(1280, 'Graphite', 'diagram')
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'System Diagram node', exact: true }).click()
      await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
      await page.getByRole('button', { name: 'Focus', exact: true }).click()
      const dialog = page.getByRole('dialog', { name: /Diagram editor/ })
      await dialog.waitFor()
      const whiteboard = dialog.locator('svg[aria-label="Diagram whiteboard"]')
      const before = Number(await whiteboard.getAttribute('data-element-count'))
      await dialog.getByRole('button', { name: 'Rectangle', exact: true }).click()
      const box = await whiteboard.boundingBox()
      assert(box)
      await page.mouse.click(box.x + box.width * 0.55, box.y + box.height * 0.55)
      await page.waitForFunction(
        (count) =>
          Number(
            document
              .querySelector('[aria-label="Diagram whiteboard"]')
              ?.getAttribute('data-element-count'),
          ) ===
          count + 1,
        before,
      )
      await dialog
        .getByRole('textbox', { name: 'Selected element text' })
        .fill('EV14-C structured element')
      await dialog.getByRole('button', { name: 'Save diagram' }).click()
      await dialog.getByText(/Saved locally/).waitFor()
      await capture('diagram-structured-edit-1280-graphite')
      await dialog.getByRole('button', { name: 'Back to Canvas' }).click()
      await page.getByRole('button', { name: 'Focus', exact: true }).click()
      const restored = page.getByRole('dialog', { name: /Diagram editor/ })
      await restored.waitFor()
      assert.equal(
        Number(
          await restored
            .locator('svg[aria-label="Diagram whiteboard"]')
            .getAttribute('data-element-count'),
        ),
        before + 1,
      )
      await restored.getByText('EV14-C structured element').waitFor()
      observations.push({
        contractId: 'C05',
        elementCountBefore: before,
        elementCountAfter: before + 1,
        savedAndReopened: true,
      })
    })
  } else if (onlyArgument === '--only=source-range') {
    await check('C06 explicit Source range and provenance', async () => {
      await load(1280, 'Graphite', 'source-range')
      const conversation = await focus('Conversation')
      await conversation.surface.getByRole('tab', { name: 'Sources', exact: true }).click()
      const sources = conversation.surface.getByRole('region', { name: 'Project Sources' })
      const initialCount = await sources.locator('.source-list li').count()
      await sources.getByRole('button', { name: 'Add', exact: true }).click()
      await sources.getByRole('combobox', { name: 'Source type' }).selectOption('FILE')
      await sources
        .getByRole('textbox', { name: 'Source origin reference' })
        .fill('apps/desktop/src/execution/RunWorkspace.tsx')
      await sources.getByRole('textbox', { name: 'Start line' }).fill('1')
      await sources.getByRole('textbox', { name: 'End line' }).fill('3')
      await sources.getByRole('button', { name: 'Add Source' }).click()
      try {
        await sources.locator('.source-list li').nth(initialCount).waitFor()
      } catch {
        throw new Error(`Source addition not reflected in UI: ${await sources.innerText()}`)
      }
      const origin = sources.getByRole('button', { name: /Open origin .*RunWorkspace\.tsx/ }).last()
      await origin.click()
      const provenance = sources.locator('.source-detail')
      await provenance.getByText('L1–L3', { exact: true }).waitFor()
      await capture('source-range-provenance-1280-graphite')
      observations.push({
        contractId: 'C06',
        range: { startLine: 1, endLine: 3 },
        provenanceVisible: true,
      })
      await leaveFocus(conversation)
    })
  } else if (onlyArgument === '--only=connection-restrictions') {
    await check('C07 self and duplicate targets unavailable in renderer', async () => {
      await load(1280)
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      const connections = page.getByRole('region', { name: 'Node connections' })
      const select = connections.getByRole('combobox', { name: 'Connection destination' })
      const choices = async () => select.locator('option:not([disabled])').allTextContents()
      assert(
        !(await choices()).some((value) => value.includes('Conversation')),
        'Self-loop option must be absent',
      )
      const destination = select.locator('option').filter({ hasText: 'Implementation Brief' })
      const noteId = await destination.getAttribute('value')
      assert(noteId)
      await select.selectOption(noteId)
      await connections.getByRole('button', { name: 'Connect destination' }).click()
      await page.waitForFunction(() => document.querySelectorAll('.react-flow__edge').length === 2)
      assert(
        !(await choices()).some((value) => value.includes('Implementation Brief')),
        'Duplicate destination must be absent',
      )
      assert(
        !(await choices()).some((value) => value.includes('Conversation')),
        'Self-loop remains absent',
      )
      observations.push({
        contractId: 'C07',
        selfTargetExcluded: true,
        duplicateTargetExcluded: true,
        edgeCount: 2,
      })
    })
  } else if (onlyArgument === '--only=provenance') {
    await check('Fixture provenance label', async () => {
      await load(1280)
      await page.getByRole('heading', { name: 'Nodus EV14-C offline fixture' }).waitFor()
      await page.getByRole('button', { name: 'Project environment', exact: true }).click()
      const environment = page.getByRole('dialog', { name: 'Project environment' })
      await environment.waitFor()
      await environment.getByText('offline/ev14-c-fixture', { exact: true }).waitFor()
      await capture('environment-provenance-1280-graphite')
      const displayed = await environment.innerText()
      assert(displayed.includes(sourceCommit.slice(0, 10)), 'Build revision absent from fixture UI')
    })
  } else if (onlyArgument === '--only=source-preview') {
    await check('C06 selected Source preview', async () => {
      await load(1280)
      const files = await focus('Changed Files')
      await files.surface
        .getByRole('navigation', { name: 'Workspace files' })
        .getByRole('button', { name: /RunWorkspace.tsx/ })
        .press('Enter')
      await files.surface.getByRole('button', { name: 'Preview selected Source' }).press('Enter')
      const preview = files.surface.getByRole('region', { name: 'Selected Source preview' })
      await preview.waitFor()
      assert.match(await preview.innerText(), /Offline fixture: preview data/)
      await capture('selected-source-preview-1280-graphite')
      await leaveFocus(files)
    })
  } else if (onlyArgument === '--only=connections') {
    await check('C07 inspector connect and delete', async () => {
      await load(1280)
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      const inspector = page.locator('.canvas-inspector')
      await inspector.waitFor()
      const connections = inspector.getByRole('region', { name: 'Node connections' })
      const destination = connections.getByRole('combobox', { name: 'Connection destination' })
      const noteId = await destination
        .locator('option')
        .filter({ hasText: 'Implementation Brief' })
        .getAttribute('value')
      assert(noteId)
      await destination.selectOption(noteId)
      await connections.getByRole('button', { name: 'Connect destination' }).click()
      await page.waitForFunction(() => document.querySelectorAll('.react-flow__edge').length === 2)
      await capture('connection-created-1280-graphite')
      await connections
        .getByRole('button', { name: 'Inspect outgoing connection to Implementation Brief' })
        .click()
      const settings = page.getByRole('region', { name: 'Connection settings' })
      await settings.getByRole('button', { name: 'Delete connection' }).click()
      await page.waitForFunction(() => document.querySelectorAll('.react-flow__edge').length === 1)
      await page.getByRole('button', { name: 'Undo Canvas change' }).click()
      await page.waitForFunction(() => document.querySelectorAll('.react-flow__edge').length === 2)
    })
  } else if (onlyArgument === '--only=connect-tool') {
    await check('C07 Connect tool existing target and cancellation', async () => {
      await load(1280)
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('button', { name: 'Connect', exact: true }).click()
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
      await page.waitForFunction(() => document.querySelectorAll('.react-flow__edge').length === 2)
      await capture('connect-tool-existing-target-1280-graphite')
      await page.getByRole('button', { name: 'Connect', exact: true }).click()
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      await page.keyboard.press('Escape')
      assert.equal(await page.locator('.react-flow__edge').count(), 2, 'Cancel adds no connection')
      await page.getByRole('button', { name: 'Connect', exact: true }).click()
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      await page.mouse.click(1000, 750)
      const destination = page.getByRole('dialog', { name: 'Choose connection destination' })
      await destination.waitFor()
      await destination.getByRole('combobox', { name: 'New destination type' }).selectOption('NOTE')
      await destination.getByRole('button', { name: 'Create and connect' }).click()
      await page.waitForFunction(() => document.querySelectorAll('.canvas-node').length === 7)
      await page.waitForFunction(() => document.querySelectorAll('.react-flow__edge').length === 3)
      await capture('connect-tool-new-target-1280-graphite')
    })
  } else if (
    ['--only=handoff', '--only=handoff-loop', '--only=handoff-artifact'].includes(onlyArgument)
  ) {
    await check('C06 explicit renderer Handoff preview and immutable receipt', async () => {
      await load(
        1280,
        'Graphite',
        onlyArgument === '--only=handoff-artifact' ? 'handoff-artifact' : 'handoff',
      )
      await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      const handoff = page.getByRole('region', { name: 'Context Handoff' })
      await handoff
        .getByRole('textbox', { name: 'Handoff instruction' })
        .fill('Review the exact selected Source.')
      await handoff.getByRole('button', { name: 'Handoff Preview' }).click()
      const preview = page.getByRole('dialog', { name: 'Handoff Preview' })
      await preview.waitFor()
      assert.match(await preview.innerText(), /Selected.*Source|file/i)
      assert.equal(await page.evaluate(() => window.__ev14C.handoff.runStarts), 0)
      if (onlyArgument === '--only=handoff') await capture('handoff-preview-1280-graphite')
      await preview.getByRole('button', { name: 'Create local Handoff' }).click()
      await handoff.getByText(/Local snapshot ready/).waitFor()
      assert.deepEqual(
        await page.evaluate(() => ({
          previews: window.__ev14C.handoff.previews,
          confirmations: window.__ev14C.handoff.confirmations,
          runStarts: window.__ev14C.handoff.runStarts,
        })),
        { previews: 1, confirmations: 1, runStarts: 0 },
      )
      await handoff.getByRole('button', { name: 'Inspect captured context' }).click()
      const history = page.getByRole('dialog', { name: 'Historical Handoff Context' })
      await history.getByText(/Immutable serialization hash/).waitFor()
      await history.getByRole('button', { name: 'View exact content' }).click()
      await history
        .locator('[data-exact-snapshot-item=true]')
        .getByText(/Deterministic selected file content/)
        .waitFor()
      if (onlyArgument === '--only=handoff') await capture('handoff-history-1280-graphite')
      if (onlyArgument !== '--only=handoff') {
        await history.getByRole('button', { name: 'Close Historical Handoff Context' }).click()
        await handoff.getByRole('button', { name: 'Execute with...' }).click()
        const execute = page.getByRole('dialog', { name: 'Execute with...' })
        await execute.waitFor()
        await execute.getByText('Confirmed Handoff', { exact: true }).waitFor()
        await execute.getByRole('button', { name: 'Run with Codex' }).click()
        const run = page.getByRole('complementary', { name: 'Run workspace' })
        await run.waitFor()
        assert.equal(await page.evaluate(() => window.__ev14C.handoff.runStarts), 1)
        assert.deepEqual(await page.evaluate(() => window.__ev14C.handoff.previewInput.source), {
          kind: 'HANDOFF',
          id: '80000000-0000-4000-8000-000000000014',
        })
        await page.evaluate(() => {
          window.__captureState.runStatus = 'COMPLETED'
        })
        await run.locator('.run-workspace__primary[data-state=COMPLETED]').waitFor()
        if (onlyArgument === '--only=handoff-loop')
          await capture('handoff-linked-run-1280-graphite')
        await run.getByRole('button', { name: 'View Changes' }).click()
        await run.getByText('Deterministic Diff', { exact: true }).waitFor()
        await run.getByRole('button', { name: 'Close Run workspace' }).click()
        const files = await focus('Changed Files')
        await files.surface
          .getByRole('navigation', { name: 'Workspace files' })
          .getByRole('button', { name: /RunWorkspace.tsx/ })
          .press('Enter')
        await files.surface.getByRole('button', { name: 'Preview selected Source' }).press('Enter')
        await files.surface.getByRole('region', { name: 'Selected Source preview' }).waitFor()
        await leaveFocus(files)
        await page.getByRole('button', { name: 'Quick Look' }).press('Enter')
        await page.getByRole('dialog', { name: /Quick Look/ }).waitFor()
        await page.keyboard.press('Escape')
        await page.keyboard.press('Control+,')
        await page.getByRole('dialog', { name: 'Appearance' }).waitFor()
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('.canvas-node').count(), 6)
        if (onlyArgument === '--only=handoff-artifact') {
          const conversation = await focus('Conversation')
          await conversation.surface.getByRole('tab', { name: 'Sources', exact: true }).click()
          const sources = conversation.surface.getByRole('region', { name: 'Project Sources' })
          const initialCount = await sources.locator('.source-list li').count()
          await sources.getByRole('button', { name: 'Add', exact: true }).click()
          await sources.getByRole('combobox', { name: 'Source type' }).selectOption('RUN_RESULT')
          const runId = await page.evaluate(() => window.__ev14C.handoff.runId)
          await sources.getByRole('textbox', { name: 'Source origin reference' }).fill(runId)
          await sources.getByRole('button', { name: 'Add Source' }).click()
          await sources.locator('.source-list li').nth(initialCount).waitFor()
          await sources
            .locator('.source-list li')
            .last()
            .getByRole('button', { name: /Open origin/ })
            .click()
          const provenance = sources.locator('.source-detail')
          await provenance.getByText(/RunWorkspace\.tsx/).waitFor()
          const content = await provenance.locator('pre').innerText()
          assert(
            content.includes(runId) && content.includes('exit 0') && content.includes('run.diff'),
          )
          await capture('run-result-reusable-source-1280-graphite')
          observations.push({
            contractId: 'C10',
            runId,
            rendererArtifactSource: true,
            contentSha256: await page.evaluate(() => window.__ev14C.handoff.artifactHash),
          })
          await leaveFocus(conversation)
        }
      }
    })
  } else {
    for (const width of [1600, 1440, 1280, 1024, 900, 720, 640])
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
          await page
            .getByRole('article', { name: 'Implementation Brief node', exact: true })
            .click()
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
            assert.equal(
              await item.surface.getByRole('region', { name: 'Selected file' }).count(),
              1,
            )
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
            assert(
              (await editor.boundingBox())?.height >= 350,
              'Note working area remains practical',
            )
            if (width === 1280) {
              await capture(`focus-${kind}-${width}-graphite`)
              await editor.fill('# Unsaved EV14-C draft')
              await leaveFocus(item)
              const again = await focus(title)
              assert.equal(
                await again.surface.getByRole('textbox', { name: 'Note Markdown' }).inputValue(),
                '# Unsaved EV14-C draft',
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
        async () =>
          sidebar().getByRole('button', { name: 'Permission Center', exact: true }).click(),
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
            .evaluate((el) =>
              Promise.all(el.getAnimations().map((animation) => animation.finished)),
            )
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
      await page.getByLabel('Instruction').fill('Review deterministic EV14-C regression fixture.')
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
    await check('Three-theme three-density focus and reduced motion', async () => {
      for (const theme of ['Graphite', 'Pure Light', 'True Black'])
        for (const density of ['Comfortable', 'Compact', 'Spacious']) {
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
          await inspector
            .getByRole('button', { name: 'Close inspector', exact: true })
            .press('Enter')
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
        .fill('# EV14-C continuity draft')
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
        '# EV14-C continuity draft',
      )
      await containTabs(again.surface)
      await leaveFocus(again)
      const browserFocus = await focus('Browser')
      await leaveFocus(browserFocus)
      assert.equal(
        await page.evaluate(() => window.__ev14C.browserMutations),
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
      const targetNode = page.getByRole('article', {
        name: 'Implementation Brief node',
        exact: true,
      })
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
      assert.equal(
        await page.locator('.react-flow__edge').count(),
        1,
        'Cancellation creates no edge',
      )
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
        assert.equal(
          await sidebar().getAttribute('data-collapsed'),
          width === 640 ? 'true' : 'false',
        )
      }
      assert(
        await page.evaluate(() =>
          window.__ev14C.navigationCommands.some((item) => item.type === 'PREFERENCES'),
        ),
        'Preference sent through existing API',
      )
    })
  }
} finally {
  const assetIndex = await readFile(join(desktop, 'dist/index.html'))
  const hashes = Object.fromEntries(
    await Promise.all(
      screenshots.map(async (name) => [name, sha256(await readFile(join(output, name)))]),
    ),
  )
  const result = {
    evidenceKind: 'DETERMINISTIC_OFFLINE_CHROMIUM_RENDERER_NOT_NATIVE_OR_PROVIDER_CERTIFICATION',
    evidenceLane: 'RENDERER',
    evidencePurpose: 'EV14_C_RENDERER_REGRESSION',
    collection: onlyArgument ? 'FOCUSED_PROVENANCE_RECHECK' : 'BROAD_ONCE',
    runId,
    sourceCommit,
    capturedAt: new Date().toISOString(),
    browser: browser.version(),
    buildIndexSha256: sha256(assetIndex),
    fixtureSourceSha256LF: fixtureSources.map((source) => sha256(source.replaceAll('\r\n', '\n'))),
    scriptSha256: sha256(await readFile(import.meta.filename)),
    checks,
    observations,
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
