/* global Buffer, document, location, process, window */

import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { _electron as electron } from 'playwright'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const applicationDirectory = resolve(scriptDirectory, '..')
const evidenceDirectory = process.env.NODUS_EVIDENCE_DIR ?? resolve(applicationDirectory, '..', '..', 'docs', 'evidence')
const workspaceDirectory = resolve(applicationDirectory, '..', '..')
await mkdir(evidenceDirectory, { recursive: true })

const pageErrors = []
const electronApplication = await electron.launch({
  executablePath: join(applicationDirectory, 'node_modules', 'electron', 'dist', 'electron.exe'),
  args: [applicationDirectory],
  cwd: workspaceDirectory,
  env: {
    ...process.env,
    NODUS_CANVAS_FIXTURE: '1',
    NODUS_DATA_PATH: ':memory:',
  },
  timeout: 60_000,
})

async function captureNative(path) {
  const base64 = await electronApplication.evaluate(async ({ BrowserWindow }) => {
    const window = BrowserWindow.getAllWindows()[0]
    if (!window) throw new Error('Nodus BrowserWindow is unavailable')
    const image = await window.webContents.capturePage()
    return image.toPNG().toString('base64')
  })
  await writeFile(path, Buffer.from(base64, 'base64'))
}

async function canvasSnapshot(page) {
  return page.evaluate(async () => {
    const [project] = await window.nodus.canvas.listProjects()
    if (!project) throw new Error('Fixture project was not available')
    return window.nodus.canvas.snapshot(project.id)
  })
}

async function waitForValue(page, read, accepts, label) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const value = await read()
    if (accepts(value)) return value
    await page.waitForTimeout(50)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

try {
  const page = await electronApplication.firstWindow({ timeout: 60_000 })
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await page.evaluate(() => window.localStorage.setItem('nodus-theme', 'dark'))
  await page.reload()
  try {
    await page.locator('.canvas-node').first().waitFor({ state: 'visible', timeout: 15_000 })
  } catch (error) {
    const diagnostic = await page.evaluate(async () => ({
      title: document.title,
      url: location.href,
      body: document.body.innerText,
      theme: document.documentElement.dataset.theme,
      bridge: typeof window.nodus,
      projects: window.nodus ? await window.nodus.canvas.listProjects() : null,
    }))
    process.stderr.write(`${JSON.stringify({ event: 'NODUS_GATE6_RENDER_DIAGNOSTIC', diagnostic, pageErrors })}\n`)
    throw error
  }

  const initial = await canvasSnapshot(page)
  if (initial.nodes.length !== 6) throw new Error(`Expected 6 Canvas nodes, received ${initial.nodes.length}`)
  if (initial.connections.length !== 5) throw new Error(`Expected 5 Canvas connections, received ${initial.connections.length}`)

  let previousTransform = ''
  let stableSamples = 0
  for (let sample = 0; sample < 100 && stableSamples < 3; sample += 1) {
    const transform = await page.locator('.react-flow__viewport').getAttribute('style') ?? ''
    const isInitialTransform = transform.includes('translate(0px, 0px) scale(1)')
    stableSamples = !isInitialTransform && transform === previousTransform ? stableSamples + 1 : 0
    previousTransform = transform
    if (stableSamples < 3) await page.waitForTimeout(50)
  }
  if (stableSamples < 3) throw new Error('Canvas viewport did not reach a stable transform')
  await page.evaluate(() => new Promise((resolve) => {
    window.requestAnimationFrame(() => window.requestAnimationFrame(resolve))
  }))

  const darkPath = join(evidenceDirectory, 'gate6-pure-dark.png')
  await captureNative(darkPath)
  await page.getByTitle('Switch to Pure Light').click()
  await page.locator('html[data-theme="light"]').waitFor()
  const lightPath = join(evidenceDirectory, 'gate6-pure-light.png')
  await captureNative(lightPath)

  const viewport = page.locator('.react-flow__viewport')
  const fittedTransform = await viewport.getAttribute('style') ?? ''
  await page.locator('.react-flow__controls-zoomin').click()
  const zoomedTransform = await waitForValue(
    page,
    () => viewport.getAttribute('style'),
    (value) => Boolean(value && value !== fittedTransform),
    'Canvas zoom',
  )
  const pane = await page.locator('.react-flow__pane').boundingBox()
  if (!pane) throw new Error('Canvas pane has no bounding box')
  const panStart = await page.evaluate((bounds) => {
    for (let row = 1; row < 8; row += 1) {
      for (let column = 1; column < 10; column += 1) {
        const x = bounds.x + (bounds.width * column) / 10
        const y = bounds.y + (bounds.height * row) / 8
        if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x, y }
      }
    }
    return null
  }, pane)
  if (!panStart) throw new Error('Canvas has no exposed pane point for pan acceptance')
  const panTarget = { x: panStart.x + 60, y: panStart.y + 40 }
  await page.mouse.move(panStart.x, panStart.y)
  await page.mouse.down()
  await page.mouse.move(panTarget.x, panTarget.y, { steps: 10 })
  await page.mouse.up()
  const pannedTransform = await waitForValue(
    page,
    () => viewport.getAttribute('style'),
    (value) => Boolean(value && value !== zoomedTransform),
    'Canvas pan',
  )
  await page.locator('.react-flow__controls-fitview').click()
  await waitForValue(
    page,
    () => viewport.getAttribute('style'),
    (value) => Boolean(value && value !== pannedTransform),
    'Canvas fit-view reset',
  )

  const firstNode = page.locator('.react-flow__node').first()
  const domNodeId = await firstNode.getAttribute('data-id')
  if (!domNodeId) throw new Error('First Canvas node has no domain id')
  const initialNode = initial.nodes.find((node) => node.id === domNodeId)
  if (!initialNode) throw new Error('Dragged Canvas node is absent from the Core snapshot')
  const before = await firstNode.boundingBox()
  const beforeTransforms = await page.evaluate((nodeId) => ({
    node: document.querySelector(`[data-id="${nodeId}"]`)?.getAttribute('style'),
    viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style'),
  }), domNodeId)
  if (!before) throw new Error('First Canvas node has no bounding box')
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2)
  await page.mouse.down()
  await page.mouse.move(before.x + before.width / 2 + 120, before.y + before.height / 2 + 80, { steps: 12 })
  await page.mouse.up()
  const movedSnapshot = await waitForValue(
    page,
    () => canvasSnapshot(page),
    (snapshot) => {
      const node = snapshot.nodes.find((item) => item.id === domNodeId)
      return Boolean(node && (node.position.x !== initialNode.position.x || node.position.y !== initialNode.position.y))
    },
    'persisted Canvas drag',
  )
  const movedNode = movedSnapshot.nodes.find((node) => node.id === domNodeId)
  if (!movedNode) {
    process.stderr.write(`${JSON.stringify({
      event: 'NODUS_GATE6_DRAG_DIAGNOSTIC',
      initialPosition: initialNode.position,
      initialNodeId: initialNode.id,
      domNodeId,
      persistedPosition: null,
      beforeBox: before,
      afterBox: await firstNode.boundingBox(),
      beforeTransforms,
      afterTransforms: await page.evaluate((nodeId) => ({
        node: document.querySelector(`[data-id="${nodeId}"]`)?.getAttribute('style'),
        viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style'),
      }), domNodeId),
      canvasError: await page.locator('.canvas-error').allInnerTexts(),
    })}\n`)
    throw new Error('Canvas drag did not persist through the narrow IPC boundary')
  }

  const resizeHandle = firstNode.locator('.react-flow__resize-control.handle.bottom.right')
  await resizeHandle.waitFor({ state: 'visible' })
  const resizeBox = await resizeHandle.boundingBox()
  if (!resizeBox) throw new Error('Selected Canvas node resize handle has no bounding box')
  await page.mouse.move(resizeBox.x + resizeBox.width / 2, resizeBox.y + resizeBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(resizeBox.x + resizeBox.width / 2 + 48, resizeBox.y + resizeBox.height / 2 + 36, { steps: 10 })
  await page.mouse.up()
  const resizedSnapshot = await waitForValue(
    page,
    () => canvasSnapshot(page),
    (snapshot) => {
      const node = snapshot.nodes.find((item) => item.id === domNodeId)
      return Boolean(node && (node.size.width !== movedNode.size.width || node.size.height !== movedNode.size.height))
    },
    'persisted Canvas resize',
  )
  const resizedNode = resizedSnapshot.nodes.find((node) => node.id === domNodeId)
  if (!resizedNode) throw new Error('Resized Canvas node is absent from the Core snapshot')

  const note = initial.nodes.find((node) => node.type === 'NOTE')
  const browser = initial.nodes.find((node) => node.type === 'BROWSER')
  if (!note || !browser) throw new Error('Connection acceptance nodes are unavailable')
  const sourceHandle = page.locator(`[data-id="${note.id}"] .canvas-handle--source`)
  const targetHandle = page.locator(`[data-id="${browser.id}"] .canvas-handle--target`)
  const sourceBox = await sourceHandle.boundingBox()
  const targetBox = await targetHandle.boundingBox()
  if (!sourceBox || !targetBox) throw new Error('Canvas connection handles are unavailable')
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 20 })
  await page.mouse.up()
  const connectedSnapshot = await waitForValue(
    page,
    () => canvasSnapshot(page),
    (snapshot) => snapshot.connections.some((connection) =>
      connection.sourceNodeId === note.id && connection.targetNodeId === browser.id,
    ),
    'persisted Canvas connection',
  )

  if (pageErrors.length > 0) throw new Error(`Renderer errors: ${pageErrors.join(' | ')}`)
  process.stdout.write(`${JSON.stringify({
    event: 'NODUS_GATE6_RENDERED_ACCEPTANCE',
    nodes: initial.nodes.length,
    initialConnections: initial.connections.length,
    persistedConnections: connectedSnapshot.connections.length,
    zoomed: zoomedTransform,
    panned: pannedTransform,
    persistedDrag: movedNode.position,
    persistedResize: resizedNode.size,
    themes: ['Pure Dark', 'Pure Light'],
    screenshots: [darkPath, lightPath],
    pageErrors,
  })}\n`)
} finally {
  await electronApplication.close()
}
