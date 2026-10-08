import { GitCommitHorizontal } from 'lucide-react'
import { useState } from 'react'
import type { GitHubRepositoryContext } from '../../electron/shared/github.js'
import { getLocale, t, useLocale } from '../i18n/i18n.js'
import { aggregateCommitActivity } from './github-activity.js'

export function GitHubActivityCard({ context, loading, error, year = new Date().getUTCFullYear() }: { context: GitHubRepositoryContext | null; loading: boolean; error: string | null; year?: number }) {
  useLocale()
  const [focused, setFocused] = useState(0)
  const activity = aggregateCommitActivity(context?.commits ?? [], year)
  const months = activity.days.filter(day => day.date.endsWith('-01'))
  const label = (day: typeof activity.days[number]) => `${new Intl.DateTimeFormat(getLocale(), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(day.date + 'T00:00:00Z'))}: ${day.count === null ? t('target.activityUnknown') : t('target.activityCount', { count: day.count })}`
  return <section className="github-activity-card library-card" aria-labelledby="github-activity-title" aria-busy={loading}>
    <header><h3 id="github-activity-title"><GitCommitHorizontal aria-hidden="true" />{t('target.activityTitle')}</h3><small>{year} · UTC</small></header>
    {loading ? <p role="status">{t('target.activityLoading')}</p> : error ? <p role="alert">{t('target.activityError')} {error}</p> : !context ? <p>{t('target.activitySelect')}</p> : <>
      <p>{context.repository.fullName} · {context.branch}</p>
      <small>{t('target.activityPartial', { count: activity.sample })}</small>
      <div className="github-activity-scroll" tabIndex={0} aria-label={t('target.activityTitle')}>
        <div className="github-activity-months">{months.map(day => <span key={day.date} style={{ gridColumn: day.column }}>{new Intl.DateTimeFormat(getLocale(), { month: 'short', timeZone: 'UTC' }).format(new Date(day.date + 'T00:00:00Z'))}</span>)}</div>
        <div className="github-activity-chart"><div className="github-activity-weekdays" aria-hidden="true">{[0, 2, 4, 6].map(day => <span key={day} style={{ gridRow: day + 1 }}>{new Intl.DateTimeFormat(getLocale(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + day)))}</span>)}</div>
          <div className="github-activity-days" role="group" aria-label={t('target.activityGrid')}>
            {activity.days.map((day, index) => <button type="button" key={day.date} tabIndex={focused === index ? 0 : -1} aria-label={label(day)} title={label(day)} data-count={day.count ?? 'unknown'} data-level={day.count === null ? 0 : Math.max(1, Math.ceil(day.count / activity.max * 4))} style={{ gridColumn: day.column, gridRow: day.row }} onFocus={() => setFocused(index)} onKeyDown={event => {
              const move = { ArrowDown: 1, ArrowUp: -1, ArrowRight: 7, ArrowLeft: -7 }[event.key]
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? activity.days.length - 1 : move === undefined ? null : Math.max(0, Math.min(activity.days.length - 1, index + move))
              if (next !== null) { event.preventDefault(); (event.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus() }
            }} />)}
          </div>
        </div>
      </div>
      <footer><span>{t('target.activityTotal', { count: activity.total })}</span><span className="github-activity-legend">{t('target.activityLess')}{[1, 2, 3, 4].map(level => <i key={level} data-level={level} aria-hidden="true" />)}{t('target.activityMore')}</span></footer>
      {activity.total === 0 ? <p>{t('target.activityEmpty', { year })}</p> : null}
      {activity.invalidDates ? <p>{t('target.activityInvalidDates', { count: activity.invalidDates })}</p> : null}
      <small>{t('target.activityNoTotals')}</small>
    </>}
  </section>
}
