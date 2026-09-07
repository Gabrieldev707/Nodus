import { useEffect, useRef } from 'react'
import type { AppearanceSettings as Preferences } from './appearance.js'

function Choices<Value extends string>({ label, value, options, onChange }: {
  label: string; value: Value; options: readonly { value: Value; label: string }[]; onChange: (value: Value) => void
}) {
  return <fieldset className="appearance-field"><legend>{label}</legend><div className="segmented-control">
    {options.map(option => <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>)}
  </div></fieldset>
}

export function AppearanceSettings({ settings, onChange, error, onClose, onSearch }: {
  settings: Preferences; onChange: (patch: Partial<Preferences>) => void; error: string | null; onClose: () => void; onSearch?: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    const element = dialog.current!
    element.showModal()
    return () => { element.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  return <dialog ref={dialog} className="appearance-dialog" aria-labelledby="appearance-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <header className="appearance-header"><div><span className="appearance-eyebrow">Settings</span><h2 id="appearance-title">Appearance</h2></div>
      <button type="button" className="icon-button" aria-label="Close appearance" onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button>
    </header>
    <p className="appearance-intro">A quieter space for your work. Changes apply immediately.</p>
    {onSearch ? <button type="button" onClick={onSearch}>Search settings</button> : null}
    <Choices label="Appearance" value={settings.appearance} onChange={appearance => onChange({ appearance })} options={[{ value: 'LIGHT', label: 'Pure Light' }, { value: 'DARK', label: 'Dark' }, { value: 'SYSTEM', label: 'System' }]} />
    <Choices label="Dark tone" value={settings.darkTone} onChange={darkTone => onChange({ darkTone })} options={[{ value: 'GRAPHITE', label: 'Graphite' }, { value: 'TRUE_BLACK', label: 'True Black' }]} />
    <p className="appearance-hint">System follows your operating system, using your selected dark tone.</p>
    <Choices label="Density" value={settings.density} onChange={density => onChange({ density })} options={[{ value: 'COMPACT', label: 'Compact' }, { value: 'COMFORTABLE', label: 'Comfortable' }, { value: 'SPACIOUS', label: 'Spacious' }]} />
    <div className="appearance-fonts">
      <label><span id="appearance-ui-font-label">Interface font</span><select aria-labelledby="appearance-ui-font-label" value={settings.uiFont} onChange={event => onChange({ uiFont: event.target.value === 'SYSTEM' ? 'SYSTEM' : 'GEIST' })}><option value="GEIST">Geist</option><option value="SYSTEM">System font</option></select></label>
      <label><span id="appearance-code-font-label">Code font</span><select aria-labelledby="appearance-code-font-label" value={settings.monoFont} onChange={event => onChange({ monoFont: event.target.value === 'SYSTEM' ? 'SYSTEM' : 'JETBRAINS_MONO' })}><option value="JETBRAINS_MONO">JetBrains Mono</option><option value="SYSTEM">System monospace</option></select></label>
    </div>
    <div className="appearance-preview"><span>Context, connected.</span><code className="appearance-code-sample">nodus / workspace / ação</code></div>
    <p className="appearance-hint">Fonts are included locally. Reduced motion follows your operating system.</p>
    {error ? <p role="alert" className="appearance-error">{error}</p> : <p className="appearance-saved" role="status">Preferences are saved locally when changed.</p>}
  </dialog>
}
