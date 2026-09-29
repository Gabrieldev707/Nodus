/* global process */
import { readFile, stat, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { DatabaseSync } from 'node:sqlite'

const evidence = resolve(process.argv[2] ?? '')
const source = JSON.parse(await readFile(join(evidence, 'result.json'), 'utf8'))
if (source.diagnosticOnly !== true || !evidence.includes('root-cause-deep-diagnostic')) throw new Error('Expected EV12 diagnostic evidence')
const output = { diagnosticOnly: true, readOnly: true, source: evidence, databases: [] }
for (const observation of source.observations) {
  const variant = observation.metric === 'activityAfterRecovery' ? 'recovery' : 'primary'
  const path = join(observation.fixtureRoot, variant, 'nodus.sqlite')
  const database = new DatabaseSync(path, { readOnly: true })
  try {
    const projectId = database.prepare('SELECT id FROM projects ORDER BY id LIMIT 1').get()?.id
    const count = table => database.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get().count
    const query = 'SELECT id, project_id, type, summary, entity_type, entity_id, metadata, occurred_at FROM activity_events WHERE project_id = ? ORDER BY occurred_at DESC, id DESC LIMIT 1000'
    const plan = database.prepare(`EXPLAIN QUERY PLAN ${query}`).all(projectId)
    const started = performance.now()
    const rows = database.prepare(query).all(projectId)
    const queryMs = performance.now() - started
    const files = {}
    for (const suffix of ['', '-wal', '-shm']) {
      try { files[suffix || 'db'] = (await stat(path + suffix)).size } catch { files[suffix || 'db'] = null }
    }
    const pendingRequest = observation.pendingTimeline?.requestId
      ? database.prepare('SELECT id, created_at, status FROM permission_requests WHERE id = ?').get(observation.pendingTimeline.requestId)
      : null
    output.databases.push({ metric: observation.metric, ordinal: observation.ordinal, databasePath: path, projectId,
      journalMode: database.prepare('PRAGMA journal_mode').get(), files,
      counts: { activityEvents: count('activity_events'), permissionRequests: count('permission_requests'), permissionRules: count('permission_rules'), projectActivityEvents: rows.length },
      activityQuery: { rows: rows.length, durationMs: queryMs, explain: plan },
      recoveryEvents: rows.filter(row => row.type === 'WORKSPACE_RECOVERED').length, pendingRequest,
    })
  } finally { database.close() }
}
await writeFile(join(evidence, 'sqlite-readonly-profile.json'), `${JSON.stringify(output, null, 2)}\n`)
process.stdout.write(`${JSON.stringify(output.databases.map(item => ({ metric: item.metric, ordinal: item.ordinal, counts: item.counts, activityQuery: item.activityQuery, recoveryEvents: item.recoveryEvents })))}\n`)
