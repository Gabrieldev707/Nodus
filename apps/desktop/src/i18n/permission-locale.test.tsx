import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { PermissionCenter } from '../permissions/PermissionCenter.js'
import { setLocalePreference } from './i18n.js'

afterEach(() => setLocalePreference('system'))
describe('localized permission decision contract', () => {
  it.each(['en', 'pt-BR'] as const)('keeps stored decisions canonical while presenting %s', locale => {
    setLocalePreference(locale)
    const markup = renderToStaticMarkup(<PermissionCenter projectId={null} onClose={() => undefined} />)
    expect(markup).toContain('<option value="ALLOW">')
    expect(markup).toContain('<option value="ASK" selected="">')
    expect(markup).toContain('<option value="DENY">')
    if (locale === 'pt-BR') {
      expect(markup).toContain('value="ALLOW">PERMITIR')
      expect(markup).toMatch(/value="NETWORK_ACCESS"(?: selected="")?>Acessar a rede/)
    }
  })
})
