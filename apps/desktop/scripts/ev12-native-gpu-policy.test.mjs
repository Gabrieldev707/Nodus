import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')

test('EV12 native evidence does not disable product GPU acceleration', async () => {
  const main = await readFile(resolve(desktop, 'electron/main/index.ts'), 'utf8')
  assert.doesNotMatch(main, /disableHardwareAcceleration\s*\(/u)
  assert.doesNotMatch(main, /--disable-(?:gpu|gpu-compositing|software-rasterizer)/u)
})
