import { useEffect, useState } from 'react'
import type { NotificationPreferences, NotificationSnapshot } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'

const categoryLabels: Readonly<Record<keyof NotificationPreferences['categories'], string>> = {
  runCompleted: 'Run completed', runFailed: 'Run failed or interrupted', waitingActionRequired: 'Waiting / action required',
  permissionRequests: 'Permission requests', checklistBlocked: 'Checklist blocked',
}
const plusHours = (hours: number) => new Date(Date.now() + hours * 60 * 60 * 1000).toISOString()

function Fields({ value, capabilities, onChange }: { readonly value: NotificationPreferences; readonly capabilities: NotificationSnapshot['capabilities']; readonly onChange: (next: NotificationPreferences) => void }) {
  const patch = (next: Partial<NotificationPreferences>) => onChange({ ...value, ...next })
  return <div className="notification-settings-fields">
    <label>Delivery<select value={value.deliveryMode} onChange={event => patch({ deliveryMode: event.target.value as NotificationPreferences['deliveryMode'] })}><option value="OFF">Off</option><option value="IN_APP">In-app</option><option value="SYSTEM" disabled={!capabilities.nativeSupported}>In-app + system</option></select></label>
    <label>Priority<select value={value.importance} onChange={event => patch({ importance: event.target.value as NotificationPreferences['importance'] })}><option value="NORMAL">Normal</option><option value="IMPORTANT_ONLY">Important only</option></select></label>
    {capabilities.soundSupported ? <label className="notification-checkbox"><input type="checkbox" checked={value.sound} disabled={value.deliveryMode !== 'SYSTEM'} onChange={event => patch({ sound: event.target.checked })} />Use system notification sound</label> : <p>Notification sound control is unavailable on this platform.</p>}
    <fieldset><legend>Notify for</legend>{Object.entries(categoryLabels).map(([key, label]) => <label className="notification-checkbox" key={key}><input type="checkbox" checked={value.categories[key as keyof NotificationPreferences['categories']]} onChange={event => patch({ categories: { ...value.categories, [key]: event.target.checked } })} />{label}</label>)}</fieldset>
    <fieldset><legend>Nodus Do Not Disturb</legend><div className="notification-mute-actions"><button type="button" aria-pressed={Boolean(value.mutedUntil)} onClick={() => patch({ mutedUntil: plusHours(1) })}>Mute 1 hour</button><button type="button" onClick={() => patch({ mutedUntil: plusHours(8) })}>Mute 8 hours</button><button type="button" disabled={!value.mutedUntil} onClick={() => patch({ mutedUntil: null })}>Unmute</button></div>{value.mutedUntil ? <p>Presentation muted until {new Date(value.mutedUntil).toLocaleString()}. Events still appear in Center and Activity.</p> : null}</fieldset>
  </div>
}

export function NotificationSettings({ globalSnapshot, projectSnapshot, projectId, projectName, onClose, onSaved }: {
  readonly globalSnapshot: NotificationSnapshot; readonly projectSnapshot: NotificationSnapshot | null; readonly projectId: string | null; readonly projectName: string | null
  readonly onClose: () => void; readonly onSaved: () => void
}) {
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
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Notification settings could not be saved') }
    finally { setPending(false) }
  }
  return <NavigationDialog title="Notification settings" onClose={onClose}>
    <section className="notification-settings"><h3>Global</h3><Fields value={global} capabilities={globalSnapshot.capabilities} onChange={setGlobal} /></section>
    {projectSnapshot && projectName ? <section className="notification-settings"><header><div><h3>{projectName}</h3><p>{project ? 'Project override' : 'Using Global'}</p></div>{project ? <button type="button" onClick={() => setProject(null)}>Use Global</button> : <button type="button" onClick={() => setProject(structuredClone(projectSnapshot.effective.preferences))}>Customize project</button>}</header>{project ? <Fields value={project} capabilities={projectSnapshot.capabilities} onChange={setProject} /> : null}</section> : null}
    <p className="notification-limitation">OS Focus/DND state cannot be observed reliably by this Electron runtime. System notifications are handed to the OS, which applies its own Focus/DND policy. Conversation response notifications remain unavailable until the bridge exposes a reliable event.</p>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}<div className="notification-settings-actions"><button type="button" onClick={onClose}>Cancel</button><button type="button" disabled={pending} onClick={() => void save()}>Save settings</button></div>
  </NavigationDialog>
}
