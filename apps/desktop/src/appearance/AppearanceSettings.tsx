import { ArrowLeft, Settings } from 'lucide-react'
import { Button } from './Button.js'
import { t, useLocale, productLabel, getAdvancedMode, setAdvancedMode } from '../i18n/i18n.js'
import { useEffect, useRef } from 'react'
import { LanguageSettings } from '../i18n/LanguageSettings.js'
import { productVersion } from '../../electron/shared/product-version.js'
import type { AppearanceSettings as Preferences } from './appearance.js'

function Choices<Value extends string>({ label, value, options, onChange }: {
  label: string; value: Value; options: readonly { value: Value; label: string }[]; onChange: (value: Value) => void
}) {
  return <fieldset className="appearance-field"><legend>{label}</legend><div className="segmented-control">
    {options.map(option => <Button variant="ghost" key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</Button>)}
  </div></fieldset>
}

export function AppearanceSettings({ settings, onChange, error, onClose, onSearch, onBack }: {
  settings: Preferences; onChange: (patch: Partial<Preferences>) => void; error: string | null; onClose: () => void; onSearch?: () => void; onBack?: (() => void) | undefined
}) {
  useLocale()

  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    const element = dialog.current!
    element.showModal(); element.focus({ preventScroll: true })
    return () => { element.close(); if (previous instanceof HTMLElement && previous.isConnected) previous.focus() }
  }, [])
  return <dialog ref={dialog} className="appearance-dialog sheet" data-presentation="sheet" data-size="L" tabIndex={-1} aria-labelledby="appearance-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <header className="appearance-header sheet__header">{onBack ? <Button variant="icon" type="button" aria-label={t("hp.backSettings")} onClick={onBack}><ArrowLeft /></Button> : null}<div><span className="appearance-eyebrow">{t("ui.settings_74a883")}</span><h2 id="appearance-title"><Settings aria-hidden="true" size={20} strokeWidth={1.7} />{t("ui.appearance_3907fa")}</h2></div>
      <Button variant="icon" type="button" className="icon-button" aria-label={t("ui.close_appearance_a4c30c")} onClick={onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></Button>
    </header>
    <div className="navigation-dialog__body sheet__body" role="region" aria-labelledby="appearance-title" tabIndex={0}>
    <LanguageSettings />
    <label className="appearance-advanced"><input type="checkbox" checked={getAdvancedMode()} onChange={event => setAdvancedMode(event.target.checked)} /> <span>{t('settings.advanced.toggle')}</span></label>
    <p className="appearance-hint">{t('settings.advanced.description')}</p>
    <p className="appearance-hint">{t('settings.version', { version: productVersion })}</p>
    <p className="appearance-intro">{t("ui.a_quieter_space_for_your_work_changes_apply_immediately_c1bf85")}</p>
    {onSearch ? <Button variant="ghost" actionIcon="search" type="button" onClick={onSearch}>{t("ui.search_settings_255b07")}</Button> : null}
    <Choices label={t("ui.appearance_3907fa")} value={settings.appearance === "DARK" ? settings.darkTone : settings.appearance} onChange={value => onChange(value === "GRAPHITE" || value === "TRUE_BLACK" ? { appearance: "DARK", darkTone: value } : { appearance: value })} options={[{ value: "LIGHT", label: t("ui.pure_light_91a3cd") }, { value: "GRAPHITE", label: t("ui.graphite_1d261a") }, { value: "TRUE_BLACK", label: t("ui.true_black_2a2ad7") }, { value: "SYSTEM", label: t("ui.system_6725e7") }]} />
    {settings.appearance === "SYSTEM" ? <Choices label={t("ui.dark_tone_239204")} value={settings.darkTone} onChange={darkTone => onChange({ darkTone })} options={[{ value: 'GRAPHITE', label: t("ui.graphite_1d261a") }, { value: 'TRUE_BLACK', label: t("ui.true_black_2a2ad7") }]} /> : null}
    <p className="appearance-hint">{t("ui.system_follows_your_operating_system_using_your_selected_dar_570b78")}</p>
    <Choices label={t("ui.density_77a283")} value={settings.density} onChange={density => onChange({ density })} options={[{ value: 'COMPACT', label: t("ui.compact_994526") }, { value: 'COMFORTABLE', label: t("ui.comfortable_459a23") }, { value: 'SPACIOUS', label: t("ui.spacious_57edf2") }]} />
    <div className="appearance-fonts">
      <label><span id="appearance-ui-font-label">{t("ui.interface_font_ad55b7")}</span><select aria-labelledby="appearance-ui-font-label" value={settings.uiFont} onChange={event => onChange({ uiFont: event.target.value === 'SYSTEM' ? 'SYSTEM' : 'GEIST' })}><option value="GEIST">{t("ui.geist_21b9a3")}</option><option value="SYSTEM">{t("ui.system_font_a6e7cd")}</option></select></label>
      <label><span id="appearance-code-font-label">{t("ui.code_font_5bb762")}</span><select aria-labelledby="appearance-code-font-label" value={settings.monoFont} onChange={event => onChange({ monoFont: event.target.value === 'SYSTEM' ? 'SYSTEM' : 'JETBRAINS_MONO' })}><option value="JETBRAINS_MONO">{t("ui.jetbrains_mono_22c971")}</option><option value="SYSTEM">{t("ui.system_monospace_1b23f6")}</option></select></label>
    </div>
    <div className="appearance-preview"><span>{t("ui.context_connected_d47f27")}</span><code className="appearance-code-sample">nodus / workspace / ação</code></div>
    <p className="appearance-hint">{t("ui.fonts_are_included_locally_reduced_motion_follows_your_opera_918886")}</p>
    {error ? <p role="alert" className="appearance-error">{productLabel(error)}</p> : <p className="appearance-saved" role="status">{t("ui.preferences_are_saved_locally_when_changed_feaf2e")}</p>}
    </div>
  </dialog>
}
