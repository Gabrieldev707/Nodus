/* global process */
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { performance } from 'node:perf_hooks'
import { createCoreApplication } from '@nodus/core'
import { loadCanonicalFixtureArtifact, seedCanonicalDatabase } from './ev12-performance-fixture.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = join(resolve(desktop, '../..'), 'docs/evidence/ev12/classificatory-performance-remediation', `core-profile-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const temporaryRoot = await mkdtemp(join(tmpdir(), 'nodus-ev12-core-profile-'))
const workspaceRoot = join(temporaryRoot, 'workspace')
await mkdir(workspaceRoot)
const record = { diagnosticOnly: true, classificatory: false, evidence, components: {}, createdAt: new Date().toISOString() }
let core
try {
  const artifact = await loadCanonicalFixtureArtifact()
  await seedCanonicalDatabase({ databasePath: join(temporaryRoot, 'nodus.sqlite'), variant: 'recovery', workspaceRoot })
  core = createCoreApplication({ databasePath: join(temporaryRoot, 'nodus.sqlite') })
  core.start()
  const dependencies = core.environmentService.dependencies
  for (const key of ['git', 'catalog', 'listProfiles', 'snapshotUsage', 'listRecentActivity', 'activityTargetNodes', 'listRuns', 'listRunResults']) {
    const target = key === 'git' ? dependencies.git : dependencies
    const method = key === 'git' ? 'projectInfo' : key
    const original = target[method].bind(target)
    target[method] = (...args) => {
      const started = performance.now()
      const value = original(...args)
      if (value && typeof value.then === 'function') return value.finally(() => { (record.components[key] ??= []).push(performance.now() - started) })
      ;(record.components[key] ??= []).push(performance.now() - started)
      return value
    }
  }
  const projectId = artifact.fixture.projects[0].id
  for (let index = 0; index < 2; index++) {
    const started = performance.now()
    const snapshot = await core.environmentService.snapshot(projectId)
    record[`snapshot${index + 1}`] = { durationMs: performance.now() - started, activityCount: snapshot.activity.length,
      recoveryActivityCount: snapshot.activity.filter(item => item.summary.includes('Workspace recovered')).length,
      adapters: snapshot.adapters.map(item => ({ id: item.id, state: item.state })) }
  }
  record.status = 'PROFILE_CAPTURED'
} catch (error) {
  record.status = 'DIAGNOSTIC_STOP'
  record.error = String(error)
  process.exitCode = 1
} finally {
  if (core) await core.stop().catch(error => { record.stopError = String(error) })
  const absolute = resolve(temporaryRoot)
  if (absolute.startsWith(resolve(tmpdir()) + sep) && absolute.split(sep).at(-1)?.startsWith('nodus-ev12-core-profile-')) {
    await rm(absolute, { recursive: true, force: false }).catch(error => { record.cleanupError = String(error) })
  }
  await writeFile(join(evidence, 'profile.json'), `${JSON.stringify(record, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(record)}\n`)
}
