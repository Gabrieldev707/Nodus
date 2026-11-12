import { ExternalLink, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { GitHubErrorCode, GitHubStatus } from '../../electron/shared/github.js'
import { Button } from '../appearance/Button.js'
import { GitHubMark } from '../navigation/Sidebar.js'
import { t, useLocale } from '../i18n/i18n.js'
import { userMessage } from '../i18n/user-message.js'

export function githubError(error: unknown): string {
  const value = typeof error === 'string' ? error : error instanceof Error ? userMessage(error) : ''
  const codes: GitHubErrorCode[] = ['AUTH_FAILED', 'SCOPE_DENIED', 'NETWORK_ERROR', 'RATE_LIMIT', 'REPO_NOT_FOUND', 'REPO_ACCESS_DENIED', 'REMOTE_UNAVAILABLE', 'CONFIG_ERROR']
  const code = codes.find(code => value.endsWith(code)) ?? 'REMOTE_UNAVAILABLE'
  return t(`gh.error.${code}`)
}
export function GitHubConnectionCard({ onOpen, onStatus, externalStatus }: { onOpen?: () => void; onStatus?: (status: GitHubStatus) => void; externalStatus?: GitHubStatus | null }) {
  useLocale()
  const [savedStatus, setStatus] = useState<GitHubStatus | null>(null), [busy, setBusy] = useState(false), [manage, setManage] = useState(false), [failure, setFailure] = useState(false)
  const status = externalStatus ?? savedStatus
  useEffect(() => { let active = true; void window.nodus?.github.status().then(value => { if (active) { setStatus(value); onStatus?.(value) } }).catch(() => { if (active) setFailure(true) }); return () => { active = false } }, [onStatus])
  const action = async (name: 'connect' | 'cancel' | 'disconnect' | 'refresh') => {
    setBusy(true); setFailure(false)
    if (name === 'connect' && status) { const value = { ...status, state: 'AUTH_IN_PROGRESS' as const }; setStatus(value); onStatus?.(value) }
    try { const value = await window.nodus!.github[name](); setStatus(value); onStatus?.(value) } catch { setFailure(true) } finally { setBusy(false) }
  }
  const connected = status?.state === 'CONNECTED'
  return <article className="library-card github-account-card"><header><h3 className="connection-provider-title"><GitHubMark />GitHub</h3><span role="status" aria-live="polite" className="connection-status" data-connected={connected}>{status ? t(`gh.state.${status.state}`) : t('gh.checking')}</span></header>
    <div className="github-account-identity">{status?.account?.avatarUrl ? <img src={status.account.avatarUrl} alt="" referrerPolicy="no-referrer" width="40" height="40" /> : null}<div>{status?.account ? <><strong>{status.account.name ?? status.account.login}</strong><span>@{status.account.login}</span></> : null}</div></div>
    <p>{t('gh.capabilities')}</p>{status?.checkedAt ? <small>{t('gh.checked')} {new Date(status.checkedAt).toLocaleString()}{status.stale ? ` · ${t('gh.stale')}` : ''}</small> : null}
    {status?.error ? <p role="alert">{githubError(status.error)}</p> : null}{failure ? <p role="alert">{t('gh.error.REMOTE_UNAVAILABLE')}</p> : null}
    <div className="github-actions">{connected ? <Button variant="ghost" type="button" onClick={() => { void window.nodus!.github.open({}).catch(() => setFailure(true)) }}><ExternalLink aria-hidden="true" />{t('polish.githubProfile')}</Button> : null}{connected && onOpen ? <Button type="button" variant="primary" onClick={onOpen}>{t('gh.open')}</Button> : null}{!connected && status?.state !== 'AUTH_IN_PROGRESS' ? <Button type="button" variant="primary" disabled={busy || !status?.secureStorageAvailable} onClick={() => void action('connect')}>{t('gh.connect')}</Button> : null}{status?.state === 'AUTH_IN_PROGRESS' ? <Button type="button" variant="secondary" onClick={() => void action('cancel')}>{t('gh.cancel')}</Button> : null}<Button type="button" variant="ghost" onClick={() => setManage(value => !value)} aria-expanded={manage}>{t('gh.manage')}</Button></div>
    {!connected || manage ? <p className="connection-help"><ShieldCheck aria-hidden="true" />{t('gh.cliExplanation')}</p> : null}{manage ? <div className="github-management"><p>{t('gh.cliSignIn')}</p><code>gh auth login --hostname github.com --web</code><p>{t('gh.disconnectExplanation')}</p><Button type="button" variant="secondary" disabled={busy || !status?.account} onClick={() => void action('refresh')}>{t('gh.checkConnection')}</Button><Button type="button" variant="destructive" disabled={busy || status?.state === 'NOT_CONNECTED'} onClick={() => void action('disconnect')}>{t('gh.disconnect')}</Button><details className="technical-details"><summary>{t('gh.details')}</summary><p>GITHUB_CLI_OAUTH · {t('yearly.readOnly')} · {status?.error ?? status?.state}</p></details></div> : null}
  </article>
}
