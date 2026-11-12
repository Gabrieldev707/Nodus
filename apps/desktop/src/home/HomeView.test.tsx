import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { builtInBlueprints } from '@nodus/domain'
import { setLocalePreference } from '../i18n/i18n.js'
import { primaryHeader } from '../navigation/header-model.js'
import { HomeView, homePaths } from './HomeView.js'
import { goalFor } from '../library/LibraryView.js'

const port = { localePreference: async () => 'en' as const, saveLocalePreference: async () => {} }
const noop = () => {}
afterEach(async () => { await setLocalePreference('en', port) })

describe('Home: three paths', () => {
  it('starts a new system with a build goal while keeping architecture reviews and decisions in review', () => {
    expect(goalFor('arch_new_system')).toBe('BUILD')
    expect(goalFor('arch_layer_review')).toBe('REVIEW')
    expect(goalFor('arch_decision')).toBe('REVIEW')
    expect(goalFor('existing_system')).toBe('INVESTIGATE')
  })
  it('maps every card to an existing architecture Blueprint', () => {
    expect(homePaths.map(path => path.flowId)).toEqual(['arch_layer_review', 'arch_decision', 'arch_new_system'])
    for (const path of homePaths) expect(builtInBlueprints.some(item => item.id === path.flowId && item.builtIn)).toBe(true)
  })
  describe('pt-BR', () => {
    beforeEach(async () => { await setLocalePreference('pt-BR', port) })
    it('shows three localized cards and asks for the folder only when no project is open', () => {
      const without = renderToStaticMarkup(<HomeView projectName={null} onStart={noop} onOpenProject={noop} onLibrary={noop} />)
      expect(without).toContain('O que você quer fazer?')
      for (const title of ['Revisar uma arquitetura', 'Tomar uma decisão (ADR)', 'Projetar um sistema novo']) expect(without).toContain(title)
      expect(without.match(/<article/g)).toHaveLength(3)
      expect(without).toContain('Abrir pasta do projeto')
      expect(without).toContain('Planejar arquitetura')
      const withProject = renderToStaticMarkup(<HomeView projectName="orders-service" onStart={noop} onOpenProject={noop} onLibrary={noop} />)
      expect(withProject).toContain('Projeto: orders-service')
      expect(withProject).not.toContain('Abrir pasta do projeto')
      expect(withProject).not.toMatch(/\b(Start review|Make a decision)\b/)
    })
    it('names the view in the header', () => { expect(primaryHeader('home', null, null).title).toBe('Início') })
  })
  it('has English copy with no leftover keys', () => {
    const html = renderToStaticMarkup(<HomeView projectName={null} onStart={noop} onOpenProject={noop} onLibrary={noop} />)
    expect(html).toContain('What do you want to do?')
    expect(html).not.toMatch(/home\.[a-z]+/)
  })
})
