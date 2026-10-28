import { enumLabel, useLocale } from '../i18n/i18n.js'
type StatusLabelProps = { readonly value: string; readonly className?: string }

const tone = (value: string) => {
  switch (value.toUpperCase()) {
    case 'RUNNING': case 'ACTIVE': return 'running'
    case 'WAITING': case 'PENDING': case 'ASK': case 'STARTING': case 'STOPPING': case 'CREATED': return 'waiting'
    case 'BLOCKED': return 'blocked'
    case 'FAILED': case 'ERROR': case 'DENY': case 'ORPHANED': return 'failed'
    case 'COMPLETED': case 'AVAILABLE': case 'ALLOW': return 'completed'
    case 'INTERRUPTED': case 'DEGRADED': case 'WARNING': return 'warning'
    default: return 'neutral'
  }
}

export function StatusLabel({ value, className = '' }: StatusLabelProps) {
  useLocale()
  return <span className={`ui-status ${className}`.trim()} data-tone={tone(value)}><span className="ui-status__mark" aria-hidden="true" />{enumLabel(value).toLowerCase()}</span>
}
