import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

const root = resolve(import.meta.dirname, '..')

/** Test files that use the Node test runner (node:test) instead of Vitest. */
export function nodeTestFiles() {
  const found = []
  const walk = directory => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'dist-electron' || entry.name.startsWith('.')) continue
      const path = join(directory, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (/\.test\.mjs$/u.test(entry.name) && /from ['"]node:test['"]/u.test(readFileSync(path, 'utf8'))) found.push(relative(root, path).split(sep).join('/'))
    }
  }
  walk(join(root, 'apps'))
  walk(join(root, 'packages'))
  return found.sort()
}

if (process.argv[1] === import.meta.filename) {
  const { spawnSync } = await import('node:child_process')
  const files = nodeTestFiles()
  const result = spawnSync(process.execPath, ['--test', ...files], { cwd: root, stdio: 'inherit' })
  process.exit(result.status ?? 1)
}
