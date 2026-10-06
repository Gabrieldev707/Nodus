import fs from 'node:fs/promises'
import process from 'node:process'
import console from 'node:console'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const runtime = process.env.NODUS_COMPILED_DESKTOP
const output = process.env.NODUS_PACKAGE_OUTPUT
if (!runtime || !output) throw new Error('Set NODUS_COMPILED_DESKTOP and a new NODUS_PACKAGE_OUTPUT directory')
const target = path.resolve(output)
if (target === repo || target.startsWith(repo + path.sep)) throw new Error('Packaging output must be outside the frozen checkout')
await fs.mkdir(path.dirname(target), { recursive: true })
await fs.mkdir(target) // Never replace an existing package, data directory or profile.
const metadata = JSON.parse(await fs.readFile(repo + '/release/desktop.json', 'utf8'))
const electronRoot = await fs.realpath(repo + '/apps/desktop/node_modules/electron/dist')
await fs.cp(electronRoot, target, { recursive: true, dereference: true })
await fs.rename(target + '/electron.exe', target + '/Nodus.exe')
await fs.rm(target + '/resources/default_app.asar', { force: true })
const application = target + '/resources/app'
await fs.mkdir(application, { recursive: true })
for (const folder of ['dist', 'dist-electron']) await fs.cp(runtime + '/' + folder, application + '/' + folder, { recursive: true, dereference: true })
await fs.writeFile(application + '/package.json', JSON.stringify({ name: 'nodus', productName: metadata.productName, version: metadata.version, private: true, type: 'module', main: 'dist-electron/main/index.js' }, null, 2) + '\n')
const packages = new Map()
async function resolvePackage(name, from) {
  if (name.startsWith('@nodus/')) return await fs.realpath(runtime + '/node_modules/' + name)
  const require = createRequire(from + '/package.json')
  try { return path.dirname(require.resolve(name + '/package.json')) } catch {
    let directory = path.dirname(require.resolve(name))
    while (directory !== path.dirname(directory)) {
      try { const manifest = JSON.parse(await fs.readFile(directory + '/package.json', 'utf8')); if (manifest.name === name) return directory } catch { /* ascend to the actual package root */ }
      directory = path.dirname(directory)
    }
    throw new Error('Package root not found: ' + name)
  }
}
async function include(name, from, parent = application) {
  const original = await resolvePackage(name, from)
  const manifest = JSON.parse(await fs.readFile(original + '/package.json', 'utf8'))
  const installed = packages.get(name)
  if (installed === manifest.version) return
  const destination = (installed ? parent : application) + '/node_modules/' + name
  if (!installed) packages.set(name, manifest.version)
  await fs.mkdir(path.dirname(destination), { recursive: true })
  await fs.cp(original, destination, {
    recursive: true, dereference: true,
    filter: source => !path.relative(original, source).split(path.sep).includes('node_modules'),
  })
  if (name.startsWith('@nodus/')) {
    // Product package metadata is generated; historical manifests stay frozen.
    manifest.version = metadata.version
    delete manifest.scripts; delete manifest.devDependencies
    await fs.writeFile(destination + '/package.json', JSON.stringify(manifest, null, 2) + '\n')
  }
  for (const dependency of Object.keys(manifest.dependencies ?? {})) await include(dependency, original, destination)
}
for (const name of ['@nodus/core', '@nodus/domain', '@nodus/orchestration', '@nodus/terminal-runtime']) await include(name, runtime)
// Apply approved artwork only to this newly created, unsigned Windows package.
if (process.platform === 'win32') execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'RemoteSigned', '-File', repo + '/scripts/set-windows-icon.ps1', '-ExecutablePath', target + '/Nodus.exe', '-IconPath', application + '/dist/brand/nodus-app-icon-light.ico'], { stdio: 'inherit' })
await fs.copyFile(repo + '/release/desktop.json', target + '/RELEASE.json')
await fs.writeFile(target + '/PACKAGE.json', JSON.stringify({ ...metadata, selfContained: true, application: 'resources/app', runtimePackages: [...packages.entries()].map(([name, version]) => ({ name, version: name.startsWith('@nodus/') ? metadata.version : version })), qualifications: ['Unsigned Windows directory package', 'No installer or automatic updater', 'CLI executors require separately installed authorized tools', 'User data remains in the selected Electron userData profile; package deletion is not data deletion'] }, null, 2) + '\n')
console.log(JSON.stringify({ packaged: target, version: metadata.version, packages: packages.size }))
