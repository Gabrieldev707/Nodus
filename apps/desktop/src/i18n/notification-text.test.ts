import { describe, expect, it } from 'vitest'
import { initializeLocalePreference, notificationText, productLabel } from './i18n.js'

describe('notification text', () => {
  it('translates known parts of a notification and keeps names as they are', async () => {
    await initializeLocalePreference({ localePreference: async () => 'pt-BR', saveLocalePreference: async () => {} })
    expect(productLabel('Permission required')).toBe('Permissão necessária')
    expect(notificationText('proj · open request')).toBe('proj · pedido aberto')
    expect(notificationText('Minha Loja')).toBe('Minha Loja')
  })
})
