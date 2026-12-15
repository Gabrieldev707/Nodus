import { z } from 'zod'
import { entityIdSchema, nodeTypeSchema } from './schemas.js'
import { targetedFlowDefinitions } from './targeted-flows.js'
import { flowRunSchema } from './flow-run.js'
import { architectureBlueprintDefinitions } from './architecture-flows.js'
import { mediaBlueprintDefinitions, mediaRecipeDefinitions } from './media-flows.js'
import { engineeringMethodSchema, enrichEngineeringBlueprint } from './engineering-flows.js'
import { scoreFlows } from './flow-guide.js'

export const integrationCapabilitySchema = z.enum(['WEB_RESEARCH', 'MANUAL_SOURCES', 'DRIVE_READ', 'DRIVE_SEARCH', 'CALENDAR_READ', 'MAIL_READ', 'MAIL_SEARCH', 'GITHUB_READ'])
export type IntegrationCapability = z.infer<typeof integrationCapabilitySchema>
export const relationshipSchema = z.enum(['PROGRESSION', 'CONTEXT', 'EVIDENCE', 'REFERENCE', 'VALIDATION', 'DEPENDENCY'])
export const pathColorSchema = z.enum(['BLUE', 'GREEN', 'AMBER', 'PURPLE', 'NEUTRAL'])
const logicalType = z.enum(['INTENT', 'EVIDENCE', 'DECISION', 'CONTEXT', 'RESULT'])
const label = z.string().trim().min(1).max(200)
const key = z.string().regex(/^[a-z][a-z0-9_-]{0,79}$/)
export const recipeSchema = z.object({
  id: key, version: z.number().int().positive(), name: label, description: z.string().min(1).max(2000),
  category: label, primitive: nodeTypeSchema, inputs: z.array(logicalType).max(5), outputs: z.array(logicalType).max(5),
  requiredCapabilities: z.array(integrationCapabilitySchema).max(8), optionalCapabilities: z.array(integrationCapabilitySchema).max(8),
  guidance: z.string().min(1).max(8000),
}).strict()
export type Recipe = z.infer<typeof recipeSchema>
export const blueprintSchema = z.object({
  id: key, version: z.number().int().positive(), name: label, description: z.string().min(1).max(2000), category: label,
  tags: z.array(label).max(20), builtIn: z.boolean(), color: pathColorSchema,
  layout: z.enum(['LAYERED', 'ROWS']).optional(),
  nodes: z.array(z.object({ key, recipeId: key, recipeVersion: z.number().int().positive(), title: label, section: label, method: engineeringMethodSchema.optional(), template: z.object({ en: z.string().max(8000), 'pt-BR': z.string().max(8000) }).strict().optional() }).strict()).min(1).max(100),
  connections: z.array(z.object({ source: key, target: key, semantic: relationshipSchema }).strict()).max(400),
  requiredCapabilities: z.array(integrationCapabilitySchema).max(8), optionalCapabilities: z.array(integrationCapabilitySchema).max(8),
}).strict().superRefine((value, ctx) => {
  const ids = new Set(value.nodes.map(node => node.key))
  if (ids.size !== value.nodes.length) ctx.addIssue({ code: 'custom', message: 'Duplicate Blueprint node identity' })
  const pairs = new Set<string>()
  for (const edge of value.connections) {
    const pair = `${edge.source}:${edge.target}`
    if (!ids.has(edge.source) || !ids.has(edge.target) || edge.source === edge.target || pairs.has(pair)) ctx.addIssue({ code: 'custom', message: 'Invalid or duplicate Blueprint relationship' })
    pairs.add(pair)
  }
})
export type Blueprint = z.infer<typeof blueprintSchema>
export const builderAnswersSchema = z.object({
  idea: z.string().max(8000), region: z.string().max(200), goal: z.enum(['DISCOVER', 'BUILD', 'INVESTIGATE', 'REVIEW']),
  research: z.boolean(), locale: z.enum(['en', 'pt-BR']).optional(), acknowledgedMissing: z.array(integrationCapabilitySchema).max(8),
}).strict()
export type BuilderAnswers = z.infer<typeof builderAnswersSchema>
export const builderDraftSchema = z.object({
  id: entityIdSchema, projectId: entityIdSchema, blueprint: blueprintSchema, answers: builderAnswersSchema,
  status: z.enum(['DRAFT', 'APPLIED']), pathId: entityIdSchema.nullable(), canvasVersion: z.number().int().nonnegative(),
  createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
}).strict()
export type BuilderDraft = z.infer<typeof builderDraftSchema>
export const pathSchema = z.object({
  id: entityIdSchema, projectId: entityIdSchema, originBlueprintId: key, originBlueprintVersion: z.number().int().positive(),
  name: label, color: pathColorSchema, nodeIds: z.array(entityIdSchema).min(1).max(100), connectionIds: z.array(entityIdSchema).max(400),
  sections: z.array(z.object({ name: label, nodeIds: z.array(entityIdSchema).min(1).max(100) }).strict()).max(100),
  status: z.enum(['ACTIVE', 'COMPLETE', 'PAUSED']), createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
  run: flowRunSchema.optional(),
  /** What the user asked for when the flow was created; agents need it to know the concrete goal of each step. */
  objective: z.string().max(8000).optional(),
}).strict()
export type LibraryPath = z.infer<typeof pathSchema>

const recipeDefinitions: Array<[string, Recipe['primitive'], string, Recipe['inputs'], Recipe['outputs'], string]> = [
  ['discussion', 'CONVERSATION', 'Discuss decisions', ['INTENT', 'CONTEXT', 'EVIDENCE'], ['DECISION', 'CONTEXT'], 'Discuss selected evidence and constraints. Capture only useful excerpts. Provider messages never run code.'],
  ['requirements', 'NOTE', 'Define requirements', ['DECISION', 'EVIDENCE', 'CONTEXT'], ['INTENT', 'CONTEXT'], 'Record the goal, users, constraints, acceptance criteria, assumptions and open questions.'],
  ['research', 'BROWSER', 'Gather references', ['INTENT'], ['EVIDENCE'], 'Gather public references explicitly. Save Sources with URL, retrieval time and selected evidence; distinguish observations from recommendations.'],
  ['architecture', 'DIAGRAM', 'Map architecture', ['CONTEXT', 'DECISION'], ['CONTEXT'], 'Map components, data, ownership and trust boundaries. Identify dependencies and failure paths before implementation.'],
  ['files', 'FILES', 'Inspect existing files', ['INTENT', 'CONTEXT'], ['CONTEXT', 'EVIDENCE'], 'Choose relevant files from the current project. Include only explicit selections and inspect Git state.'],
  ['execution', 'TERMINAL', 'Implement explicitly', ['INTENT', 'CONTEXT'], ['RESULT'], 'Choose Codex or Claude Code and an execution profile inside this Canvas block. Select context, review the task and permissions, then start deliberately. Connections never trigger execution.'],
  ['validation', 'NOTE', 'Validate outcomes', ['RESULT', 'INTENT', 'DECISION', 'CONTEXT'], ['EVIDENCE', 'DECISION'], 'Record actual checks, observed results, diff, known limitations and provenance. Never infer success from agent prose.'],
  ['review', 'CONVERSATION', 'Review evidence', ['RESULT', 'EVIDENCE', 'CONTEXT'], ['DECISION'], 'Review explicit findings or an executor Result with its original provenance. Decide the next action before creating another Handoff.'],
]
export const builtInRecipes: readonly Recipe[] = [...recipeDefinitions.map(([id, primitive, name, inputs, outputs, guidance]) => recipeSchema.parse({ id, version: 1, name, primitive, inputs, outputs, guidance, description: guidance, category: 'Core', requiredCapabilities: [], optionalCapabilities: id === 'research' ? ['WEB_RESEARCH'] : [] })), ...mediaRecipeDefinitions.map(recipe => recipeSchema.parse(recipe))]

const definitions: Array<[string, string, string, string, Blueprint['color'], string[]]> = [
  ['product_discovery', 'Product Discovery', 'Product', 'Define users, pains, evidence, scope and measurable acceptance criteria before building.', 'BLUE', ['research', 'discussion', 'requirements', 'review']],
  ['web_app', 'Web App — Idea to Build', 'Build', 'Turn an app idea into requirements, architecture, explicit implementation and validation.', 'GREEN', ['discussion', 'requirements', 'architecture', 'execution', 'validation']],
  ['feature', 'Feature Development', 'Build', 'Inspect the existing system, bound a feature, implement it and verify compatibility.', 'GREEN', ['files', 'discussion', 'requirements', 'execution', 'validation']],
  ['bug', 'Bug Investigation', 'Investigate', 'Collect reproduction evidence, inspect affected files, test a hypothesis and verify a focused fix.', 'AMBER', ['requirements', 'files', 'discussion', 'execution', 'validation']],
  ['research', 'Research', 'Research', 'Gather traceable references, separate findings from assumptions and record decisions.', 'BLUE', ['requirements', 'research', 'discussion', 'validation']],
  ['market', 'Market Research', 'Research', 'Explore a region, market segments, pricing, demand signals and gaps using selected Sources.', 'BLUE', ['requirements', 'research', 'discussion', 'validation']],
  ['competitors', 'Competitor Analysis', 'Research', 'Compare named competitors, positioning, pricing, UX and trust patterns with source evidence.', 'BLUE', ['requirements', 'research', 'discussion', 'review']],
  ['ux', 'UX Research', 'Design', 'Define user tasks, gather UX evidence, examine pain points and prioritize testable improvements.', 'BLUE', ['requirements', 'research', 'discussion', 'architecture', 'validation']],
  ['architecture', 'Architecture Design', 'Design', 'Inspect constraints and existing code; map ownership, dependencies and trust boundaries.', 'PURPLE', ['files', 'requirements', 'discussion', 'architecture', 'review']],
  ['security', 'Security Review', 'Review', 'Inspect threats and trust boundaries, preserve evidence, prioritize findings and validate remediation.', 'PURPLE', ['files', 'architecture', 'discussion', 'requirements', 'validation']],
  ['onboarding', 'Codebase Onboarding', 'Investigate', 'Inspect entry points, modules and operational paths; build a source-backed system map.', 'BLUE', ['files', 'discussion', 'architecture', 'requirements']],
  ['refactor', 'Refactor', 'Build', 'Define behavior invariants and scope, inspect dependencies, implement a bounded change and check regressions.', 'GREEN', ['files', 'requirements', 'architecture', 'execution', 'validation']],
  ['api', 'API Development', 'Build', 'Define contracts and permissions, model the interface, implement explicitly and test consumers.', 'GREEN', ['requirements', 'architecture', 'files', 'execution', 'validation']],
  ['release', 'Release Preparation', 'Delivery', 'Review Git and product evidence, validate release criteria, record risks and prepare an explicit release decision.', 'AMBER', ['files', 'requirements', 'validation', 'review']],
  ['existing_system', 'Existing System / Project Investigation', 'Investigate', 'Investigate an existing codebase through Files, Conversation, Architecture and an explicit Terminal Handoff.', 'AMBER', ['files', 'discussion', 'architecture', 'requirements', 'execution', 'validation']],
]
const originalBlueprints: readonly Blueprint[] = definitions.map(([id, name, category, description, color, recipeIds]) => blueprintSchema.parse({
  id, version: 1, name, description, category, color, builtIn: true, tags: [category.toLowerCase(), ...recipeIds],
  nodes: recipeIds.map((recipeId, index) => ({ key: `step_${index}`, recipeId, recipeVersion: 1, title: builtInRecipes.find(recipe => recipe.id === recipeId)!.name, section: index < 2 ? 'Understand' : recipeId === 'execution' ? 'Implement' : 'Decide and validate' })),
  connections: recipeIds.slice(1).map((recipeId, index) => ({ source: `step_${index}`, target: `step_${index + 1}`, semantic: recipeId === 'validation' ? 'VALIDATION' : recipeIds[index] === 'research' ? 'EVIDENCE' : 'CONTEXT' })),
  requiredCapabilities: [], optionalCapabilities: recipeIds.includes('research') ? ['WEB_RESEARCH'] : id === 'release' ? ['GITHUB_READ', 'CALENDAR_READ'] : [],
}))

export const legacyBuiltInBlueprints: readonly Blueprint[] = [...originalBlueprints, ...targetedFlowDefinitions.map(flow => blueprintSchema.parse({
  id: flow.id, version: 1, name: flow.name, description: flow.description, category: flow.category, color: flow.color, builtIn: true,
  tags: [flow.category.toLowerCase(), 'flow', ...new Set(flow.steps.map(step => step.recipeId))],
  layout: 'ROWS',
  nodes: flow.steps.map((step, index) => ({ key: 'step_' + index, recipeId: step.recipeId, recipeVersion: 1, title: step.title, section: index < 2 ? 'Understand' : step.recipeId === 'execution' ? 'Implement' : 'Decide and validate' })),
  connections: flow.steps.slice(1).map((step, index) => ({ source: 'step_' + index, target: 'step_' + (index + 1), semantic: step.recipeId === 'validation' ? 'VALIDATION' : flow.steps[index]!.recipeId === 'research' ? 'EVIDENCE' : 'PROGRESSION' })),
  requiredCapabilities: [], optionalCapabilities: flow.steps.some(step => step.recipeId === 'research') ? ['WEB_RESEARCH'] : [],
})), ...architectureBlueprintDefinitions.map(flow => blueprintSchema.parse(flow)), ...mediaBlueprintDefinitions.map(flow => blueprintSchema.parse(flow))]
export const builtInBlueprints: readonly Blueprint[] = legacyBuiltInBlueprints.map(enrichEngineeringBlueprint)

/** Shared geometry keeps preview layout and persisted flow nodes aligned. */
export function recipeNodeSize(recipe: Recipe): {width:number;height:number} {
 if(recipe.id==='execution')return {width:720,height:560}
 if(recipe.primitive==='CONVERSATION')return {width:720,height:560}
 if(recipe.primitive==='NOTE')return {width:400,height:300}
 return {width:420,height:340}
}

/** Directed layered layout: deterministic topological ranks and per-layer geometry. Cycles are refused. */
export function layoutBlueprint(blueprint: Blueprint, recipes: readonly Recipe[] = builtInRecipes): Map<string, { x: number; y: number }> {
  const value = blueprintSchema.parse(blueprint)
  const incoming = new Map(value.nodes.map(node => [node.key, 0]))
  const ranks = new Map(value.nodes.map(node => [node.key, 0]))
  for (const edge of value.connections) incoming.set(edge.target, incoming.get(edge.target)! + 1)
  const ready = value.nodes.filter(node => incoming.get(node.key) === 0).map(node => node.key).sort()
  let visited = 0
  while (ready.length) {
    const current = ready.shift()!; visited++
    for (const edge of value.connections.filter(edge => edge.source === current)) {
      ranks.set(edge.target, Math.max(ranks.get(edge.target)!, ranks.get(current)! + 1))
      incoming.set(edge.target, incoming.get(edge.target)! - 1)
      if (incoming.get(edge.target) === 0) { ready.push(edge.target); ready.sort() }
    }
  }
  if (visited !== value.nodes.length) throw new Error('Blueprint progression contains a cycle')
  const result = new Map<string, { x: number; y: number }>()
  if (value.layout === 'ROWS') {
    const ordered = [...value.nodes].sort((a, b) => ranks.get(a.key)! - ranks.get(b.key)! || value.nodes.indexOf(a) - value.nodes.indexOf(b))
    const sizes = ordered.map(node => {
      const recipe = recipes.find(recipe => recipe.id === node.recipeId && recipe.version === node.recipeVersion)
      if (!recipe) throw new Error(`Unknown Recipe ${node.recipeId}@${node.recipeVersion}`)
      return recipeNodeSize(recipe)
    })
    const columnWidth = Math.max(...sizes.map(size => size.width)) + 140
    const rowHeight = Math.max(...sizes.map(size => size.height)) + 180
    // Long flows have a spare cell for the existing Canvas HUD at overview fit.
    const leadingSpace = ordered.length > 8 ? 1 : 0
    ordered.forEach((node, index) => {
      const slot = index + leadingSpace
      result.set(node.key, { x: slot % 4 * columnWidth, y: Math.floor(slot / 4) * rowHeight })
    })
    return result
  }
  const layers = [...new Set(ranks.values())].sort((a, b) => a - b)
  let x = 0
  for (const layer of layers) {
    let y = 0; let width = 0
    for (const node of value.nodes.filter(node => ranks.get(node.key) === layer).sort((a, b) => a.key.localeCompare(b.key))) {
      const recipe = recipes.find(recipe => recipe.id === node.recipeId && recipe.version === node.recipeVersion)
      if (!recipe) throw new Error(`Unknown Recipe ${node.recipeId}@${node.recipeVersion}`)
      const size = recipeNodeSize(recipe)
      result.set(node.key, { x, y }); y += size.height + 80; width = Math.max(width, size.width)
    }
    x += width + 140
  }
  return result
}

/**
 * Short built-in flows replaced by a fuller flow for the same job. They leave the catalog and suggestions, but stay
 * resolvable by id so Paths and drafts created from them keep working.
 */
export const supersededBlueprints: Readonly<Record<string, string>> = {
  product_discovery: 'flow_product_discovery', web_app: 'flow_web_app', feature: 'flow_feature_delivery',
  bug: 'flow_bug_fix', research: 'flow_deep_research', competitors: 'flow_competitor_analysis',
  architecture: 'arch_layer_review',
}

// Regras diretas (alta precisão): palavras inequívocas. Ficam antes da pontuação do guia.
const hardRules: Array<[RegExp, string]> = [[/bug|erro|defeito|crash|n[aã]o funciona|doesn'?t work|not working|broken|quebrad/u, 'bug'], [/security|seguran/u, 'security'], [/refactor|refator/u, 'refactor'], [/campaign|campanha/u, 'media_campaign'], [/video|vídeo/u, 'media_create_video'], [/(edit|retoc|retouch|editar).*(photo|foto)|(photo|foto).*(edit|retoc|retouch)/u, 'media_edit_photo'], [/(edit|editar).*(image|imagem)|(image|imagem).*(edit|editar)/u, 'media_edit_image'], [/\b(image|imagem|foto|photo)\b/u, 'media_create_image'], [/competitor|concorr/u, 'competitors'], [/market|mercado/u, 'market'], [/release|lançamento/u, 'release'], [/\badr\b|decidir entre|escolher entre|choose between|\bvs\.?\s|versus|architecture decision|decis[aã]o de arquitetura|trade-?offs?/u, 'arch_decision'], [/migra|strangler|legacy|legado/u, 'arch_migration'], [/\bc4\b|from scratch|do zero|greenfield|novo sistema|nova arquitetura|new system|new architecture/u, 'arch_new_system'], [/(review|revis|audit|analis|analy).*(architecture|arquitet|layer|camada)|(layer|camada|dependenc|depend[eê]ncia|acoplamento|coupling)/u, 'arch_layer_review'], [/existing|existente|codebase|investig/u, 'existing_system'], [/\bapi\b/u, 'api'], [/usabilidade|usability|\bux\b|experi[eê]ncia do usu[aá]rio|user experience/u, 'ux'], [/polish|polimento|espa[cç]amento|alinhamento/u, 'flow_ui_polish'], [/feature|funcionalidade|adicionar|\badd\b|implementar|implement/u, 'feature']]
// Regras fracas: palavras genéricas demais; só valem se o guia não achou nada melhor.
const weakRules: Array<[RegExp, string]> = [[/architecture|arquitet/u, 'architecture'], [/research|pesquisa/u, 'research'], [/\b(app|site|website|store|loja|ecommerce|landing|saas)\b/u, 'web_app']]
const minimumGuideScore = 2

/**
 * Sugestão local (sem rede, sem chave): 1) regras diretas, 2) pontuação pelo guia de fluxos em linguagem de leigo,
 * 3) regras fracas, 4) levantamento do projeto. A IA do Builder (quando configurada) recebe o mesmo guia.
 */
export function suggestBlueprint(idea: string, blueprints: readonly Blueprint[] = builtInBlueprints): Blueprint {
  const text = idea.toLocaleLowerCase()
  const available = new Set(blueprints.map(blueprint => blueprint.id))
  const hard = hardRules.find(([pattern]) => pattern.test(text))?.[1]
  const guided = hard ? undefined : scoreFlows(idea, [...available]).find(item => item.score >= minimumGuideScore)?.id
  const weak = hard || guided ? undefined : weakRules.find(([pattern]) => pattern.test(text))?.[1]
  // With no recognizable intent, start from project intake rather than whichever flow happens to be listed first.
  const id = hard ?? guided ?? weak ?? (available.has('flow_project_intake') ? 'flow_project_intake' : blueprints[0]!.id)
  const preferred = supersededBlueprints[id] ?? id
  return blueprints.find(blueprint => blueprint.id === preferred) ?? blueprints.find(blueprint => blueprint.id === id) ?? blueprints[0]!
}

export function validateComposition(blueprint: Blueprint, recipes: readonly Recipe[], available: readonly IntegrationCapability[], acknowledged: readonly IntegrationCapability[]) {
  const value = blueprintSchema.parse(blueprint)
  const resolved = value.nodes.map(node => {
    const recipe = recipes.find(recipe => recipe.id === node.recipeId && recipe.version === node.recipeVersion)
    if (!recipe) throw new Error(`Unknown Recipe ${node.recipeId}@${node.recipeVersion}`)
    return recipeSchema.parse(recipe)
  })
  const missing = [...new Set([...value.requiredCapabilities, ...resolved.flatMap(recipe => recipe.requiredCapabilities)])].filter(capability => !available.includes(capability))
  if (missing.some(capability => !acknowledged.includes(capability))) throw new Error(`Missing capabilities: ${missing.join(', ')}. Connect or explicitly continue without them.`)
  for (const edge of value.connections) {
    const source = resolved[value.nodes.findIndex(node => node.key === edge.source)]!
    const target = resolved[value.nodes.findIndex(node => node.key === edge.target)]!
    if (!source.outputs.some(output => target.inputs.includes(output))) throw new Error(`Incompatible logical connection: ${edge.source} → ${edge.target}`)
  }
  return { blueprint: value, missing, layout: layoutBlueprint(value, recipes) }
}
