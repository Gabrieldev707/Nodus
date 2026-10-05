import { t, useLocale } from '../i18n/i18n.js'

/** Preserve the complete observed error without making backend diagnostics the headline. */
export function TechnicalError({ message, detail }: { message: string; detail: string }) {
  useLocale()
  return <div className="technical-error"><p className="inspector-error" role="status">{message}</p><details><summary>{t('polish.technicalDetails')}</summary><pre tabIndex={0}>{detail}</pre></details></div>
}
