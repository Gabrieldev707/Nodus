import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { useEffect, useState } from 'react'
import type { Project, ProjectBundleV1 } from '@nodus/domain'
import { Archive, Download, Upload } from 'lucide-react'

import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { PermissionRequests } from '../permissions/PermissionCenter.js'
import { userMessage } from '../i18n/user-message.js'

type Preview = { readonly projectName: string; readonly manifest: ProjectBundleV1['manifest']; readonly relinkRequired: number }

function Summary({ manifest }: { manifest: ProjectBundleV1['manifest'] }) {
  useLocale()

  return <dl className="bundle-summary"><div><dt>{t("ui.project_985959")}</dt><dd>{manifest.sourceProjectLabel}</dd></div>{Object.entries(manifest.counts).map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}<div><dt>{t("ui.artifacts_314ae7")}</dt><dd>{t("ui.none_dc937b")}</dd></div><div><dt>{t("ui.secrets_d8707d")}</dt><dd>{t("ui.not_included_b665bf")}</dd></div><div><dt>{t("ui.format_2f3436")}</dt><dd>{t("ui.v1_3bfc26")}</dd></div></dl>
}

export function ProjectTransferDialog({ project, onImported, onClose }: { project: Project; onImported: (project: Project) => Promise<void>; onClose: () => void }) {
  useLocale()

  const [manifest, setManifest] = useState<ProjectBundleV1['manifest'] | null>(null); const [candidate, setCandidate] = useState<{ path: string; preview: Preview } | null>(null); const [busy, setBusy] = useState<'export' | 'preview' | 'import' | null>(null); const [waiting, setWaiting] = useState(false); const [message, setMessage] = useState<string | null>(null); const [error, setError] = useState<string | null>(null)
  useEffect(() => { void window.nodus?.bundle.summary(project.id).then(setManifest).catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.bundle_summary_unavailable_d59ff4"))) }, [project.id])
  const run = async <Value,>(kind: 'export' | 'preview' | 'import', action: () => Promise<Value>, complete: (value: Value) => void | Promise<void>) => {
    setBusy(kind); setWaiting(false); setError(null); const timer = window.setTimeout(() => setWaiting(true), 250)
    try { await complete(await action()) } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.transfer_failed_safely_39f03f")) } finally { window.clearTimeout(timer); setWaiting(false); setBusy(null) }
  }
  return <NavigationDialog size="M" family="settings" title={t("ui.project_transfer_cfb2c1")} onClose={onClose}>
    <p className="bundle-intro"><Archive />{t("ui.versioned_nodus_bundle_it_restores_authorized_project_data_o_9b61b4")}</p>
    {manifest ? <Summary manifest={manifest} /> : null}
    <div className="bundle-actions"><Button variant="ghost" disabled={Boolean(busy)} type="button" onClick={() => void run('export', () => window.nodus!.bundle.exportProject(project.id), value => { if (value) setMessage('Exported ' + value.preview.projectName + ' safely.') })}><Download />{t("ui.export_nodus_5be516")}</Button><Button variant="secondary" disabled={Boolean(busy)} type="button" onClick={() => void run('preview', () => window.nodus!.bundle.previewImport(project.id), value => { if (value) setCandidate(value) })}><Upload />{t("ui.choose_import_1315b9")}</Button></div>
    {candidate ? <section className="bundle-candidate"><h3>{t("ui.validated_import_4fe32e")}</h3><Summary manifest={candidate.preview.manifest} />{candidate.preview.relinkRequired ? <p>{candidate.preview.relinkRequired} {t("ui.external_reference_s_require_relinking_0bab19")}</p> : <p>{t("ui.all_included_references_are_portable_bbe3c7")}</p>}<Button variant="secondary" actionIcon="upload" disabled={Boolean(busy)} type="button" onClick={() => void run('import', () => window.nodus!.bundle.importProject(project.id, candidate.path), async value => { if (value) { await onImported(value); setMessage('Imported ' + value.name + ' without executing project content.'); setCandidate(null) } })}>{t("ui.import_into_a_new_workspace_c75b48")}</Button></section> : null}
    {waiting ? <section className="bundle-permission"><h3>{t("ui.permission_required_dbb6cf")}</h3><p>{t("ui.the_transfer_is_paused_before_external_file_access_a48276")}</p><PermissionRequests compact projectId={project.id} /></section> : null}
    {busy && !waiting ? <p role="status">{busy === 'export' ? t("ui.preparing_export_e6b520") : busy === 'preview' ? t("ui.validating_selected_bundle_2484aa") : t("ui.importing_validated_data_f38fef")}</p> : null}
    {message ? <p role="status" className="bundle-success">{message}</p> : null}{error ? <p role="alert" className="permission-error">{error}</p> : null}
  </NavigationDialog>
}
