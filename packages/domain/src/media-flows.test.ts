import { describe, expect, it } from 'vitest'
import { assessBlueprint, mediaBlueprintDefinitions, mediaRecipeDefinitions } from './media-flows.js'
import { builtInBlueprints, builtInRecipes, suggestBlueprint, validateComposition } from './library.js'

describe('Creative flow readiness and intent', () => {
  it('resolves real recipes, requires an explicit agent and retains review and delivery in every media flow', () => {
    expect(mediaBlueprintDefinitions).toHaveLength(5)
    for (const flow of mediaBlueprintDefinitions) {
      expect(() => validateComposition(flow, builtInRecipes, ['MANUAL_SOURCES'], [])).not.toThrow()
      const readiness = assessBlueprint(flow)
      expect(readiness.mode).toBe('MEDIA_PREPARATION')
      expect(readiness.agentSteps).toBeGreaterThan(0)
      expect(readiness.missingMedia.length).toBeGreaterThan(0)
      expect(flow.nodes.at(-2)?.recipeId).toBe('media_quality')
      expect(flow.nodes.at(-1)?.recipeId).toBe('media_delivery')
    }
    expect(assessBlueprint(mediaBlueprintDefinitions.find(flow => flow.id === 'media_campaign')!)).toMatchObject({ agentSteps: 2, missingMedia: ['IMAGE_GENERATION', 'VIDEO_GENERATION'] })
    expect(mediaRecipeDefinitions.filter(recipe => recipe.id.endsWith('_setup')).every(recipe => recipe.primitive === 'NOTE' && recipe.guidance.startsWith('BLOCKED:'))).toBe(true)
  })
  it('assesses the actual composition, including duplicated user definitions, without claiming a configured executor', () => {
    const flow = mediaBlueprintDefinitions[0]!
    expect(assessBlueprint({ ...flow, id: 'user_copy', builtIn: false })).toEqual(assessBlueprint(flow))
    expect(assessBlueprint(builtInBlueprints.find(item => item.id === 'product_discovery')!)).toEqual({ agentSteps: 0, missingMedia: [], mode: 'ORGANIZATION' })
    expect(assessBlueprint(builtInBlueprints.find(item => item.id === 'web_app')!)).toEqual({ agentSteps: 1, missingMedia: [], mode: 'AGENT_ASSISTED' })
  })
  it.each([
    ['criar imagem para produto', 'media_create_image'], ['create image', 'media_create_image'],
    ['editar imagem de uma loja', 'media_edit_image'], ['edit image', 'media_edit_image'],
    ['retocar foto', 'media_edit_photo'], ['photo retouch', 'media_edit_photo'],
    ['criar vídeo de uma loja', 'media_create_video'], ['create video', 'media_create_video'],
    ['campanha com imagem e vídeo', 'media_campaign'], ['campaign video', 'media_campaign'],
  ])('suggests %s as %s without a model request', (idea, id) => expect(suggestBlueprint(idea).id).toBe(id))
  it('preserves investigation intent when media words appear in an existing task', () => {
    expect(suggestBlueprint('bug no upload de imagem').id).toBe('flow_bug_fix')
    expect(suggestBlueprint('security review of photo upload').id).toBe('security')
    expect(suggestBlueprint('refactor video module').id).toBe('refactor')
    expect(suggestBlueprint('uma loja de fotografia').id).toBe('flow_web_app')
  })
})
