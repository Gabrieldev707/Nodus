import { GitCommitHorizontal } from 'lucide-react'
import { useState } from 'react'
import type { GitHubYearlyActivity } from '../../electron/shared/github.js'
import { Button } from '../appearance/Button.js'
import { getLocale, t, useLocale } from '../i18n/i18n.js'
import { githubError } from './GitHubConnectionCard.js'
import { yearlyCalendar } from './github-activity.js'

export function GitHubActivityCard({ activity, repository, year, loading, error, onAccount, onYear, onRefresh }: { activity: GitHubYearlyActivity | null; repository: string | null; year: number; loading: boolean; error: string | null; onAccount(): void; onYear(year: number): void; onRefresh(): void }) {
  useLocale()
  const [focused, setFocused] = useState(0)
  const days = activity ? yearlyCalendar(activity) : [], months = days.filter(day => day.date.endsWith('-01'))
  const maximum = Math.max(1, ...days.map(day => day.count ?? 0)), years = [...new Set([year, ...(activity?.years ?? [new Date().getUTCFullYear(), new Date().getUTCFullYear()-1, new Date().getUTCFullYear()-2])])].sort((a,b) => b-a)
  const label = (day: typeof days[number]) => new Intl.DateTimeFormat(getLocale(), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day.date+'T00:00:00Z')) + ': ' + (day.count === null ? t('target.activityUnknown') : t(repository ? 'yearly.commitCount' : 'yearly.contributionCount', { count: day.count }))
  return <section className="github-activity-card library-card" aria-labelledby="github-activity-title" aria-busy={loading} data-scope={repository ? 'repository' : 'account'} data-complete={activity?.complete ?? false}>
    <header><h3 id="github-activity-title"><GitCommitHorizontal aria-hidden="true" />{t('yearly.title')}</h3><div className="github-activity-actions"><label>{t('yearly.year')} <select aria-label={t('yearly.year')} value={year} onChange={event => onYear(Number(event.target.value))}>{years.map(y => <option key={y} value={y}>{y}</option>)}</select></label><Button variant="ghost" actionIcon="refresh" type="button" onClick={onRefresh}>{t('gh.refresh')}</Button></div></header>
    <div className="github-activity-scope"><strong>{repository ?? t('yearly.account')}</strong>{repository ? <Button variant="ghost" type="button" onClick={onAccount}>{t('yearly.account')}</Button> : null}</div>
    {loading ? <p role="status">{t('yearly.loading')}</p> : error ? <p role="alert">{error}</p> : activity ? <>
      <p className="github-activity-total">{!activity.pages && !activity.complete ? t('yearly.unavailable') : t(activity.semantics === 'COMMITS' ? 'yearly.commitTotal' : 'yearly.contributionTotal', { count: activity.total, year })}{!activity.complete || activity.stale ? ' · '+t('yearly.partial') : ''}</p>
      <small>{t(activity.semantics === 'COMMITS' ? 'yearly.repositoryHelp' : 'yearly.accountHelp', { account: activity.account, branch: activity.branch ?? '—' })}</small>
      {activity.error ? <p role="alert">{activity.error === 'PAGE_LIMIT' ? t('yearly.pageLimit') : githubError(activity.error)}</p> : null}
      {!activity.complete ? <p>{t('yearly.incomplete')}</p> : null}{activity.stale ? <p>{t('yearly.stale')}</p> : null}
      <div className="github-activity-scroll" tabIndex={0} aria-label={t('yearly.title')}><div className="github-activity-months">{months.map(day => <span key={day.date} style={{ gridColumn: day.column }}>{new Intl.DateTimeFormat(getLocale(), { month:'short', timeZone:'UTC' }).format(new Date(day.date+'T00:00:00Z'))}</span>)}</div>
        <div className="github-activity-chart"><div className="github-activity-weekdays" aria-hidden="true">{[0,2,4,6].map(day => <span key={day} style={{ gridRow: day+1 }}>{new Intl.DateTimeFormat(getLocale(), { weekday:'short', timeZone:'UTC' }).format(new Date(Date.UTC(2026,0,4+day)))}</span>)}</div>
          <div className="github-activity-days" role="group" aria-label={t('target.activityGrid')}>{days.map((day,index) => <button type="button" key={day.date} tabIndex={Math.min(focused,days.length-1) === index ? 0 : -1} aria-label={label(day)} title={label(day)} data-count={day.count ?? 'unknown'} data-level={day.count === null ? 'unknown' : day.count === 0 ? 0 : Math.max(1,Math.ceil(day.count/maximum*4))} style={{ gridColumn:day.column,gridRow:day.row }} onFocus={() => setFocused(index)} onKeyDown={event => {
            const move = { ArrowDown:1,ArrowUp:-1,ArrowRight:7,ArrowLeft:-7 }[event.key]
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? days.length-1 : move === undefined ? null : Math.max(0,Math.min(days.length-1,index+move))
            if(next !== null) { event.preventDefault(); (event.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus() }
          }} />)}</div>
        </div></div>
      <footer><small>{t('gh.checked')} {new Date(activity.checkedAt).toLocaleString()}{activity.cached ? ' · '+t('yearly.cached') : ''}</small><span className="github-activity-legend">{t('target.activityLess')}{[0,1,2,3,4].map(level => <i key={level} data-level={level} aria-hidden="true" />)}{t('target.activityMore')}</span></footer>
      {activity.total === 0 && activity.complete ? <p>{t('yearly.empty')}</p> : null}{activity.retryAt ? <small>{t('yearly.retryAt', { time:new Date(activity.retryAt).toLocaleString() })}</small> : null}
    </> : null}
  </section>
}
