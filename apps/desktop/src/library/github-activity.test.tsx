import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import type { GitHubObject, GitHubRepositoryContext } from '../../electron/shared/github.js'
import { setLocalePreference } from '../i18n/i18n.js'
import { aggregateCommitActivity } from './github-activity.js'
import { GitHubActivityCard } from './GitHubActivityCard.js'
const commit = (id: string, date: string): GitHubObject => ({ id, objectId: id, kind: 'COMMIT', repository: 'owner/repo', title: 'Observed commit', content: `sha\nMessage\nAuthor: Actual author\nDate: ${date}`, url: '', retrievedAt: '', account: 'owner' })
const context = (commits: GitHubObject[]): GitHubRepositoryContext => ({ repository: { name: 'repo', fullName: 'owner/repo', owner: 'owner', visibility: 'private', defaultBranch: 'main', updatedAt: '', url: '' }, branch: 'main', branches: [], commits, objects: [], checkedAt: '', limited: false, readmeFound: false, notices: [] })
afterEach(() => setLocalePreference('system'))
describe('bounded truthful GitHub activity', () => {
  it('aggregates UTC dates, deduplicates SHA, excludes invalid dates and preserves unknown days', () => {
    const values = [commit('a', '2026-01-01T00:00:00Z'), commit('a', '2026-01-01T00:00:00Z'), commit('b', '2025-12-31T22:30:00-03:00'), commit('c', 'Unknown'), commit('d', '2026-02-30T00:00:00Z')]
    const value = aggregateCommitActivity(values, 2026)
    expect(value.days).toHaveLength(365); expect(value.days[0]?.count).toBe(2)
    expect(value.days[1]?.count).toBeNull(); expect(value.invalidDates).toBe(2); expect(value.total).toBe(2)
    expect(aggregateCommitActivity([], 2024).days).toHaveLength(366)
  })
  it.each(['en', 'pt-BR'] as const)('has loading, selection, empty, partial and error states in %s without fabricated squares', async locale => {
    await setLocalePreference(locale)
    const html = (ctx: GitHubRepositoryContext | null, loading = false, error: string | null = null) => renderToStaticMarkup(<GitHubActivityCard context={ctx} loading={loading} error={error} year={2026} />)
    expect(html(null, true)).toContain('aria-busy="true"'); expect(html(null, true)).not.toContain('data-count=')
    expect(html(null)).not.toContain('data-count='); expect(html(null, false, 'NETWORK_ERROR')).toContain('role="alert"')
    const empty = html(context([])); expect(empty).not.toContain('data-level="1" style='); expect(empty).toContain(locale === 'en' ? 'No commits from 2026' : 'Nenhum commit de 2026')
    const partial = html(context([commit('a', '2026-10-08T10:00:00Z')]))
    expect(partial).toContain(locale === 'en' ? 'Partial sample' : 'Amostra parcial'); expect(partial).toContain('data-count="1"')
    expect(partial).toContain('data-count="unknown"'); expect(partial).toContain('tabindex="0"'); expect(partial).not.toContain('GitHub Contributions')
  })
})
