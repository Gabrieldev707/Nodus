import { useEffect, useState } from 'react'
import type { CanvasTrashEntry } from '@nodus/core'
import { Button } from '../appearance/Button.js'
import { t, enumLabel, productLabel, useLocale } from '../i18n/i18n.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { useSessionContext } from '../navigation/SessionContext.js'

export function CanvasTrashDialog({ projectId, beforeChange, onChanged, onClose }: { projectId: string; beforeChange: () => Promise<void>; onChanged: (change: { nodeId: string; purged: boolean }) => Promise<void>; onClose: () => void }) {
  useLocale()
  const continuity = useSessionContext()
  const [entries, setEntries] = useState<CanvasTrashEntry[] | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<CanvasTrashEntry | null>(null)
  const refresh = async () => setEntries(await window.nodus!.canvasTrash.list(projectId))
  useEffect(() => { void beforeChange().then(refresh).catch(() => setError(t('trash.failed'))) }, [projectId])
  const act = async (entry: CanvasTrashEntry, purge: boolean) => {
    if (busy) return
    setBusy(true); setError(null)
    const finish = continuity?.beginMutation()
    try {
      await beforeChange()
      if (purge) {
        await window.nodus!.canvasTrash.purge(projectId, entry.id, 'DELETE')
        const visual = continuity?.getVisual()
        if (visual) {
          const noteDrafts = { ...visual.noteDrafts }, diagramDrafts = { ...visual.diagramDrafts }, conversationDrafts = { ...visual.conversationDrafts }
          delete noteDrafts[entry.id]; delete diagramDrafts[entry.id]; delete conversationDrafts[entry.id]
          continuity?.change({ noteDrafts, diagramDrafts, conversationDrafts, selectedNodeId: visual.selectedNodeId === entry.id ? null : visual.selectedNodeId, selectedNodeIds: visual.selectedNodeIds?.filter(id => id !== entry.id) ?? [] })
        }
      } else await window.nodus!.canvasTrash.restore(projectId, entry.id)
      await onChanged({ nodeId: entry.id, purged: purge }); await refresh(); setConfirm(null)
      if (!purge) onClose()
    } catch { setError(t('trash.failed')); await refresh().catch(() => undefined) }
    finally { finish?.(); setBusy(false) }
  }
  return <NavigationDialog critical size="L" family="canvas" title={t('trash.title')} onClose={() => { if (!busy) onClose() }}>
    <p>{t('trash.intro')}</p>
    {!entries ? <p role="status">{t('trash.loading')}</p> : !entries.length ? <p>{t('trash.empty')}</p> : <ul className="canvas-trash-list">{entries.map(entry => <li key={entry.id} data-node-id={entry.id}>
      <div><strong>{productLabel(entry.title)}</strong><small>{enumLabel(entry.type)}</small>{entry.blocker ? <p>{t(`trash.blocker.${entry.blocker}`)}</p> : null}</div>
      <Button variant="secondary" disabled={busy} type="button" aria-label={t('trash.restoreNamed', { title: productLabel(entry.title) })} onClick={() => void act(entry, false)}>{t('trash.restore')}</Button>
      <Button variant="destructive" disabled={busy || Boolean(entry.blocker)} type="button" aria-label={t('trash.deleteNamed', { title: productLabel(entry.title) })} onClick={() => setConfirm(entry)}>{t('trash.delete')}</Button>
    </li>)}</ul>}
    {error ? <p role="alert">{error}</p> : null}
    {confirm ? <NavigationDialog critical size="S" family="canvas" title={t('trash.confirmTitle')} onClose={() => { if (!busy) setConfirm(null) }}>
      <p>{t('trash.confirm', { title: productLabel(confirm.title) })}</p><p>{t('trash.retention')}</p>
      <Button variant="ghost" disabled={busy} type="button" onClick={() => setConfirm(null)}>{t('ui.cancel_19766e')}</Button>
      <Button variant="destructive" disabled={busy} type="button" onClick={() => void act(confirm, true)}>{t('trash.confirmDelete')}</Button>
    </NavigationDialog> : null}
  </NavigationDialog>
}
