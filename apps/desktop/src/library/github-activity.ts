import type { GitHubObject } from '../../electron/shared/github.js'

/** A bounded branch sample, never an account contribution total. Dates use UTC. */
export function aggregateCommitActivity(commits: readonly GitHubObject[], year: number) {
  const counts = new Map<string, number>(), seen = new Set<string>()
  let invalidDates = 0
  for (const commit of commits) {
    if (commit.kind !== 'COMMIT' || seen.has(commit.objectId)) continue
    seen.add(commit.objectId)
    const raw = commit.content.split('\n').at(-1)?.replace(/^Date: /u, '') ?? ''
    const stamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/u.test(raw) ? Date.parse(raw) : NaN
    if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== raw.slice(0, 10) && raw.endsWith('Z')) { invalidDates++; continue }
    const date = new Date(stamp).toISOString().slice(0, 10)
    if (date.startsWith(`${year}-`)) counts.set(date, (counts.get(date) ?? 0) + 1)
  }
  const start = Date.UTC(year, 0, 1), end = Date.UTC(year + 1, 0, 1), offset = new Date(start).getUTCDay()
  const days = Array.from({ length: (end - start) / 86400000 }, (_, index) => {
    const date = new Date(start + index * 86400000).toISOString().slice(0, 10)
    return { date, count: counts.get(date) ?? null, column: Math.floor((index + offset) / 7) + 1, row: (index + offset) % 7 + 1 }
  })
  return { days, invalidDates, total: [...counts.values()].reduce((sum, count) => sum + count, 0), max: Math.max(1, ...counts.values()), sample: seen.size }
}
