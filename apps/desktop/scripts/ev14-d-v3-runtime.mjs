import process from 'node:process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { hashBytes } from './ev14-d-contract.mjs'

export async function readV3RuntimeIdentity(root) {
  const paths = { node: process.execPath,
    chrome: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    electron: resolve(root, 'apps/desktop/node_modules/electron/dist/electron.exe') }
  const binaries = {}
  for (const [name, path] of Object.entries(paths)) binaries[name] = hashBytes(await readFile(path))
  return { platform: process.platform, arch: process.arch, nodeVersion: process.versions.node,
    electronVersion: (await readFile(resolve(root, 'apps/desktop/node_modules/electron/dist/version'), 'utf8')).trim(),
    binaries }
}

export function validateV3RuntimeIdentity(expected, actual) {
  for (const field of ['platform', 'arch', 'nodeVersion', 'electronVersion']) {
    if (!expected?.[field] || expected[field] !== actual[field]) throw new Error(`TOOLING_MISMATCH:RUNTIME_${field}`)
  }
  for (const name of ['node', 'chrome', 'electron']) {
    if (!/^[a-f0-9]{64}$/.test(expected?.binaries?.[name]) || expected.binaries[name] !== actual.binaries?.[name]) {
      throw new Error(`TOOLING_MISMATCH:RUNTIME_${name}`)
    }
  }
  return true
}

export async function verifyV3RuntimeIdentity(root, expected) {
  return validateV3RuntimeIdentity(expected, await readV3RuntimeIdentity(root))
}
