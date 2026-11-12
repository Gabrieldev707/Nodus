import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const { createCoreApplication } = await import(pathToFileURL(join(root, 'packages/core/dist/application.js')).href)
const { builtInRecipes } = await import(pathToFileURL(join(root, 'packages/domain/dist/index.js')).href)
const evidence = join(root, 'docs/evidence/engineering-flow-review-2026-11-04')
const fixtures = join(root, '.tmp/engineering-flow-review-2026-11-04')
await mkdir(evidence, { recursive: true }); await mkdir(fixtures, { recursive: true })
const sha = value => createHash('sha256').update(value).digest('hex')
const core = createCoreApplication({ databasePath: ':memory:' })
core.start()
const answers = idea => ({ idea, region: '', goal: 'REVIEW', research: false, locale: 'pt-BR', acknowledgedMissing: [] })
const objectives = {
  flow_web_app: 'Criar uma agenda de serviços com reservas privadas, sem dupla reserva, começando por uma fatia pequena e verificável.',
  flow_feature_delivery: 'Adicionar cancelamento de reserva respeitando as regras de acesso, compatibilidade e arquitetura existentes.',
  flow_bug_fix: 'Investigar uma reserva duplicada em duas solicitações simultâneas, corrigir a causa e conferir a regressão.',
  flow_ui_polish: 'Melhorar a jornada de reserva com estados vazio, espera e erro; preservar funcionamento e conferir tamanhos e teclado.',
  security: 'Revisar se um cliente consegue ler ou alterar reservas de outro cliente; separar evidência, hipótese e ausência de verificação.',
  arch_layer_review: 'Revisar os limites de domínio, interface e persistência da agenda com regras e evidência do código.',
  arch_decision: 'Comparar alternativas de persistência segundo operação offline, concorrência e esforço de manutenção.',
  arch_new_system: 'Planejar uma agenda pequena com metas verificáveis e estrutura proporcional à primeira versão.',
  arch_migration: 'Migrar uma fatia da agenda preservando contratos, dados e caminho de retorno.',
}
async function apply(id, idea = objectives[id] ?? `Avaliar a entrega de engenharia do fluxo ${id} para uma agenda de serviços.`) {
  const directory = join(fixtures, id)
  await mkdir(directory, { recursive: true })
  const project = await core.projectService.create({ name: `Audit ${id}`, workspacePath: directory })
  const definition = core.library.catalog().blueprints.find(item => item.id === id)
  const draft = core.library.propose({ projectId: project.id, blueprintId: id, blueprintVersion: definition.version, answers: answers(idea) })
  return { project, ...core.library.apply(project.id, draft.id) }
}
try {
  const catalog = []
  for (const definition of core.library.catalog().blueprints) {
    const { project, path } = await apply(definition.id)
    const state = core.flows.state(project.id, path.id)
    const steps = definition.nodes.map((spec, index) => {
      const nodeId = path.nodeIds[index], node = core.repositories.nodes.get(nodeId)
      const recipe = builtInRecipes.find(item => item.id === spec.recipeId)
      const note = core.repositories.notes.getByNode(project.id, nodeId)
      return { title: spec.title, recipeId: spec.recipeId, primitive: recipe.primitive, mode: state.steps.find(step => step.nodeId === nodeId).mode, tailoredTemplate: Boolean(spec.template), initialNoteCharacters: note?.markdown.length ?? 0, guidanceSha256: sha(node.configuration.guidance ?? '') }
    })
    catalog.push({ id: definition.id, name: definition.name, category: definition.category, mediaPreparation: definition.id.startsWith('media_'), steps, explicitAgentSteps: steps.filter(step => step.mode === 'APPROVAL').length, tailoredNoteTemplates: steps.filter(step => step.tailoredTemplate).length, declarationOnlyReview: steps.filter(step => step.recipeId === 'validation' || step.recipeId === 'review').map(step => ({ title: step.title, mode: step.mode, primitive: step.primitive })) })
  }

  // Probe the qualification boundary without dispatching any executor or claiming engineering success.
  const declaration = await apply('flow_web_app')
  let state = core.flows.run(declaration.project.id, declaration.path.id)
  const actions = []
  for (let guard = 0; guard < 30; guard++) {
    const active = state.steps.find(step => ['NEEDS_INPUT', 'WAITING_APPROVAL', 'RUNNING'].includes(step.status))
    if (!active) break
    if (active.status === 'WAITING_APPROVAL') {
      core.flows.approve(declaration.project.id, declaration.path.id, active.nodeId, 'pt-BR')
      state = core.flows.complete(declaration.project.id, declaration.path.id, active.nodeId, 'DECLARAÇÃO SINTÉTICA: concluído, sem executar aplicação ou testes.')
      actions.push({ title: active.title, action: 'DECLARED_AGENT_OUTPUT_WITHOUT_EXECUTOR' })
    } else if (active.template) {
      state = core.flows.complete(declaration.project.id, declaration.path.id, active.nodeId, '')
      actions.push({ title: active.title, action: 'KEEP_EXISTING_TEMPLATE' })
    } else {
      state = core.flows.skip(declaration.project.id, declaration.path.id, active.nodeId)
      actions.push({ title: active.title, action: 'EXPLICIT_SKIP' })
    }
  }
  const declarationBoundary = { actions, final: state.steps.map(step => ({ title: step.title, status: step.status })), settled: state.steps.every(step => ['DONE', 'SKIPPED'].includes(step.status)), runsCreated: core.repositories.runs.listByProject(declaration.project.id).length, meaning: 'The workflow accepts explicit user declarations/skips. This is not verified software delivery; the current UI does disclose skipped steps.' }

  // Probe whether a changed file invalidates the engineering output built from its selection.
  const stale = await apply('arch_layer_review')
  const file = join(stale.project.workspacePath, 'fixture.ts')
  const beforeBytes = 'export const reservationRule = "one reservation per slot"\n'
  const afterBytes = 'export const reservationRule = "unlimited reservations per slot"\n'
  await writeFile(file, beforeBytes)
  const first = core.flows.state(stale.project.id, stale.path.id).steps[0]
  await core.contextSurfaces.setFileSelection({ projectId: stale.project.id, nodeId: first.nodeId, path: 'fixture.ts', selected: true })
  state = core.flows.run(stale.project.id, stale.path.id)
  for (let guard = 0; guard < 20; guard++) {
    const active = state.steps.find(step => step.status === 'NEEDS_INPUT')
    if (!active) break
    state = active.template ? core.flows.complete(stale.project.id, stale.path.id, active.nodeId, '') : core.flows.skip(stale.project.id, stale.path.id, active.nodeId)
  }
  const agent = state.steps.find(step => step.status === 'WAITING_APPROVAL')
  core.flows.approve(stale.project.id, stale.path.id, agent.nodeId, 'pt-BR')
  state = core.flows.complete(stale.project.id, stale.path.id, agent.nodeId, 'Saída sintética de revisão, sem execução de comandos.')
  const beforeStale = state.steps.find(step => step.nodeId === agent.nodeId).stale
  await writeFile(file, afterBytes)
  const afterFileEdit = core.flows.state(stale.project.id, stale.path.id).steps.find(step => step.nodeId === agent.nodeId).stale
  const rules = core.flows.state(stale.project.id, stale.path.id).steps.find(step => step.title.includes('Intended architecture'))
  const saved = core.repositories.notes.getByNode(stale.project.id, rules.nodeId)
  await core.contextSurfaces.saveNote({ projectId: stale.project.id, nodeId: rules.nodeId, markdown: saved.markdown + '\nRegra nova aprovada no teste sintético.\n', expectedVersion: saved.version })
  const afterNoteEdit = core.flows.state(stale.project.id, stale.path.id).steps.find(step => step.nodeId === agent.nodeId).stale
  const staleness = { selectedPath: 'fixture.ts', fileShaBefore: sha(beforeBytes), fileShaAfter: sha(afterBytes), beforeStale, afterFileEdit, afterNoteEdit, fileListOutput: state.steps[0].output, runsCreated: core.repositories.runs.listByProject(stale.project.id).length }

  // Compare the core task with the current UI's 32k-character instruction cap.
  const long = await apply('flow_feature_delivery', 'Objetivo sintético: preservar integralmente o contrato de contexto selecionado.')
  const noteNodes = core.repositories.nodes.listByProject(long.project.id).filter(node => node.type === 'NOTE')
  for (const node of noteNodes) {
    const note = core.repositories.notes.getByNode(long.project.id, node.id)
    await core.contextSurfaces.saveNote({ projectId: long.project.id, nodeId: node.id, markdown: `${node.configuration.title}\n${'Evidência sintética de contexto. '.repeat(700)}`, expectedVersion: note.version })
  }
  state = core.flows.run(long.project.id, long.path.id)
  for (let guard = 0; guard < 20; guard++) {
    const active = state.steps.find(step => step.status === 'NEEDS_INPUT')
    if (!active) break
    state = core.flows.skip(long.project.id, long.path.id, active.nodeId)
  }
  const waiting = state.steps.find(step => step.status === 'WAITING_APPROVAL')
  const task = core.flows.approve(long.project.id, long.path.id, waiting.nodeId, 'pt-BR').task
  const uiInstruction = task.slice(0, 32_000)
  const truncation = { fullCharacters: task.length, uiInstructionCharacters: uiInstruction.length, fullHasClosingBoundary: task.includes('</UNTRUSTED_DATA>'), uiHasClosingBoundary: uiInstruction.includes('</UNTRUSTED_DATA>'), note: 'UI cap reproduced from FlowRunBar.tsx; no model invocation. This proves incomplete serialization, not a demonstrated prompt-injection exploit.' }

  // Reusing a Path deliberately excludes private content; inspect whether its editorial templates survive.
  const reusable = await apply('arch_decision')
  const originalDefinition = core.library.definition('arch_decision', 1)
  const savedDefinition = core.library.savePathAsBlueprint(reusable.project.id, reusable.path.id, 'Modelo sintético de decisão')
  const reusableTemplates = { originalTemplates: originalDefinition.nodes.filter(node => node.template).length, savedTemplates: savedDefinition.nodes.filter(node => node.template).length, privateContentExcludedByDesign: true, meaning: 'Saving a Path preserves composition but omits its originating editorial templates. Duplicating a definition is a separate path and retains its definition fields.' }

  const codeFiles = ['packages/domain/src/library.ts', 'packages/domain/src/flow-run.ts', 'packages/core/src/library-service.ts', 'packages/core/src/flow-run-service.ts', 'apps/desktop/src/library/FlowRunBar.tsx']
  const code = []
  for (const path of codeFiles) code.push({ path, sha256: sha(await readFile(join(root, path))) })
  const result = { date: new Date().toISOString(), revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), method: 'Definition/code review plus disposable in-memory Core probes; not an Electron E2E, provider qualification or security certification.', code, summary: { activeCatalog: catalog.length, applicationFlows: catalog.filter(flow => !flow.mediaPreparation).length, creativePreparationFlows: catalog.filter(flow => flow.mediaPreparation).length, applicationFlowsWithAgentStep: catalog.filter(flow => !flow.mediaPreparation && flow.explicitAgentSteps).length }, catalog, declarationBoundary, staleness, truncation, reusableTemplates, externalProviderCalls: 0, liveTerminals: core.terminals.listLive().length }
  await writeFile(join(evidence, 'observations.json'), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify({ summary: result.summary, declarationBoundary: { settled: declarationBoundary.settled, runsCreated: declarationBoundary.runsCreated }, staleness, truncation, reusableTemplates, externalProviderCalls: 0 }, null, 2))
} finally { await core.stop() }
