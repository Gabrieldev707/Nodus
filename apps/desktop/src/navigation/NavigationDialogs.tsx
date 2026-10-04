import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { NavigationPreferences, SessionRestore } from '@nodus/domain'
import { type CommandRegistry, profileInitials } from './command-registry.js'

export function NavigationDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const previous = document.activeElement; const element = dialog.current!
    const parentModal = element.parentElement?.closest<HTMLElement>('[role="dialog"]')
    element.showModal()
    return () => {
      element.close()
      if (previous instanceof HTMLElement && previous !== document.body && previous.isConnected && !previous.matches(':disabled') && !previous.closest('[inert]')) previous.focus()
      else if (parentModal?.isConnected && !parentModal.closest('[inert]')) parentModal.focus()
    }
  }, [])
  return <dialog ref={dialog} className="navigation-dialog" aria-label={title} onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }} onCancel={event => { event.preventDefault(); onClose() }}>
    <header><h2>{title}</h2><button type="button" className="icon-button" aria-label={`Close ${title}`} onClick={onClose}><X /></button></header>{children}
  </dialog>
}

export function CommandDialog({ registry, settingsOnly, onClose, onRun }: { registry: CommandRegistry; settingsOnly: boolean; onClose: () => void; onRun: (id: string) => void }) {
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const rows = registry.search(query).filter(command => !settingsOnly || command.id.startsWith('settings.'))
  const active = Math.min(cursor, Math.max(0, rows.length - 1))
  useEffect(() => { document.getElementById(`command-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active, query])
  return <NavigationDialog title={settingsOnly ? 'Search settings' : 'Commands'} onClose={onClose}>
    <input autoFocus aria-label={settingsOnly ? 'Search settings' : 'Search commands, projects and sessions'} role="combobox" aria-controls="command-results" aria-expanded="true" aria-activedescendant={rows[active] ? `command-${active}` : undefined} placeholder={settingsOnly ? 'Theme, profile, sidebar…' : 'Search commands, projects and sessions…'} value={query} onChange={event => { setQuery(event.target.value); setCursor(0) }} onKeyDown={event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setCursor((active + (event.key === 'ArrowDown' ? 1 : -1) + Math.max(rows.length, 1)) % Math.max(rows.length, 1)) }
      if (event.key === 'Enter' && rows[active]) { event.preventDefault(); if (rows[active]!.enabled?.() !== false) onRun(rows[active]!.id) }
    }} />
    <div id="command-results" role="listbox" aria-label="Results" className="command-results">{rows.map((command, index) => <button role="option" aria-selected={index === active} aria-disabled={command.enabled?.() === false} tabIndex={-1} id={`command-${index}`} key={command.id} type="button" disabled={command.enabled?.() === false} onClick={() => onRun(command.id)}>
      <span><span>{command.title}</span><small>{command.description}</small></span><small>{command.scope}{command.shortcut ? ` · ${command.shortcut}` : ''}</small>
    </button>)}</div>{rows.length === 0 ? <p>No matching commands or settings.</p> : null}
  </NavigationDialog>
}

export function ProfileDialog({ profile, onSave, onClose }: { profile: NavigationPreferences['profile']; onSave: (profile: NavigationPreferences['profile']) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(profile.name); const [avatar, setAvatar] = useState(profile.avatar); const [error, setError] = useState<string | null>(null)
  const load = (file: File | undefined) => {
    if (!file) return
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 250000) { setError('Choose PNG, JPEG or WebP up to 250 kB.'); return }
    const reader = new FileReader()
    reader.onload = () => { setAvatar(String(reader.result)); setError(null) }; reader.onerror = () => setError('The image could not be read.'); reader.readAsDataURL(file)
  }
  return <NavigationDialog title="User profile" onClose={onClose}>
    <p>Local Nodus profile. No external account is connected.</p>
    <div className="profile-preview">{avatar ? <img src={avatar} alt="Profile preview" onError={() => { setAvatar(null); setError('Image unavailable; using initials.') }} /> : <span>{profileInitials(name)}</span>}</div>
    <label>Display name<input aria-label="Display name" maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label>
    <label>Avatar<input aria-label="Avatar file" type="file" accept="image/png,image/jpeg,image/webp" onChange={event => load(event.target.files?.[0])} /></label>
    <button type="button" onClick={() => setAvatar(null)}>Use initials</button>
    {error ? <p role="alert">{error}</p> : null}
    <button type="button" disabled={!name.trim()} onClick={() => { void onSave({ name: name.trim(), avatar }) }}>Save profile</button>
  </NavigationDialog>
}

export function SessionDialog({ current, onRename, onClose }: { current: SessionRestore; onRename: (title: string) => Promise<void>; onClose: () => void }) {
  const [title, setTitle] = useState(current.session.title)
  return <NavigationDialog title="Work session" onClose={onClose}>
    <label>Session title<input aria-label="Session title" value={title} maxLength={200} onChange={event => setTitle(event.target.value)} /></label>
    <button type="button" onClick={() => { void onRename(title) }}>Save title</button>
    <p>Historical work context. Restoring never starts a process.</p>
    <h3>Runtime reconciliation</h3>
    <ul className="history-references">{current.runtime.map(item => <li key={item.id}><span>{item.kind}</span><strong>{item.status}</strong><code>{item.id}</code></li>)}</ul>
    {!current.runtime.length ? <p>No runtime resources recorded.</p> : null}
    <h3>Historical Runs</h3>
    <ul className="history-references">{current.runs.map(run => <li key={run.id}><code>{run.id}</code><strong>{run.status}</strong>{run.handoffId ? <small>Handoff {run.handoffId}</small> : null}</li>)}</ul>
    {!current.runs.length ? <p>No Runs linked to this session.</p> : null}
    <h3>Handoffs</h3><ul className="history-references">{current.session.handoffIds.map(id => <li key={id}><code>{id}</code></li>)}</ul>
    {!current.session.handoffIds.length ? <p>No Handoffs linked to this session.</p> : null}
  </NavigationDialog>
}
