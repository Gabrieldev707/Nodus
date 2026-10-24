import type { Blueprint, Recipe } from './library.js'

// Media production is not a capability of the current text/CLI adapters.
// These recipes prepare work and record evidence; they never dispatch a generator.
const definitions: Array<[string, Recipe['primitive'], string, string]> = [
  ['media_brief', 'NOTE', 'Creative brief', 'Record the audience, objective, style, dimensions or aspect ratio, delivery format, constraints and acceptance criteria. For edits, list exactly what may change and what must be preserved. For video, include duration, shots, audio and captions.'],
  ['media_references', 'FILES', 'Originals and references', 'Select original files and references explicitly from this project. Preserve originals. Record provenance and permission to use each asset. Do not assume an agent can see pixels or video merely because a file path is present.'],
  ['image_generation_setup', 'NOTE', 'Image generator requirements', 'BLOCKED: Nodus has no integrated image-generation adapter. Record the intended generator, supported model, output dimensions and estimated cost. A ChatGPT login or a text/CLI agent does not enable image generation here. Do not mark an image produced until a real file is inspected.'],
  ['image_edit_setup', 'NOTE', 'Image editing requirements', 'BLOCKED: Nodus has no integrated image-editing adapter. Record the original file, mask or edit region, preservation rules, intended editor and cost. Never overwrite the original. A text response is not an edited image.'],
  ['video_generation_setup', 'NOTE', 'Video generator requirements', 'BLOCKED: Nodus has no integrated video-generation adapter. Record the generator, duration, resolution, frame rate, audio support and cost. Prepare a shot list and storyboard first. A script or storyboard is not a rendered video.'],
  ['media_quality', 'NOTE', 'Media quality review', 'Record observed evidence: actual file path, readable format, dimensions, and comparison against the brief. For photo edits compare identity, texture and unedited regions with the original. For video inspect duration, continuity, audio and captions. A missing or unreadable output remains blocked; agent prose is not proof.'],
  ['media_delivery', 'NOTE', 'Delivery checklist', 'List only real reviewed files, their format, size and destination. Keep originals separate from derivatives. Generation, export and publishing are not automatic. Do not claim delivery from a prompt, script, planned filename or text-only result.'],
]

export const mediaRecipeDefinitions = definitions.map(([id, primitive, name, guidance]) => ({
  id, version: 1, name, description: guidance, category: 'Creative', primitive,
  inputs: ['INTENT', 'CONTEXT', 'EVIDENCE', 'DECISION', 'RESULT'],
  outputs: primitive === 'FILES' ? ['EVIDENCE', 'CONTEXT'] : ['CONTEXT', 'DECISION'],
  requiredCapabilities: [], optionalCapabilities: [], guidance,
} satisfies Recipe))

type Step = readonly [recipeId: string, title: string]
interface MediaFlow { id: string; name: string; description: string; steps: readonly Step[] }
const flows: readonly MediaFlow[] = [
  { id: 'media_create_image', name: 'Create image', description: 'Prepare a brief, references and an agent for image creation, then inspect and deliver real output. Image generation is not integrated yet.', steps: [
    ['media_brief', 'Image brief'], ['media_references', 'Image references'], ['image_generation_setup', 'Configure image generation'], ['execution', 'Prepare image prompt with an agent'], ['media_quality', 'Inspect generated image'], ['media_delivery', 'Deliver reviewed image'],
  ] },
  { id: 'media_edit_image', name: 'Edit image', description: 'Plan a bounded image edit, preserve the original and compare the result. Image editing is not integrated yet.', steps: [
    ['media_brief', 'Image edit instructions'], ['media_references', 'Original image and edit region'], ['image_edit_setup', 'Configure image editing'], ['execution', 'Prepare image edit with an agent'], ['media_quality', 'Compare original and edited image'], ['media_delivery', 'Deliver image derivative'],
  ] },
  { id: 'media_edit_photo', name: 'Edit photo', description: 'Prepare a photo retouch with explicit preservation rules, compare before and after and review the derivative. Photo editing is not integrated yet.', steps: [
    ['media_brief', 'Photo retouch brief'], ['media_references', 'Original photo and references'], ['image_edit_setup', 'Configure photo editing'], ['execution', 'Prepare photo retouch with an agent'], ['media_quality', 'Review photo before and after'], ['media_delivery', 'Deliver photo derivative'],
  ] },
  { id: 'media_create_video', name: 'Create video', description: 'Plan a script, storyboard and shots with an agent; inspect video and audio before delivery. Video generation is not integrated yet.', steps: [
    ['media_brief', 'Video brief'], ['media_references', 'Video references and source assets'], ['execution', 'Prepare script and storyboard with an agent'], ['video_generation_setup', 'Configure video generation'], ['media_quality', 'Inspect rendered video and audio'], ['media_delivery', 'Deliver reviewed video'],
  ] },
  { id: 'media_campaign', name: 'Create campaign', description: 'Plan a campaign, image concepts, video script and copy with agents, then review actual assets. Image and video generation are not integrated yet.', steps: [
    ['media_brief', 'Campaign audience and objective'], ['media_references', 'Brand assets and references'], ['execution', 'Prepare campaign concept and copy with an agent'], ['image_generation_setup', 'Configure campaign images'], ['execution', 'Prepare campaign storyboard with an agent'], ['video_generation_setup', 'Configure campaign video'], ['media_quality', 'Review campaign assets and claims'], ['media_delivery', 'Deliver campaign package'],
  ] },
]

export const mediaBlueprintDefinitions: readonly Blueprint[] = flows.map(flow => ({
  id: flow.id, version: 1, name: flow.name, description: flow.description, category: 'Creative', color: 'PURPLE', builtIn: true, layout: 'ROWS',
  tags: ['creative', 'media', 'agent', ...new Set(flow.steps.map(([recipe]) => recipe))],
  nodes: flow.steps.map(([recipeId, title], index) => ({ key: `step_${index}`, recipeId, recipeVersion: 1, title, section: index < 2 ? 'Brief and references' : recipeId === 'media_quality' || recipeId === 'media_delivery' ? 'Review and deliver' : 'Prepare production' })),
  connections: flow.steps.slice(1).map(([recipeId], index) => ({ source: `step_${index}`, target: `step_${index + 1}`, semantic: recipeId === 'media_quality' ? 'VALIDATION' : flow.steps[index]![0] === 'media_references' ? 'EVIDENCE' : 'PROGRESSION' })),
  requiredCapabilities: [], optionalCapabilities: [],
}))

export type MediaRequirement = 'IMAGE_GENERATION' | 'IMAGE_EDITING' | 'VIDEO_GENERATION'
const requirements: Readonly<Record<string, MediaRequirement>> = {
  image_generation_setup: 'IMAGE_GENERATION', image_edit_setup: 'IMAGE_EDITING', video_generation_setup: 'VIDEO_GENERATION',
}
/** Describes the current build, not provider/account authentication or successful execution. */
export function assessBlueprint(blueprint: Blueprint) {
  const agentSteps = blueprint.nodes.filter(node => node.recipeId === 'execution').length
  const missingMedia = [...new Set(blueprint.nodes.flatMap(node => requirements[node.recipeId] ? [requirements[node.recipeId]!] : []))]
  return { agentSteps, missingMedia, mode: missingMedia.length ? 'MEDIA_PREPARATION' as const : agentSteps ? 'AGENT_ASSISTED' as const : 'ORGANIZATION' as const }
}
