import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, configDefaults } from 'vitest/config'
import { nodeTestFiles } from './scripts/node-test-files.mjs'

// Files that use node:test run with `pnpm test:node`; everything else stays in Vitest.
// Some harness tests create scratch folders under .tmp/, which is git-ignored and must exist.
mkdirSync(resolve(import.meta.dirname, '.tmp'), { recursive: true })

export default defineConfig({
  test: { exclude: [...configDefaults.exclude, '.claude/**', ...nodeTestFiles()] },
})
