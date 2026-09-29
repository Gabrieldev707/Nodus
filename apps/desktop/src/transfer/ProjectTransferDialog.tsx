import { useEffect, useState } from 'react'
import type { Project, ProjectBundleV1 } from '@nodus/domain'
import { Archive, Download, Upload } from 'lucide-react'

import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { PermissionRequests } from '../permissions/PermissionCenter.js'

type Preview = { readonly projectName: string; readonly manifest: ProjectBundleV1['manifest']; readonly relinkRequired: number }

function Summary({ manifest }: { manifest: ProjectBundleV1['manifest'] }) {
  return <dl className="bundle-summary"><div><dt>Project</dt><dd>{manifest.sourceProjectLabel}</dd></div>{Object.entries(manifest.counts).map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}<div><dt>Artifacts</dt><dd>None</dd></div><div><dt>Secrets</dt><dd>Not included</dd></div><div><dt>Format</dt><dd>v1</dd></div></dl>
}

export function ProjectTransferDialog({ project, onImported, onClose }: { project: Project; onImported: (project: Project) => Promise<void>; onClose: () => void }) {
  const [manifest, setManifest] = useState<ProjectBundleV1['manifest'] | null>(null); const [candidate, setCandidate] = useState<{ path: string; preview: Preview } | null>(null); const [busy, setBusy] = useState<'export' | 'preview' | 'import' | null>(null); const [waiting, setWaiting] = useState(false); const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null)
  useEffect(() => { void window.nodus?.bundle.summary(project.id).then(setManifest).catch(cause => setError(cause instanceof Error ? cause.message : 'Bundle summary unavailable')) }, [project.id])
  const run = async <Value,>(kind: 'export' | 'preview' | 'import', action: () => Promise<Value>, complete: (value: Value) => void | Promise<void>) => {
    setBusy(kind); setWaiting(false); setError(null); const timer = window.setTimeout(() => setWaiting(true), 250)
    try { await complete(await action()) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Transfer failed safely') } finally { window.clearTimeout(timer); setWaiting(false); setBusy(null) }
  }
  return <NavigationDialog title="Project transfer" onClose={onClose}>
    <p className="bundle-intro"><Archive />Versioned Nodus bundle. It restores authorized project data only and never runs terminals, scripts, Browser automation, Git actions, or external authentication.</p>
    {manifest ? <Summary manifest={manifest} /> : null}
    <div className="bundle-actions"><button disabled={Boolean(busy)} type="button" onClick={() => void run('export', () => window.nodus!.bundle.exportProject(project.id), value => { if (value) setMessage('Exported ' + value.preview.projectName + ' safely.') })}><Download />Export .nodus</button><button disabled={Boolean(busy)} type="button" onClick={() => void run('preview', () => window.nodus!.bundle.previewImport(project.id), value => { if (value) setCandidate(value) })}><Upload />Choose import</button></div>
    {candidate ? <section className="bundle-candidate"><h3>Validated import</h3><Summary manifest={candidate.preview.manifest} />{candidate.preview.relinkRequired ? <p>{candidate.preview.relinkRequired} external reference(s) require relinking.</p> : <p>All included references are portable.</p>}<button disabled={Boolean(busy)} type="button" onClick={() => void run('import', () => window.nodus!.bundle.importProject(project.id, candidate.path), async value => { if (value) { await onImported(value); setMessage('Imported ' + value.name + ' without executing project content.'); setCandidate(null) } })}>Import into a new workspace</button></section> : null}
    {waiting ? <section className="bundle-permission"><h3>Permission required</h3><p>The transfer is paused before external file access.</p><PermissionRequests compact projectId={project.id} /></section> : null}
    {busy && !waiting ? <p role="status">{busy === 'export' ? 'Preparing export…' : busy === 'preview' ? 'Validating selected bundle…' : 'Importing validated data…'}</p> : null}
    {message ? <p role="status" className="bundle-success">{message}</p> : null}{error ? <p role="alert" className="permission-error">{error}</p> : null}
  </NavigationDialog>
}
