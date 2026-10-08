import { useCallback, useEffect, useState } from 'react'
import type { EnvironmentSnapshot, Project } from '@nodus/domain'
import type { GitHubObject, GitHubProjectContext, GitHubRepository, GitHubRepositoryContext, GitHubStatus } from '../../electron/shared/github.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { GitHubMark } from '../navigation/Sidebar.js'
import { GitHubConnectionCard, githubError } from './GitHubConnectionCard.js'

export function GitHubView({ project, onCanvas, onConnections }: { project: Project | null; onCanvas: () => void; onConnections: () => void }) {
  useLocale()
  const [local, setLocal] = useState<EnvironmentSnapshot | null>(null), [localError, setLocalError] = useState(false)
  const [status, setStatus] = useState<GitHubStatus | null>(null), [mapping, setMapping] = useState<GitHubProjectContext | null>(null)
  const [repos, setRepos] = useState<GitHubRepository[]>([]), [nextPage, setNextPage] = useState<number | null>(null), [filter, setFilter] = useState('')
  const [context, setContext] = useState<GitHubRepositoryContext | null>(null), [error, setError] = useState<string | null>(null), [feedback, setFeedback] = useState<string | null>(null), [busy, setBusy] = useState(false), [revision, setRevision] = useState(0)
  const observeStatus = useCallback((value: GitHubStatus) => { setStatus(value); if (value.state === 'NOT_CONNECTED' || value.state === 'REAUTH_REQUIRED') { setRepos([]); setNextPage(null); setContext(null); setMapping(null) } }, [])
  useEffect(() => {
    let active = true; setLocal(null); setLocalError(false)
    if (project) void window.nodus!.environment.snapshot(project.id).then(value => { if (active) setLocal(value) }).catch(() => { if (active) setLocalError(true) })
    return () => { active = false }
  }, [project?.id, revision])
  useEffect(() => { setMapping(null); setContext(null); setFeedback(null) }, [project?.id])
  useEffect(() => {
    let active = true
    if (status?.state !== 'CONNECTED') { setBusy(false); return }
    setMapping(null); setContext(null); setError(null)
    setBusy(true)
    void (async () => {
      try {
        const values = await window.nodus!.github.repositories({ page: 1 }); if (!active) return
        setRepos(values.repositories); setNextPage(values.nextPage)
        if (project) { const value = await window.nodus!.github.project({ projectId: project.id }); if (!active) return; setMapping(value); if (value.repository && !value.error) { const remote = await window.nodus!.github.repository({ repository: value.repository.fullName }); if (active) setContext(remote) } }
      } catch (cause) { if (active) { setError(githubError(cause)); const current = await window.nodus!.github.status(); if (active) observeStatus(current) } }
      finally { if (active) setBusy(false) }
    })()
    return () => { active = false }
  }, [status?.state, status?.account?.login, project?.id, revision, observeStatus])
  const inspect = async (repository: string, branch?: string) => { setBusy(true); setError(null); setContext(null); try { setContext(await window.nodus!.github.repository({ repository, ...(branch ? { branch } : {}) })) } catch (cause) { setError(githubError(cause)); observeStatus(await window.nodus!.github.status()) } finally { setBusy(false) } }
  const more = async () => { if (!nextPage) return; setBusy(true); try { const value = await window.nodus!.github.repositories({ page: nextPage }); setRepos(prior => [...new Map([...prior, ...value.repositories].map(repo => [repo.fullName, repo])).values()]); setNextPage(value.nextPage) } catch (cause) { setError(githubError(cause)); observeStatus(await window.nodus!.github.status()) } finally { setBusy(false) } }
  const capture = async (object: GitHubObject) => { if (!project) return; setBusy(true); try { await window.nodus!.github.source({ projectId: project.id, objectId: object.id }); setFeedback(t('gh.sourceSaved')) } catch { setFeedback(t('gh.sourceFailed')) } finally { setBusy(false) } }
  const refresh = async () => { setBusy(true); try { observeStatus(await window.nodus!.github.refresh()); setRevision(value => value + 1) } catch (cause) { setError(githubError(cause)) } finally { setBusy(false) } }
  const objects = (values: GitHubObject[]) => values.map(object => <article className="github-object" key={object.id}><details><summary>{object.kind === 'COMMIT' ? object.objectId.slice(0, 8) : `${object.kind} ${object.kind === 'README' ? '' : `#${object.objectId}`}`} · {object.title}</summary><small>{object.url}</small><pre>{object.content}</pre><small>{t('gh.untrusted')} · {object.retrievedAt}</small></details><Button variant="secondary" type="button" disabled={!project || busy || status?.state !== 'CONNECTED'} onClick={() => void capture(object)}>{t('gh.useSource')}</Button></article>)
  return <section className="library-view github-view" aria-label="GitHub"><header><div><h2 className="connection-provider-title"><GitHubMark />GitHub</h2><p>{t('gh.purpose')}</p></div><div className="github-actions"><Button type="button" variant="ghost" actionIcon="refresh" disabled={busy} onClick={() => void refresh()}>{t('gh.refresh')}</Button><Button variant="ghost" actionIcon="back" type="button" onClick={onCanvas}>{t('ui.return_to_canvas_ed7c0c')}</Button></div></header>
    <div className="library-grid"><GitHubConnectionCard onStatus={observeStatus} externalStatus={status} /><article className="library-card"><h3>{t('hp.projectRepository')}</h3>{project ? <><strong>{project.name}</strong><code>{project.workspacePath}</code>{localError ? <p role="alert">{t('hp.repositoryReadFailed')}</p> : local?.git.available ? <dl className="github-facts"><div><dt>{t('ui.root_44cb00')}</dt><dd><code>{local.git.root}</code></dd></div><div><dt>{t('ui.branch_52656e')}</dt><dd>{local.git.branch ?? t('hp.detachedHead')}</dd></div><div><dt>HEAD</dt><dd><code>{local.git.revision}</code></dd></div><div><dt>{t('ui.changes_bbd4b6')}</dt><dd>{local.git.changedFiles}</dd></div></dl> : <p>{t('ui.git_repository_information_is_unavailable_for_this_workspace_b049cd')}</p>}{mapping ? <><h4>{t('gh.remote')}</h4>{mapping.remotes.map(remote => <p key={remote.name}>{remote.name}: {remote.repository ?? t('gh.notGitHub')}</p>)}{!mapping.remotes.length && !mapping.error ? <p>{t('gh.noRemote')}</p> : null}{mapping.repository ? <strong>{mapping.repository.fullName}</strong> : null}{mapping.error ? <p role="alert">{githubError(mapping.error)}</p> : null}<p>{t(`gh.relation.${mapping.relation}`)}{mapping.ahead !== null ? ` · +${mapping.ahead} / −${mapping.behind}` : ''}</p><small>{t('gh.checked')} {new Date(mapping.checkedAt).toLocaleString()}</small></> : <p>{t('gh.localIndependent')}</p>}</> : <p>{t('hp.chooseRepositoryProject')}</p>}</article></div>
    {busy ? <p role="status">{t('gh.checking')}</p> : null}{error ? <p role="alert">{error}</p> : null}{feedback ? <p role="status">{feedback}</p> : null}
    {status?.state === 'CONNECTED' ? <><h3>{t('gh.repositories')}</h3><label className="github-search">{t('gh.filter')}<input type="search" value={filter} onChange={event => setFilter(event.target.value)} /></label><small>{t('gh.loaded', { count: repos.length })}</small><div className="library-grid">{repos.filter(repo => repo.fullName.toLowerCase().includes(filter.toLowerCase())).map(repo => <article key={repo.fullName} className="library-card"><strong>{repo.fullName}</strong><small>{repo.visibility} · {repo.defaultBranch}</small><small>{new Date(repo.updatedAt).toLocaleString()}</small><Button type="button" variant="secondary" disabled={busy} onClick={() => void inspect(repo.fullName)}>{t('gh.inspect')}</Button></article>)}</div>{nextPage ? <Button type="button" variant="secondary" disabled={busy} onClick={() => void more()}>{t('gh.loadMore')}</Button> : null}</> : <Button type="button" variant="secondary" onClick={onConnections}>{t('ui.connections_dc2731')}</Button>}
    {context ? <section className="github-context" aria-label={t('gh.activity')}><h3>{context.repository.fullName}</h3><p>{t('gh.defaultBranch')} {context.repository.defaultBranch} · {t('gh.checked')} {new Date(context.checkedAt).toLocaleString()}</p><label>{t('gh.viewBranch')}<select value={context.branch} disabled={busy} onChange={event => void inspect(context.repository.fullName, event.target.value)}>{context.branches.map(branch => <option key={branch.name} value={branch.name}>{branch.name}</option>)}</select></label>{context.limited ? <small>{t('gh.branchesLimited')}</small> : null}<h4>{t('gh.activity')}</h4>{objects(context.commits)}<h4>{t('gh.context')}</h4><p>{t('gh.untrusted')}</p>{context.notices.map((notice, index) => <p role="alert" key={index}>{githubError(notice)}</p>)}{!context.notices.length && !context.readmeFound ? <p>{t('gh.noReadme')}</p> : null}{!context.notices.length && !context.objects.some(object => object.kind === 'ISSUE' || object.kind === 'PULL_REQUEST') ? <p>{t('gh.noActivity')}</p> : null}{objects(context.objects)}</section> : null}
  </section>
}
