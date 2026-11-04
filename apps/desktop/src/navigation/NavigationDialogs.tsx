import { IdentityGlyph } from '../appearance/IdentityLabel.js'
import { Button } from '../appearance/Button.js'
import { t, getLocale, useLocale } from '../i18n/i18n.js'
import { Children, isValidElement, useEffect, useRef, useState, type KeyboardEvent, type ReactElement, type ReactNode, type RefObject } from 'react'
import { ArrowLeft, Bell, BookOpen, Command, FolderOutput, History, LayoutPanelLeft, Link2, Network, Play, Settings, ShieldCheck, Sparkles, UserRound, X } from 'lucide-react'
import type { NavigationPreferences, SessionRestore } from '@nodus/domain'
import { type CommandRegistry, formatShortcut, profileInitials } from './command-registry.js'
import { AvatarError, readProfileAvatar } from './profile-avatar.js'
import './sheet.css'

const dialogIcons = { notification: Bell, library: BookOpen, command: Command, transfer: FolderOutput, session: History, history: History, layout: LayoutPanelLeft, path: Link2, canvas: Network, execution: Play, settings: Settings, environment: Settings, permission: ShieldCheck, builder: Sparkles, source: BookOpen, profile: UserRound }
type DialogFamily = keyof typeof dialogIcons

// Focus rings follow the last input device, so pointer users never see rings on programmatically focused sheets.
if (typeof window !== 'undefined') {
  const modality = (value: 'keyboard' | 'pointer') => { document.documentElement.dataset['inputModality'] = value }
  window.addEventListener('pointerdown', () => modality('pointer'), true)
  window.addEventListener('keydown', event => { if (!event.metaKey && !event.ctrlKey && !event.altKey && event.key !== 'Escape' && event.key !== 'Enter') modality('keyboard') }, true)
}

type ActionProps = { variant?: string; role?: string }
const footerVariants = new Set(['primary', 'secondary', 'ghost', 'destructive', undefined])
const variantOf = (node: ReactElement) => (node.props as ActionProps).variant
const confirms = (node: ReactElement) => variantOf(node) === 'primary' || variantOf(node) === 'destructive'
const isFooterButton = (node: ReactNode): node is ReactElement => isValidElement(node) && node.type === Button && footerVariants.has(variantOf(node)) && !('aria-pressed' in (node.props as object))
const isAlert = (node: ReactNode) => isValidElement(node) && (node.props as ActionProps).role === 'alert'

/** Trailing action buttons become the sheet footer: dismissive actions first, the confirming action last (rightmost). */
export function splitSheetActions(children: ReactNode): { body: ReactNode[]; actions: ReactElement[] } {
  const nodes = Children.toArray(children), actions: ReactElement[] = [], alerts: ReactNode[] = []
  let index = nodes.length
  for (; index > 0; index--) {
    const node = nodes[index - 1]
    if (isFooterButton(node)) actions.unshift(node)
    else if (isAlert(node)) alerts.unshift(node)
    else break
  }
  if (!actions.some(confirms)) return { body: nodes, actions: [] }
  const rank = (node: ReactElement) => confirms(node) ? 2 : variantOf(node) === 'ghost' ? 1 : 0
  return { body: [...nodes.slice(0, index), ...alerts], actions: [...actions].sort((a, b) => rank(a) - rank(b)) }
}

const textField = 'input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="range"]):not(:disabled), textarea:not(:disabled)'
const ownsEnter = 'textarea, select, button, a, summary, [contenteditable="true"], input[type="checkbox"], input[type="radio"], input[type="file"]'
/** Enter runs the confirming action: the footer's, or the only enabled primary button in the sheet. */
function confirmSheet(root: HTMLElement) {
  const enabled = (selector: string) => [...root.querySelectorAll<HTMLButtonElement>(selector)].filter(button => !button.disabled && button.getClientRects().length > 0)
  const primaries = enabled('button[data-variant="primary"]')
  const target = enabled('.sheet__footer :is(button[data-variant="primary"], button[data-variant="destructive"])').at(-1) ?? (primaries.length === 1 ? primaries[0] : undefined)
  target?.click()
  return Boolean(target)
}

export function NavigationDialog({ title, onClose, children, footer, size = 'M', family = 'settings', onBack, critical, presentation = 'sheet' }: { critical?: boolean; title: string; onClose: () => void; onBack?: (() => void) | undefined; children: ReactNode; footer?: ReactNode; size?: 'S' | 'M' | 'L'; family?: DialogFamily; presentation?: 'sheet' | 'panel' }) {
  useLocale()

  const Icon = dialogIcons[family]
  const surface = useRef<HTMLElement>(null)
  const isCritical = critical ?? ['permission','execution','transfer'].includes(family)
  useEffect(() => {
    const previous = document.activeElement; const element = surface.current!
    const parentModal = element.parentElement?.closest<HTMLElement>('[role="dialog"]')
    const autofocused = previous instanceof HTMLElement && element.contains(previous) ? previous : null
    if (element instanceof HTMLDialogElement) element.showModal()
    // showModal focuses the first control, which is often Close. Start on the first text field, or on the sheet itself.
    ;(autofocused ?? element.querySelector<HTMLElement>(`.sheet__body :is(${textField})`) ?? element).focus({ preventScroll: true })
    return () => {
      if (element instanceof HTMLDialogElement) element.close()
      if (previous instanceof HTMLElement && !element.contains(previous) && previous !== document.body && previous.isConnected && !previous.matches(':disabled') && !previous.closest('[inert]')) previous.focus()
      else if (parentModal?.isConnected && !parentModal.closest('[inert]')) parentModal.focus()
    }
  }, [])
  const close = useRef(onClose); close.current = onClose
  useEffect(() => {
    if (presentation !== 'panel') return
    // The panel is non-modal: Escape also closes it when focus was dropped to the page (for example after a step change).
    const escape = (event: globalThis.KeyboardEvent) => { if (event.key === 'Escape' && !event.defaultPrevented && event.target === document.body && !document.querySelector('dialog[open]')) close.current() }
    window.addEventListener('keydown', escape); return () => window.removeEventListener('keydown', escape)
  }, [presentation])
  const { body, actions } = splitSheetActions(children)
  const keyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') { event.stopPropagation(); if (presentation === 'panel') { event.preventDefault(); onClose() } return }
    if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented || event.nativeEvent.isComposing) return
    if (event.target instanceof HTMLElement && event.target.closest(ownsEnter)) return
    if (isCritical) return
    if (confirmSheet(event.currentTarget)) event.preventDefault()
  }
  const content = <>
    <header className="sheet__header">{onBack ? <Button variant="icon" type="button" aria-label={t("hp.backSettings")} onClick={onBack}><ArrowLeft /></Button> : null}<h2><Icon aria-hidden="true" strokeWidth={1.7} />{title}</h2><Button variant="icon" type="button" className="icon-button" aria-label={t("ui.close_value_312254", { value0: title })} onClick={onClose}><X /></Button></header>
    <div className="navigation-dialog__body sheet__body nowheel nodrag nopan" role="region" aria-label={title} tabIndex={0}>{body}</div>
    {footer ?? (actions.length ? actions : null) ? <footer className="sheet__footer">{footer ?? actions}</footer> : null}
  </>
  if (presentation === 'panel') return <aside ref={surface} className="navigation-dialog sheet" data-presentation="panel" data-size={size} data-family={family} role="dialog" aria-modal="false" aria-label={title} tabIndex={-1} onKeyDown={keyDown}>{content}</aside>
  return <dialog ref={surface as RefObject<HTMLDialogElement>} className="navigation-dialog sheet" data-presentation="sheet" data-size={size} data-family={family} aria-label={title} tabIndex={-1} data-critical={isCritical} onClick={event => { if (event.target !== event.currentTarget || isCritical) return; const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose() }} onKeyDown={keyDown} onCancel={event => { event.preventDefault(); onClose() }}>
    {content}
  </dialog>
}

const MAX_COMMAND_ROWS = 40

export function CommandDialog({ registry, settingsOnly, onClose, onRun }: { registry: CommandRegistry; settingsOnly: boolean; onClose: () => void; onRun: (id: string) => void }) {
  useLocale()

  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const matched = registry.search(query).filter(command => !settingsOnly || (command.id.startsWith('settings.') && command.id !== 'settings.search'))
  // Opening the palette must stay instant on big projects: render the best matches only; typing narrows the full list.
  const rows = matched.slice(0, MAX_COMMAND_ROWS)
  const enabledRows = rows.map(command => command.enabled?.() !== false)
  const active = Math.min(cursor, Math.max(0, rows.length - 1))
  useEffect(() => { document.getElementById(`command-${active}`)?.scrollIntoView({ block: 'nearest' }) }, [active, query])
  return <NavigationDialog size="M" family="command" title={settingsOnly ? t("ui.settings_74a883") : t("ui.commands_b269dc")} onClose={onClose}>
    {settingsOnly ? <p>{t("hp.settingsIntro")}</p> : null}
    <input autoFocus aria-label={settingsOnly ? t("ui.search_settings_255b07") : t("ui.search_commands_projects_and_sessions_c91804")} role="combobox" aria-controls="command-results" aria-expanded="true" aria-activedescendant={rows[active] ? `command-${active}` : undefined} placeholder={settingsOnly ? t("ui.theme_profile_sidebar_3751ab") : t("ui.search_commands_projects_and_sessions_32c25c")} value={query} onChange={event => { setQuery(event.target.value); setCursor(0) }} onKeyDown={event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setCursor((active + (event.key === 'ArrowDown' ? 1 : -1) + Math.max(rows.length, 1)) % Math.max(rows.length, 1)) }
      if (event.key === 'Enter' && rows[active]) { event.preventDefault(); if (rows[active]!.enabled?.() !== false) onRun(rows[active]!.id) }
    }} />
    <div id="command-results" role="listbox" aria-label={t("ui.results_219c4a")} className="command-results">{rows.map((command, index) => <Button variant="ghost" role="option" aria-selected={index === active} aria-disabled={!enabledRows[index]} tabIndex={-1} id={`command-${index}`} key={command.id} type="button" disabled={!enabledRows[index]} onClick={() => onRun(command.id)}>
      <span className="command-label">{command.id==='agents.open'?<span className="agent-provider-links"><IdentityGlyph identity="codex"/><IdentityGlyph identity="claude"/></span>:<Command aria-hidden="true" strokeWidth={1.7}/>}<span><span>{command.title}</span><small>{command.description}</small></span></span><small>{command.scope}{command.shortcut ? t("ui.value_940234", { value0: formatShortcut(command.shortcut) }) : ''}</small>
    </Button>)}</div>{matched.length > rows.length ? <p className="command-more" role="status">{t('ui.more_commands', { count: matched.length - rows.length })}</p> : null}{rows.length === 0 ? <p>{t("ui.no_matching_commands_or_settings_8e847f")}</p> : null}
  </NavigationDialog>
}

export function ProfileDialog({ profile, onSave, onClose, onBack, onAccount }: { onAccount?:()=>void; profile: NavigationPreferences['profile']; onSave: (profile: NavigationPreferences['profile']) => Promise<void>; onClose: () => void; onBack?: (() => void) | undefined }) {
  useLocale()

  const [role, setRole] = useState(profile.role ?? ''); const [bio, setBio] = useState(profile.bio ?? ''); const [saving, setSaving] = useState(false)
  const [name, setName] = useState(profile.name); const [avatar, setAvatar] = useState(profile.avatar); const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false); const imageRequest = useRef(0)
  useEffect(() => () => { imageRequest.current++ }, [])
  const load = (file: File | undefined) => {
    if (!file) return
    const request = ++imageRequest.current; setLoading(true); setError(null)
    void readProfileAvatar(file).then(value => { if (request === imageRequest.current) setAvatar(value) }).catch(cause => { if (request === imageRequest.current) setError(t(cause instanceof AvatarError && cause.code === 'LIMIT' ? 'ui.choose_png_jpeg_or_webp_up_to_250_kb_1bc38a' : cause instanceof AvatarError && cause.code === 'READ' ? 'ui.the_image_could_not_be_read_da2bff' : 'target.avatarInvalid')) }).finally(() => { if (request === imageRequest.current) setLoading(false) })
  }
  return <NavigationDialog size="M" family="profile" title={t("ui.user_profile_8675f9")} onClose={() => { if (!saving) onClose() }} onBack={saving ? undefined : onBack}>
    <p>{t("ui.local_nodus_profile_no_external_account_is_connected_958115")}</p>
    {onAccount?<Button variant="secondary" type="button" onClick={onAccount}><UserRound size={16}/>{t('ui.nodus_e9fdd3')} · {getLocale()==='pt-BR'?'Entrar ou criar conta':'Sign in or create account'}</Button>:null}
    <div className="profile-preview">{avatar ? <img src={avatar} alt={t("ui.profile_preview_937879")} onError={() => { setAvatar(null); setError(t("ui.image_unavailable_using_initials_40455c")) }} /> : <span>{profileInitials(name)}</span>}</div>
    <label>{t("ui.display_name_2b7f6a")}<input placeholder={t('placeholder.NavigationDialogs_66_0')} aria-label={t("ui.display_name_2b7f6a")} maxLength={100} value={name} onChange={event => setName(event.target.value)} /></label>
    <label>{t("hp.profileRole")}<input placeholder={t('placeholder.NavigationDialogs_67_0')} aria-label={t("hp.profileRole")} maxLength={80} value={role} onChange={event => setRole(event.target.value)} /></label>
    <label>{t("hp.profileBio")}<textarea placeholder={t('placeholder.NavigationDialogs_68_0')} aria-label={t("hp.profileBio")} maxLength={280} rows={2} value={bio} onChange={event => setBio(event.target.value)} /></label>
    <label>{t("ui.avatar_ca8e82")}<input aria-label={t("ui.avatar_file_1a35e2")} type="file" disabled={saving} accept="image/png,image/jpeg,image/webp" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; load(file) }} /></label>
    {loading ? <p role="status">{t('target.avatarLoading')}</p> : null}
    <Button variant="ghost" type="button" disabled={saving} onClick={() => { imageRequest.current++; setLoading(false); setAvatar(null) }}>{t("ui.use_initials_14c2e7")}</Button>
    <p>{t("hp.avatarLocal")}</p>
    <p>{t("hp.profileAppearance")}</p>
    {error ? <p role="alert">{error}</p> : null}
    <Button variant="primary" actionIcon="save" type="button" disabled={saving || loading || !name.trim()} onClick={() => { setSaving(true); setError(null); void onSave({ name: name.trim(), avatar, role: role.trim(), bio: bio.trim() }).catch(() => setError(t("hp.profileSaveFailed"))).finally(() => setSaving(false)) }}>{t("ui.save_profile_0c8209")}</Button>
  </NavigationDialog>
}

export function SessionDialog({ current, onRename, onClose }: { current: SessionRestore; onRename: (title: string) => Promise<void>; onClose: () => void }) {
  useLocale()

  const [title, setTitle] = useState(current.session.title)
  return <NavigationDialog size="M" family="settings" title={t("ui.work_session_21aa04")} onClose={onClose}>
    <label>{t("ui.session_title_859694")}<input placeholder={t('placeholder.NavigationDialogs_84_0')} aria-label={t("ui.session_title_859694")} value={title} maxLength={200} onChange={event => setTitle(event.target.value)} /></label>
    <p>{t("ui.historical_work_context_restoring_never_starts_a_process_568232")}</p>
    <details className="technical-details"><summary>{t("ui.details_45989d")}</summary>
    <h3>{t("ui.runtime_reconciliation_00ca43")}</h3>
    <ul className="history-references">{current.runtime.map(item => <li key={item.id}><span>{item.kind}</span><strong>{item.status}</strong><code>{item.id}</code></li>)}</ul>
    {!current.runtime.length ? <p>{t("ui.no_runtime_resources_recorded_1c7305")}</p> : null}
    <h3>{t("ui.historical_runs_ed3349")}</h3>
    <ul className="history-references">{current.runs.map(run => <li key={run.id}><code>{run.id}</code><strong>{run.status}</strong>{run.handoffId ? <small>{t("ui.handoff_value_d5c1c7", { value0: run.handoffId })}</small> : null}</li>)}</ul>
    {!current.runs.length ? <p>{t("ui.no_runs_linked_to_this_session_c62cd2")}</p> : null}
    <h3>{t("ui.handoffs_29f217")}</h3><ul className="history-references">{current.session.handoffIds.map(id => <li key={id}><code>{id}</code></li>)}</ul>
    {!current.session.handoffIds.length ? <p>{t("ui.no_handoffs_linked_to_this_session_603d85")}</p> : null}
    </details>
    <Button variant="primary" actionIcon="save" type="button" onClick={() => { void onRename(title) }}>{t("ui.save_title_c4ecfe")}</Button>
  </NavigationDialog>
}
