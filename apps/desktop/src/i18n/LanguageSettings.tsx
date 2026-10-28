import { getLocalePreference, localePersistenceFailed, localePersistencePending, setLocalePreference, t, useLocale } from './i18n.js'

export function LanguageSettings() {
  useLocale()
  return <fieldset className="appearance-field"><legend>{t('settings.language')}</legend>
    <label>{t('settings.language')}<select aria-label={t('settings.language')} disabled={localePersistencePending()} aria-busy={localePersistencePending()} value={getLocalePreference()} onChange={event => void setLocalePreference(event.target.value as 'en' | 'pt-BR' | 'system')}>
      <option value="system">{t('settings.systemLanguage')}</option><option value="en">English</option><option value="pt-BR">Português (Brasil)</option>
    </select></label><p className="appearance-hint">{t('settings.languageHint')}</p>
    {localePersistenceFailed() ? <p role="alert">{t('settings.languageSaveFailed')}</p> : null}
  </fieldset>
}
