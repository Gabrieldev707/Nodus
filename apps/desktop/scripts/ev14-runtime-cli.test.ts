import { test, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'

test('actual adapter refuses acceptance before fixture construction or native launch', () => {
  const result = spawnSync(process.execPath, [resolve('apps/desktop/scripts/qualify-ev14-a-runtime.mjs'), '--acceptance'], { encoding: 'utf8' })
  expect(result.status).toBe(2)
  expect(result.stdout.trim()).toBe('EV14_A_DRY_RUN_ONLY')
  expect(result.stderr).toBe('')
})
test('single Palette entry refuses acceptance and unqualified modes before fixture construction', () => {
  for (const mode of ['--acceptance', '--dry-run']) {
    const result = spawnSync(process.execPath, [resolve('apps/desktop/scripts/qualify-ev14-a-palette.mjs'), mode], { encoding: 'utf8' })
    expect(result.status).toBe(2)
    expect(result.stdout.trim()).toBe('EV14_A_PALETTE_ONE_NON_ACCEPTANCE_ONLY')
    expect(result.stderr).toBe('')
  }
})
