import { useEffect, useState } from 'react'
import type { EnvironmentSnapshot, Project } from '@nodus/domain'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { GitHubMark } from '../navigation/Sidebar.js'

/** Existing local Git observations are separate from an unconfigured remote connector. */
export function GitHubView({ project, onCanvas, onConnections }: { project: Project | null; onCanvas: () => void; onConnections: () => void }) {
  useLocale()
  const [snapshot, setSnapshot] = useState<EnvironmentSnapshot | null>(null)
  const [error, setError] = useState(false), [loading, setLoading] = useState(false), [revision, setRevision] = useState(0)
  useEffect(() => {
    let active = true; setSnapshot(null); setError(false)
    if (!project || !window.nodus) { setLoading(false); return }
    setLoading(true)
    void window.nodus.environment.snapshot(project.id).then(value => { if (active) setSnapshot(value) }).catch(() => { if (active) setError(true) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [project?.id, revision])
  return <section className="library-view github-view" aria-label="GitHub">
    <header><div><h2 className="connection-provider-title"><GitHubMark />GitHub</h2><p>{t('hp.githubPurpose')}</p></div><Button variant="ghost" actionIcon="back" type="button" onClick={onCanvas}>{t('ui.return_to_canvas_ed7c0c')}</Button></header>
    <div className="library-grid">
      <article className="library-card"><h3>{t('hp.githubAccount')}</h3><strong>{t('hp.connectorNotConfigured')}</strong><p>{t('hp.githubAccountTruth')}</p><Button variant="secondary" type="button" onClick={onConnections}>{t('ui.connections_dc2731')}</Button></article>
      <article className="library-card"><h3>{t('hp.projectRepository')}</h3>{project ? <><strong>{project.name}</strong><code>{project.workspacePath}</code><Button variant="ghost" actionIcon="refresh" type="button" disabled={loading} onClick={() => setRevision(value => value + 1)}>{t('hp.refreshRepository')}</Button>{loading ? <p role="status">{t('hp.readingRepository')}</p> : error ? <p role="alert">{t('hp.repositoryReadFailed')}</p> : snapshot?.git.available ? <dl className="github-facts"><div><dt>{t('ui.root_44cb00')}</dt><dd><code>{snapshot.git.root}</code></dd></div><div><dt>{t('ui.branch_52656e')}</dt><dd>{snapshot.git.branch ?? t('hp.detachedHead')}</dd></div><div><dt>{t('ui.revision_2e516d')}</dt><dd><code>{snapshot.git.revision ?? t('ui.unavailable_ca1844')}</code></dd></div><div><dt>{t('ui.changes_bbd4b6')}</dt><dd>{snapshot.git.changedFiles}</dd></div></dl> : <p>{t('ui.git_repository_information_is_unavailable_for_this_workspace_b049cd')}</p>}</> : <p>{t('hp.chooseRepositoryProject')}</p>}</article>
    </div><p className="connection-limitation">{t('hp.githubUnsupported')}</p>
  </section>
}
