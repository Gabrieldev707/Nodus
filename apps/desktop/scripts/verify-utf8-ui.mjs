/* global console, process */
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, extname, resolve } from 'node:path'

const mojibakeChecks = Object.freeze([
  [/\uFFFD/u, 'Unicode replacement character'],
  [/(?:Ã.|Â.|â€|â†|ðŸ|ï¿½)/u, 'UTF-8 text decoded as Windows-1252'],
])

export function inspectUtf8UiText(text) {
  return mojibakeChecks.filter(([pattern]) => pattern.test(text)).map(([, label]) => label)
}

async function filesUnder(path) {
  const entries = await readdir(path, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    const child = resolve(path, entry.name)
    if (entry.isDirectory()) files.push(...await filesUnder(child))
    else if (['.ts', '.tsx', '.css', '.js'].includes(extname(entry.name))) files.push(child)
  }
  return files
}

async function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
  const targets = [
    resolve(root, 'apps/desktop/src/appearance'),
    resolve(root, 'apps/desktop/src/canvas'),
    resolve(root, 'apps/desktop/src/environment'),
    resolve(root, 'apps/desktop/src/navigation'),
    resolve(root, 'apps/desktop/src/notifications'),
    resolve(root, 'apps/desktop/src/spatial'),
    resolve(root, 'apps/desktop/src/usage'),
  ]
  const files = [resolve(root, 'apps/desktop/src/App.tsx')]
  for (const target of targets) files.push(...await filesUnder(target))
  try { files.push(...await filesUnder(resolve(root, 'apps/desktop/dist/assets'))) } catch { /* Source audit can run before build. */ }
  const failures = []
  let portugueseSampleFound = false
  for (const file of files) {
    const text = await readFile(file, 'utf8')
    if (text.includes('ação')) portugueseSampleFound = true
    for (const problem of inspectUtf8UiText(text)) failures.push(`${file}: ${problem}`)
  }
  if (!portugueseSampleFound) failures.push('Expected UTF-8 Portuguese sample "ação" was not found in the audited UI or bundle.')
  if (failures.length) {
    console.error(failures.join('\n'))
    process.exitCode = 1
    return
  }
  console.log(`UTF-8 UI audit PASS: ${files.length} files; Portuguese sample preserved.`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
