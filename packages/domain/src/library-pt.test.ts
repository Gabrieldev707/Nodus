import { describe, expect, it } from 'vitest'
import { builtInBlueprints, builtInRecipes } from './library.js'
import { libraryPtBR, libraryText } from './library-pt.js'

describe('pt-BR Library text', () => {
  it('covers every built-in step title and recipe guidance, so pt-BR Notes never start in English', () => {
    const missing = [
      ...builtInBlueprints.flatMap(blueprint => blueprint.nodes.map(node => node.title)),
      ...builtInRecipes.map(recipe => recipe.guidance),
    ].filter(text => !libraryPtBR[text])
    expect([...new Set(missing)]).toEqual([])
  })

  it('leaves English and unknown text unchanged', () => {
    expect(libraryText('Discuss decisions', 'en')).toBe('Discuss decisions')
    expect(libraryText('Discuss decisions', 'pt-BR')).toBe('Discutir decisões')
    expect(libraryText('Something new', 'pt-BR')).toBe('Something new')
  })
})

describe('superseded built-in flows', () => {
  it('point to an existing fuller flow and stay resolvable for Paths created from them', async () => {
    const { supersededBlueprints } = await import('./library.js')
    for (const [old, replacement] of Object.entries(supersededBlueprints)) {
      expect(builtInBlueprints.some(item => item.id === old)).toBe(true)
      expect(builtInBlueprints.some(item => item.id === replacement)).toBe(true)
    }
  })
})
