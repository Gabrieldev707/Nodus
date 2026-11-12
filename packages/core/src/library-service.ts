import { randomUUID } from 'node:crypto'
import { assessBlueprint, legacyBuiltInBlueprints, blueprintSchema, supersededBlueprints, builderAnswersSchema, builtInBlueprints, builtInRecipes, recipeNodeSize, canvasDocumentSchema, entityIdSchema, pathSchema, validateComposition, type Blueprint, type BuilderAnswers, type BuilderDraft, type CanvasDocument, type LibraryPath } from '@nodus/domain'
import type { CanvasStructureService } from '@nodus/orchestration'
import type { CanvasStructureRepository, ConnectionRepository, LibraryRepository, NodeRepository, NoteRepository, ProjectRepository } from '@nodus/persistence'
import { libraryText, resolveBuilderProposal, validateResearchReferences, type BuilderProposal, type Note, type Source } from '@nodus/domain'

export class LibraryService {
  constructor(private readonly d: { store: LibraryRepository; documents: CanvasStructureRepository; canvas: CanvasStructureService; nodes: NodeRepository; notes: NoteRepository; connections: ConnectionRepository; projects: ProjectRepository; clock: () => string; listSources: (projectId: string) => Source[]; saveNote: (input: { projectId: string; nodeId: string; markdown: string; expectedVersion: number | null }) => Promise<Note> }) {}
  private project(id: string) { const project = this.d.projects.get(entityIdSchema.parse(id)); if (!project) throw new Error('Library project not found'); return project }
  catalog() {
    const latest = new Map<string, Blueprint>()
    for (const blueprint of [...builtInBlueprints.filter(item => !supersededBlueprints[item.id]), ...this.d.store.definitions()]) if ((latest.get(blueprint.id)?.version ?? 0) < blueprint.version) latest.set(blueprint.id, blueprint)
    return { blueprints: [...latest.values()], recipes: builtInRecipes, favorites: this.d.store.favorites(), capabilities: ['MANUAL_SOURCES'] as const }
  }
  definition(id: string, version: number): Blueprint {
    const blueprint = builtInBlueprints.find(item => item.id === id && item.version === version) ?? legacyBuiltInBlueprints.find(item => item.id === id && item.version === version) ?? this.d.store.definition(id, version)
    if (!blueprint) throw new Error('Blueprint version not found')
    return blueprint
  }
  favorite(id: string, enabled: boolean) {
    if (!this.catalog().blueprints.some(item => item.id === id)) throw new Error('Blueprint not found')
    this.d.store.favorite(id, enabled); return this.catalog()
  }
  saveDefinition(input: Blueprint): Blueprint {
    const value = blueprintSchema.parse(input)
    if (value.builtIn || builtInBlueprints.some(item => item.id === value.id)) throw new Error('Built-in Blueprint is protected; duplicate it first')
    const latestVersion = this.d.store.latestVersion(value.id)
    if (value.version !== latestVersion + 1) throw new Error('Blueprint version must follow the retained latest version')
    validateComposition(value, builtInRecipes, ['MANUAL_SOURCES'], value.requiredCapabilities)
    this.d.store.saveDefinition(value); return value
  }
  duplicateDefinition(id: string, version: number): Blueprint {
    return this.saveDefinition({ ...this.definition(id, version), id: `user_${randomUUID().replaceAll('-', '')}`, version: 1, name: `${this.definition(id, version).name} copy`.slice(0, 200), builtIn: false })
  }
  deleteDefinition(id: string): void { if (builtInBlueprints.some(item => item.id === id)) throw new Error('Built-in Blueprint is protected'); this.d.store.deleteDefinition(id); this.d.store.favorite(id, false) }
  paths(projectId: string) {
    this.project(projectId)
    const visible = new Set(this.d.canvas.snapshot(projectId).structure.nodes.map(node => node.id))
    const edges = this.d.connections.listByProject(projectId)
    return this.d.store.paths(projectId).flatMap(path => {
      const nodeIds = path.nodeIds.filter(id => visible.has(id))
      if (!nodeIds.length) return []
      const members = new Set(nodeIds)
      return [{ ...path, nodeIds, connectionIds: path.connectionIds.filter(id => edges.some(edge => edge.id === id && members.has(edge.sourceNodeId) && members.has(edge.targetNodeId))), sections: path.sections.map(section => ({ ...section, nodeIds: section.nodeIds.filter(id => members.has(id)) })).filter(section => section.nodeIds.length) }]
    })
  }
  drafts(projectId: string) { this.project(projectId); return this.d.store.drafts(projectId).filter(item => item.status === 'DRAFT') }
  discardDraft(projectId: string, draftId: string): void { this.project(projectId); const draft = this.d.store.draft(entityIdSchema.parse(draftId)); if (!draft || draft.projectId !== projectId || draft.status !== 'DRAFT') throw new Error('Editable draft not found in project'); this.d.store.discardDraft(draft.id) }
  recordResearch(projectId: string, nodeId: string, input: unknown, expectedVersion: number | null): Promise<Note> {
    this.project(projectId); const node = this.d.nodes.get(entityIdSchema.parse(nodeId))
    if (!node || node.projectId !== projectId || node.type !== 'NOTE') throw new Error('Research findings require a Note in this project')
    const sources = this.d.listSources(projectId), report = validateResearchReferences(input, sources.map(source => source.id))
    const referenced = sources.filter(source => report.findings.some(finding => finding.sourceIds.includes(source.id))).map(source => ({ id: source.id, type: source.type, url: source.locator.url ?? null, capturedAt: source.createdAt, payloadSha256: source.payloadSha256, trust: source.trust }))
    const markdown = `# ${report.title}\n\nExplicit research findings. OBSERVED, INFERRED and OPEN_QUESTION remain distinct. No fresh search or account read is inferred.\n\n\`\`\`json\n${JSON.stringify({ version: 1, report, sources: referenced }, null, 2)}\n\`\`\`\n`
    const prior = this.d.notes.getByNode(projectId, nodeId)
    return this.d.saveNote({ projectId, nodeId, markdown: `${prior?.markdown ? `${prior.markdown}\n\n` : ''}${markdown}`, expectedVersion })
  }
  propose(input: { projectId: string; blueprintId: string; blueprintVersion: number; answers: BuilderAnswers; draftId?: string; proposal?: BuilderProposal }): BuilderDraft {
    this.project(input.projectId)
    const answers = builderAnswersSchema.parse(input.answers)
    let blueprint = this.definition(input.blueprintId, input.blueprintVersion)
    if (input.proposal) {
      if (input.proposal.blueprintId !== blueprint.id || input.proposal.blueprintVersion !== blueprint.version) throw new Error('Model proposal does not match the selected Blueprint version')
      blueprint = resolveBuilderProposal(input.proposal, [blueprint], ['MANUAL_SOURCES'], answers.acknowledgedMissing)
    }
    if (answers.research && !blueprint.nodes.some(node => node.recipeId === 'research')) {
      const target = blueprint.nodes.find(node => builtInRecipes.find(recipe => recipe.id === node.recipeId)?.inputs.includes('EVIDENCE'))
      if (!target) throw new Error('This composition has no compatible manual research destination')
      blueprint = blueprintSchema.parse({ ...blueprint, nodes: [{ key: 'manual_research', recipeId: 'research', recipeVersion: 1, title: 'Gather references', section: 'Research' }, ...blueprint.nodes], connections: [{ source: 'manual_research', target: target.key, semantic: 'EVIDENCE' }, ...blueprint.connections] })
    }
    validateComposition(blueprint, builtInRecipes, ['MANUAL_SOURCES'], answers.acknowledgedMissing)
    const prior = input.draftId ? this.d.store.draft(entityIdSchema.parse(input.draftId)) : null
    if (input.draftId && (!prior || prior.projectId !== input.projectId || prior.status !== 'DRAFT')) throw new Error('Editable draft not found in project')
    const now = this.d.clock()
    const draft: BuilderDraft = { id: prior?.id ?? randomUUID(), projectId: input.projectId, blueprint, answers, status: 'DRAFT', pathId: null, canvasVersion: this.d.canvas.snapshot(input.projectId).version, createdAt: prior?.createdAt ?? now, updatedAt: now }
    this.d.store.saveDraft(draft); return draft
  }
  apply(projectId: string, draftId: string): { path: LibraryPath; document: CanvasDocument } {
    this.project(projectId)
    return this.d.documents.transaction(() => {
      const draft = this.d.store.draft(entityIdSchema.parse(draftId))
      if (!draft || draft.projectId !== projectId) throw new Error('Draft not found in project')
      if (draft.status === 'APPLIED') {
        const path = draft.pathId ? this.d.store.path(draft.pathId) : null
        if (!path) throw new Error('Applied Path is missing')
        return { path, document: this.d.canvas.snapshot(projectId) }
      }
      const current = this.d.canvas.snapshot(projectId)
      if (current.version !== draft.canvasVersion) throw new Error('Canvas changed; preview this draft again before Apply')
      const { layout } = validateComposition(draft.blueprint, builtInRecipes, ['MANUAL_SOURCES'], draft.answers.acknowledgedMissing)
      const now = this.d.clock(), pathId = randomUUID()
      const ids = new Map(draft.blueprint.nodes.map(node => [node.key, randomUUID()]))
      // Each new Path starts below what is already on the Canvas, aligned left: flows read left to right and stack
      // downwards instead of growing one endless row.
      const existing = current.structure.nodes
      const baseX = existing.length ? Math.min(...existing.map(node => node.position.x)) : 80
      const baseY = existing.length ? Math.max(...existing.map(node => node.position.y + node.size.height)) + 180 : 80
      const placed = draft.blueprint.nodes.map(node => {
        const recipe = builtInRecipes.find(recipe => recipe.id === node.recipeId && recipe.version === node.recipeVersion)!
        const position = layout.get(node.key)!, id = ids.get(node.key)!
        const size = recipeNodeSize(recipe)
        this.d.nodes.insert({ id, projectId, type: recipe.primitive, position: { x: position.x + baseX, y: position.y + baseY }, size, configuration: { title: node.title, pathId, pathColor: draft.blueprint.color, recipeId: recipe.id, recipeVersion: recipe.version, originBlueprintId: draft.blueprint.id, originBlueprintVersion: draft.blueprint.version, blueprintNodeKey: node.key, guidance: recipe.guidance, ...(node.method ? { engineeringMethod: node.method } : {}), ...(assessBlueprint(draft.blueprint).missingMedia.length ? { mediaPreparationOnly: true } : {}), ...(recipe.id==='execution'?{canvasAgentSetup:true}:{}) }, visualState: { status: 'IDLE' }, createdAt: now, updatedAt: now })
        if (recipe.primitive === 'NOTE') this.d.notes.insert({ id: randomUUID(), projectId, nodeId: id, markdown: noteMarkdown(node, recipe.guidance, draft.answers), version: 1, createdAt: now, updatedAt: now })
        return { id, type: recipe.primitive, position: { x: position.x + baseX, y: position.y + baseY }, size, frameId: null }
      })
      const connectionIds = draft.blueprint.connections.map(edge => {
        const id = randomUUID()
        this.d.connections.insert({ id, projectId, sourceNodeId: ids.get(edge.source)!, targetNodeId: ids.get(edge.target)!, direction: 'FORWARD', contextPolicy: { explicit: true, semantic: edge.semantic, pathId, pathColor: draft.blueprint.color }, capabilities: ['HANDOFF'], state: 'IDLE', lastHandoffId: null, createdAt: now, updatedAt: now }); return id
      })
      const sections = [...new Set(draft.blueprint.nodes.map(node => node.section))].map(name => ({ name, nodeIds: draft.blueprint.nodes.filter(node => node.section === name).map(node => ids.get(node.key)!) }))
      const path = pathSchema.parse({ id: pathId, projectId, originBlueprintId: draft.blueprint.id, originBlueprintVersion: draft.blueprint.version, name: draft.blueprint.name, color: draft.blueprint.color, nodeIds: [...ids.values()], connectionIds, sections, status: 'ACTIVE', createdAt: now, updatedAt: now, ...(draft.answers.idea.trim() ? { objective: draft.answers.idea.trim().slice(0, 8000) } : {}) })
      const document = canvasDocumentSchema.parse({ ...current, version: current.version + 1, updatedAt: now, structure: { ...current.structure, nodes: [...current.structure.nodes, ...placed] } })
      this.d.documents.save(document); this.d.store.savePath(path); this.d.store.saveDraft({ ...draft, status: 'APPLIED', pathId, updatedAt: now })
      return { path, document }
    })
  }
  editPath(projectId: string, pathId: string, patch: Pick<LibraryPath, 'name' | 'color' | 'status'>): LibraryPath {
    this.project(projectId); const path = this.d.store.path(entityIdSchema.parse(pathId))
    if (!path || path.projectId !== projectId) throw new Error('Path not found in project')
    const next = pathSchema.parse({ ...path, ...patch, updatedAt: this.d.clock() })
    return this.d.documents.transaction(() => {
      for (const id of path.nodeIds) { const node = this.d.nodes.get(id); if (node?.projectId === projectId) this.d.nodes.updateConfiguration(id, projectId, { ...node.configuration, pathColor: next.color }, next.updatedAt) }
      for (const id of path.connectionIds) { const edge = this.d.connections.get(id); if (edge?.projectId === projectId) this.d.connections.updateSettings(id, projectId, { ...edge.contextPolicy, pathColor: next.color }, next.updatedAt) }
      this.d.store.savePath(next); return next
    })
  }
  savePathAsBlueprint(projectId: string, pathId: string, name: string): Blueprint {
    this.project(projectId); const path = this.d.store.path(entityIdSchema.parse(pathId))
    if (!path || path.projectId !== projectId) throw new Error('Path not found in project')
    const document = this.d.canvas.snapshot(projectId)
    const visible = document.structure.nodes.filter(node => path.nodeIds.includes(node.id))
    let origin: Blueprint | null = null
    try { origin = this.definition(path.originBlueprintId, path.originBlueprintVersion) } catch { /* A deleted definition cannot supply editorial instructions. */ }
    const keys = new Map(visible.map((node, index) => [node.id, `step_${index}`]))
    const nodes = visible.map(node => {
      const metadata = this.d.nodes.get(node.id)!
      const recipe = builtInRecipes.find(recipe => recipe.id === (metadata.configuration['canvasAgentKind']==='CLI'||metadata.configuration['canvasAgentSetup']===true?'execution':metadata.configuration['recipeId'])) ?? builtInRecipes.find(recipe => recipe.primitive === node.type)!
      const source = metadata.configuration['originBlueprintId'] === path.originBlueprintId && metadata.configuration['originBlueprintVersion'] === path.originBlueprintVersion ? origin?.nodes.find(item => item.key === metadata.configuration['blueprintNodeKey'] && item.recipeId === recipe.id && item.recipeVersion === recipe.version) : null
      return { key: keys.get(node.id)!, recipeId: recipe.id, recipeVersion: recipe.version, title: String(metadata.configuration['title'] ?? recipe.name).slice(0, 200), section: path.sections.find(section => section.nodeIds.includes(node.id))?.name ?? 'Work', ...(source?.template ? { template: structuredClone(source.template) } : {}), ...(source?.method ? { method: structuredClone(source.method) } : {}) }
    })
    const connections = this.d.connections.listByProject(projectId).filter(edge => keys.has(edge.sourceNodeId) && keys.has(edge.targetNodeId)).map(edge => ({ source: keys.get(edge.sourceNodeId)!, target: keys.get(edge.targetNodeId)!, semantic: edge.contextPolicy['semantic'] ?? 'CONTEXT' }))
    return this.saveDefinition(blueprintSchema.parse({ id: `user_${randomUUID().replaceAll('-', '')}`, version: 1, name, description: `Saved composition from ${path.name}; private content and execution state are excluded.`, category: 'My Library', tags: [], builtIn: false, color: path.color, nodes, connections, requiredCapabilities: [], optionalCapabilities: [] }))
  }
}

/** Seeds a Note from the localized step template, or the generic guidance; never invents facts. */
function noteMarkdown(node: { readonly title: string; readonly template?: Record<'en' | 'pt-BR', string> | undefined }, guidance: string, answers: { readonly idea: string; readonly region: string; readonly locale?: 'en' | 'pt-BR' | undefined }): string {
  const pt = answers.locale === 'pt-BR'
  const idea = answers.idea.trim() || (pt ? '_(descreva o contexto aqui)_' : '_(describe the context here)_')
  if (node.template) return (pt ? node.template['pt-BR'] : node.template.en).replaceAll('{{idea}}', idea)
  const region = answers.region.trim() ? `${pt ? 'Região' : 'Region'}: ${answers.region.trim()}\n` : ''
  return `# ${libraryText(node.title, answers.locale)}\n\n${libraryText(guidance, answers.locale)}\n\n${pt ? 'Objetivo' : 'Goal'}: ${answers.idea}\n${region}`
}
