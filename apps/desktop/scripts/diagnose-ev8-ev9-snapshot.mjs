/* global performance, process */
import { resolve } from 'node:path'
import { createCoreApplication } from '@nodus/core'

const databasePath = resolve(process.argv[2] ?? '')
if (!process.argv[2]) throw new Error('database path is required')
const core = createCoreApplication({ databasePath })
core.start()
try {
  const [project] = core.projectService.list()
  if (!project) throw new Error('fixture project not found')
  const samples = []
  for (let index = 0; index < 8; index += 1) {
    const started = performance.now()
    const snapshot = await core.environmentService.snapshot(project.id)
    samples.push({ index, durationMs: performance.now() - started, processes: snapshot.processes.length, runs: snapshot.runs.length, activity: snapshot.activity.length })
  }
  process.stdout.write(`${JSON.stringify({ databasePath, samples }, null, 2)}\n`)
} finally { await core.stop() }
