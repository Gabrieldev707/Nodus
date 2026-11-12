import { Button } from '../appearance/Button.js'
import { getLocale, t, useLocale } from '../i18n/i18n.js'
import { useEffect, useState } from 'react'
import { DatabaseBackup, FolderOpen, RotateCcw } from 'lucide-react'
import type { BackupPreview, BackupState } from '../../electron/shared/backup.js'

import { NavigationDialog } from '../navigation/NavigationDialogs.js'

const when = (iso: string) => new Date(iso).toLocaleString(getLocale(), { dateStyle: 'medium', timeStyle: 'short' })
const size = (bytes: number) => bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`

function Summary({ preview }: { preview: BackupPreview }) {
  useLocale()
  return <dl className="bundle-summary">
    <div><dt>{t('backup.createdAt')}</dt><dd>{when(preview.createdAt)}</dd></div>
    <div><dt>{t('backup.version')}</dt><dd>{preview.appVersion}</dd></div>
    <div><dt>{t('backup.projects')}</dt><dd>{preview.projects}</dd></div>
    <div><dt>{t('backup.files')}</dt><dd>{preview.files} · {size(preview.bytes)}</dd></div>
    <div><dt>{t('backup.credentials')}</dt><dd>{t('backup.notIncluded')}</dd></div>
    <div><dt>{t('backup.integrity')}</dt><dd>{t('backup.verified')}</dd></div>
  </dl>
}

/** Known failures carry a code prefix; anything else is shown as a generic, localized failure. */
function backupErrorMessage(cause: unknown): string {
  const code = cause instanceof Error ? /BACKUP_[A-Z_]+/u.exec(cause.message)?.[0] : undefined
  const key = code ? `backup.error.${code}` : null
  return key && t(key as Parameters<typeof t>[0]) !== key ? t(key as Parameters<typeof t>[0]) : t('backup.failed')
}

export function ProfileBackupDialog({ onClose, onBack }: { onClose: () => void; onBack?: (() => void) | undefined }) {
  useLocale()
  const [state, setState] = useState<BackupState | null>(null)
  const [candidate, setCandidate] = useState<BackupPreview | null>(null)
  const [busy, setBusy] = useState<'create' | 'preview' | 'schedule' | 'cancel' | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const refresh = () => window.nodus?.backup.state().then(setState).catch(() => setState(null))
  useEffect(() => { void refresh() }, [])
  const run = async <Value,>(kind: NonNullable<typeof busy>, action: () => Promise<Value>, complete: (value: Value) => void) => {
    setBusy(kind); setError(null); setMessage(null)
    try { complete(await action()); await refresh() } catch (cause) { setError(backupErrorMessage(cause)) } finally { setBusy(null) }
  }
  const pending = state?.pendingRestore

  return <NavigationDialog size="M" family="settings" title={t('backup.title')} onClose={onClose} onBack={onBack}>
    <p className="bundle-intro"><DatabaseBackup />{t('backup.intro')}</p>
    <p role="note" className="bundle-warning">{t('backup.warning')}</p>
    <p>{state?.lastBackup ? t('backup.lastBackup', { date: when(state.lastBackup.at) }) : t('backup.never')}</p>
    {state?.lastRestore ? <p>{t('backup.lastRestore', { date: when(state.lastRestore.at), path: state.lastRestore.previousDataPath })}</p> : null}
    {state?.failedRestore && !pending ? <p role="alert" className="permission-error">{t('backup.restoreFailed', { reason: state.failedRestore.reason })}</p> : null}

    <div className="bundle-actions">
      <Button variant="primary" disabled={Boolean(busy)} type="button" onClick={() => void run('create', () => window.nodus!.backup.create(), value => { if (value) setMessage(t('backup.created', { path: value.path })) })}><DatabaseBackup />{t('backup.create')}</Button>
      <Button variant="secondary" disabled={Boolean(busy) || Boolean(pending)} type="button" onClick={() => void run('preview', () => window.nodus!.backup.previewRestore(), value => setCandidate(value))}><FolderOpen />{t('backup.choose')}</Button>
    </div>

    {candidate && !pending ? <section className="bundle-candidate">
      <h3>{t('backup.reviewTitle')}</h3>
      <Summary preview={candidate} />
      <p>{t('backup.restoreExplain')}</p>
      <Button variant="destructive" disabled={Boolean(busy)} type="button" onClick={() => void run('schedule', () => window.nodus!.backup.scheduleRestore(), () => setCandidate(null))}><RotateCcw />{t('backup.schedule')}</Button>
    </section> : null}

    {pending ? <section className="bundle-candidate">
      <h3>{t('backup.pendingTitle')}</h3>
      <p>{t('backup.pendingExplain', { date: when(pending.backupCreatedAt) })}</p>
      <div className="bundle-actions">
        <Button variant="primary" disabled={Boolean(busy)} type="button" onClick={() => void window.nodus!.backup.restart()}><RotateCcw />{t('backup.restart')}</Button>
        <Button variant="ghost" disabled={Boolean(busy)} type="button" onClick={() => void run('cancel', () => window.nodus!.backup.cancelRestore(), () => setMessage(t('backup.cancelled')))}>{t('backup.cancel')}</Button>
      </div>
    </section> : null}

    {busy ? <p role="status">{busy === 'create' ? t('backup.creating') : busy === 'preview' ? t('backup.verifying') : busy === 'schedule' ? t('backup.preparing') : t('backup.cancelling')}</p> : null}
    {message ? <p role="status" className="bundle-success">{message}</p> : null}
    {error ? <p role="alert" className="permission-error">{error}</p> : null}
  </NavigationDialog>
}
