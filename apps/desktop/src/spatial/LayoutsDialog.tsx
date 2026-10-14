import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import type { WorkspaceLayout } from '@nodus/domain'
import { useState } from 'react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'

export function LayoutsDialog({ layouts, pending, error, onSave, onApply, onUpdate, onRename, onDelete, onClose }: { readonly layouts: readonly WorkspaceLayout[]; readonly pending: boolean; readonly error: string | null; readonly onSave: (name: string) => Promise<boolean>; readonly onApply: (layout: WorkspaceLayout) => Promise<boolean>; readonly onUpdate: (layout: WorkspaceLayout) => Promise<boolean>; readonly onRename: (layout: WorkspaceLayout, name: string) => Promise<boolean>; readonly onDelete: (layout: WorkspaceLayout) => Promise<boolean>; readonly onClose: () => void }) {
  useLocale()

  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  return <NavigationDialog size="M" family="settings" title={t("ui.workspace_layouts_a52587")} onClose={onClose}>
    <p>{t("ui.layouts_store_presentation_only_applying_one_never_duplicate_3ee85b")}</p>
    <form onSubmit={event => { event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); const name = String(data.get('layout-name') ?? '').trim(); if (name) void onSave(name).then(saved => { if (saved) form.reset() }) }}>
      <label>{t("ui.layout_name_38a82a")}<input disabled={pending} name="layout-name" maxLength={80} placeholder={t("ui.deep_work_daef11")} required /></label><Button variant="secondary" disabled={pending} type="submit">{pending ? t("ui.saving_23e392") : t("ui.save_current_layout_798c47")}</Button>
    </form>
    {error ? <p className="navigation-error" role="alert">{error}</p> : null}
    <div className="layout-list">{layouts.map(layout => <article key={layout.id}>
      <span><strong>{layout.name}</strong><small>{t("ui.vvalue_value_3eddcd", { value0: layout.version, value1: new Date(layout.updatedAt).toLocaleString() })}</small></span>
      {renaming === layout.id ? <form className="layout-rename" onSubmit={event => { event.preventDefault(); const name = renameValue.trim(); if (name) void onRename(layout, name).then(saved => { if (saved) setRenaming(null) }) }}>
        <input placeholder={t('placeholder.LayoutsDialog_21_0')} autoFocus disabled={pending} aria-label={t("ui.rename_value_bb7a24", { value0: layout.name })} maxLength={80} onChange={event => setRenameValue(event.target.value)} value={renameValue} />
        <Button variant="primary" actionIcon="save" disabled={pending} type="submit">{t("ui.save_rename_a2e792")}</Button><Button variant="ghost" disabled={pending} type="button" onClick={() => setRenaming(null)}>{t("ui.cancel_rename_3fe542")}</Button>
      </form> : <div><Button variant="primary" actionIcon="check" disabled={pending} type="button" onClick={() => { void onApply(layout) }}>{t("ui.apply_31e392")}</Button><Button variant="secondary" disabled={pending} type="button" onClick={() => { void onUpdate(layout) }}>{t("ui.update_c1c100")}</Button><Button variant="secondary" disabled={pending} type="button" onClick={() => { setRenaming(layout.id); setRenameValue(layout.name) }}>{t("ui.rename_3064d7")}</Button><Button variant="destructive" actionIcon="remove" disabled={pending} type="button" onClick={() => { void onDelete(layout) }}>{t("ui.delete_e2d0a5")}</Button></div>}
    </article>)}{!layouts.length ? <p>{t("ui.no_saved_layouts_for_this_project_898f05")}</p> : null}</div>
  </NavigationDialog>
}
