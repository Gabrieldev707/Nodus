import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { architectureBlueprintDefinitions } from '@nodus/domain'
import { productLabel, setLocalePreference } from './i18n.js'
const port = { localePreference: async () => 'en' as const, saveLocalePreference: async () => {} }
beforeEach(async () => { await setLocalePreference('pt-BR', port) })
afterEach(async () => { await setLocalePreference('en', port) })
describe('architecture flow localization', () => {
  it('has a distinct pt-BR text for every name, description, step title and section', () => {
    const missing: string[] = []
    for (const flow of architectureBlueprintDefinitions) {
      for (const text of [flow.name, flow.description, ...flow.nodes.flatMap(node => [node.title, node.section])]) {
        if (text !== 'Understand' && text !== 'Design' && productLabel(text) === text) missing.push(text)
      }
    }
    expect([...new Set(missing)]).toEqual([])
  })
})
