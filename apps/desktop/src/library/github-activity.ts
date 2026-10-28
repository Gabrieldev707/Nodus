import type { GitHubYearlyActivity } from '../../electron/shared/github.js'

/** Unknown remains distinct from proven zero, including incomplete API coverage. */
export function yearlyCalendar(activity: GitHubYearlyActivity) {
  const start = Date.UTC(activity.year, 0, 1), end = Date.UTC(activity.year + 1, 0, 1), offset = new Date(start).getUTCDay()
  return Array.from({ length: (end - start) / 86400000 }, (_, index) => {
    const date = new Date(start + index * 86400000).toISOString().slice(0, 10)
    return { date, count: activity.counts[date] ?? (activity.complete && activity.semantics === 'COMMITS' ? 0 : null), column: Math.floor((index + offset) / 7) + 1, row: (index + offset) % 7 + 1 }
  })
}
