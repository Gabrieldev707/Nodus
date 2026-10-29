import { Button } from '../appearance/Button.js'
import { productLabel } from '../i18n/i18n.js'
import { t, useLocale } from '../i18n/i18n.js'
import { useEffect, useState } from 'react'
import type { NotificationPreferences, NotificationSnapshot } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { userMessage } from '../i18n/user-message.js'

const categoryLabels: Readonly<Record<keyof NotificationPreferences['categories'], string>> = {
  runCompleted: 'Run completed', runFailed: 'Run failed or interrupted', waitingActionRequired: 'Waiting / action required',
  permissionRequests: 'Permission requests', checklistBlocked: 'Checklist blocked',
}
const plusHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()

function Fields({ value, capabilities, onChange }: { readonly value: NotificationPreferences; readonly capabilities: NotificationSnapshot['capabilities']; readonly onChange: (next: NotificationPreferences) => void }) {
  useLocale()

  const patch = (next: Partial<NotificationPreferences>) => onChange({ ...value, ...next })
  return <div className="notification-settings-fields">
    <label>{t("ui.delivery_52bfe5")}<select value={value.deliveryMode} onChange={event => patch({ deliveryMode: event.target.value as NotificationPreferences['deliveryMode'] })}><option value="OFF">{t("ui.off_ca7981")}</option><option value="IN_APP">{t("ui.in_app_a2de15")}</option><option value="SYSTEM" disabled={!capabilities.nativeSupported}>{t("ui.in_app_system_e6bd47")}</option></select></label>
    <label>{t("ui.priority_d60dbb")}<select value={value.importance} onChange={event => patch({ importance: event.target.value as NotificationPreferences['importance'] })}><option value="NORMAL">{t("ui.normal_a7248e")}</option><option value="IMPORTANT_ONLY">{t("ui.important_only_c2c422")}</option></select></label>
    {capabilities.soundSupported ? <label className="notification-checkbox"><input type="checkbox" checked={value.sound} disabled={value.deliveryMode !== 'SYSTEM'} onChange={event => patch({ sound: event.target.checked })} />{t("ui.use_system_notification_sound_73c147")}</label> : <p>{t("ui.notification_sound_control_is_unavailable_on_this_platform_668273")}</p>}
    <fieldset><legend>{t("ui.notify_for_873369")}</legend>{Object.entries(categoryLabels).map(([key, label]) => <label className="notification-checkbox" key={key}><input type="checkbox" checked={value.categories[key as keyof NotificationPreferences['categories']]} onChange={event => patch({ categories: { ...value.categories, [key]: event.target.checked } })} />{productLabel(label)}</label>)}</fieldset>
    <fieldset><legend>{t("ui.nodus_do_not_disturb_e5fc58")}</legend><div className="notification-mute-actions"><Button variant="ghost" type="button" aria-pressed={Boolean(value.mutedUntil)} onClick={() => patch({ mutedUntil: plusHours(1) })}>{t("ui.mute_1_hour_03df0b")}</Button><Button variant="secondary" type="button" onClick={() => patch({ mutedUntil: plusHours(8) })}>{t("ui.mute_8_hours_6df72d")}</Button><Button variant="secondary" type="button" disabled={!value.mutedUntil} onClick={() => patch({ mutedUntil: null })}>{t("ui.unmute_ce4ee4")}</Button></div>{value.mutedUntil ? <p>{t("ui.presentation_muted_until_value_events_still_appear_in_center_56c3e8", { value0: new Date(value.mutedUntil).toLocaleString() })}</p> : null}</fieldset>
  </div>
}

export function NotificationSettings({ globalSnapshot, projectSnapshot, projectId, projectName, onClose, onBack, onSaved }: {
  readonly globalSnapshot: NotificationSnapshot; readonly projectSnapshot: NotificationSnapshot | null; readonly projectId: string | null; readonly projectName: string | null
  readonly onBack?: (() => void) | undefined; readonly onClose: () => void; readonly onSaved: () => void
}) {
  useLocale()

  const [global, setGlobal] = useState(globalSnapshot.globalPreferences)
  const [project, setProject] = useState<NotificationPreferences | null>(projectSnapshot?.projectOverride ?? null)
  const [error, setError] = useState<string | null>(null); const [pending, setPending] = useState(false)
  useEffect(() => { setGlobal(globalSnapshot.globalPreferences); setProject(projectSnapshot?.projectOverride ?? null) }, [globalSnapshot, projectSnapshot])
  const save = async () => {
    if (!window.nodus) return
    setPending(true); setError(null)
    try {
      await window.nodus.notifications.saveGlobal(global)
      if (projectSnapshot && projectName && projectId) {
        if (project) await window.nodus.notifications.saveProject(projectId, project)
        else await window.nodus.notifications.useGlobal(projectId)
      }
      onSaved()
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.notification_settings_could_not_be_saved_dbf63d")) }
    finally { setPending(false) }
  }
  return <NavigationDialog size="M" family="notification" title={t("ui.notification_settings_63568f")} onClose={onClose} onBack={onBack}>
    <section className="notification-settings"><h3>{t("ui.global_a258b3")}</h3><Fields value={global} capabilities={globalSnapshot.capabilities} onChange={setGlobal} /></section>
    {projectSnapshot && projectName ? <section className="notification-settings"><header><div><h3>{projectName}</h3><p>{project ? t("ui.project_override_80d4d0") : t("ui.using_global_f2a8d3")}</p></div>{project ? <Button variant="secondary" type="button" onClick={() => setProject(null)}>{t("ui.use_global_0fa1cc")}</Button> : <Button variant="secondary" type="button" onClick={() => setProject(structuredClone(projectSnapshot.effective.preferences))}>{t("ui.customize_project_8e8148")}</Button>}</header>{project ? <Fields value={project} capabilities={projectSnapshot.capabilities} onChange={setProject} /> : null}</section> : null}
    <p className="notification-limitation">{t("ui.os_focus_dnd_state_cannot_be_observed_reliably_by_this_elect_f725c8")}</p>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}<div className="notification-settings-actions"><Button variant="ghost" type="button" onClick={onClose}>{t("ui.cancel_19766e")}</Button><Button variant="primary" actionIcon="save" type="button" disabled={pending} onClick={() => void save()}>{t("ui.save_settings_7f3a3b")}</Button></div>
  </NavigationDialog>
}
