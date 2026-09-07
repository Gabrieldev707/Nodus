import { access, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const desktop = join(root, 'apps', 'desktop')

await Promise.all([
  access(join(desktop, 'dist-electron', 'main', 'index.js')),
  access(join(desktop, 'dist-electron', 'preload', 'index.cjs')),
  access(join(desktop, 'dist', 'index.html')),
])

const renderer = await readFile(join(desktop, 'dist', 'index.html'), 'utf8')

if (!renderer.includes('Content-Security-Policy')) {
  throw new Error('Production renderer is missing its Content Security Policy')
}

process.stdout.write('Verified Electron main, CommonJS preload, renderer, and CSP artifacts.\n')
