/* global Buffer, URL */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const AT = '2026-09-14T12:00:00.000Z'

export const EV12_FIXTURE_VERSION = 'EV12-PERFORMANCE-FIXTURE-V1'
export const EV12_FIXTURE_SEED = 'NODUS-EV12-CANONICAL-2026-09-14'
export const EV12_FIXTURE_COUNTS = Object.freeze({
  projects: 3,
  nodes: 120,
  connections: 180,
  notes: 80,
  diagrams: 30,
  workSessions: 24,
  layouts: 30,
  favorites: 50,
  activity: 1000,
  permissionRules: 100,
  permissionRequests: 40,
})

const capabilities = [
  'FILESYSTEM_READ', 'FILESYSTEM_WRITE', 'PROCESS_START', 'PROCESS_INTERRUPT', 'PROCESS_TERMINATE',
  'NETWORK_ACCESS', 'BROWSER_NAVIGATE', 'BROWSER_INTERACT', 'BROWSER_DOWNLOAD', 'BROWSER_UPLOAD',
  'GIT_WRITE', 'GIT_PUSH', 'GIT_DESTRUCTIVE', 'OUTSIDE_WORKSPACE_ACCESS', 'EXTERNAL_INTEGRATION_ACTION',
]

function id(group, index) {
  return `${group.toString(16).padStart(8, '0')}-0000-4000-8000-${index.toString(16).padStart(12, '0')}`
}

function emptyVisual(selectedNodeId = null) {
  return { viewport: null, selectedNodeId, noteDrafts: {}, diagramDrafts: {}, conversationDrafts: {} }
}

function emptyPresentation(nodes, selectedNodeId = null) {
  return {
    nodes: nodes.map(node => ({ id: node.id, position: node.position, size: node.size, frameId: null })),
    frames: [],
    preferences: { background: 'DOTS', intensity: 0.35, minimap: true, snap: true },
    viewport: { x: 0, y: 0, zoom: 1 },
    selectedNodeIds: selectedNodeId ? [selectedNodeId] : [],
    selectedFrameIds: [], inspectorId: selectedNodeId, inspectorPinned: false, sidebarCollapsed: false,
  }
}

export function createCanonicalFixture() {
  const projects = Array.from({ length: 3 }, (_, index) => ({
    id: id(1, index + 1), name: `EV12 Canonical Project ${index + 1}`,
    workspacePath: `C:/Nodus-EV12-Canonical/project-${index + 1}`, repository: null, createdAt: AT, updatedAt: AT,
  }))
  const nodes = []
  const notes = []
  const diagrams = []
  let nodeOrdinal = 0
  let noteOrdinal = 0
  let diagramOrdinal = 0
  for (let projectIndex = 0; projectIndex < projects.length; projectIndex += 1) {
    const project = projects[projectIndex]
    const noteCount = [27, 27, 26][projectIndex]
    for (let local = 0; local < 40; local += 1) {
      nodeOrdinal += 1
      const type = local < noteCount ? 'NOTE' : local < noteCount + 10 ? 'DIAGRAM' : 'TERMINAL'
      const node = {
        id: id(2, nodeOrdinal), projectId: project.id, type,
        position: { x: (local % 8) * 420, y: Math.floor(local / 8) * 320 }, size: { width: 360, height: 260 },
        configuration: { title: `Canonical ${type} ${nodeOrdinal}` }, visualState: {}, createdAt: AT, updatedAt: AT,
      }
      nodes.push(node)
      if (type === 'NOTE') {
        noteOrdinal += 1
        notes.push({ id: id(4, noteOrdinal), projectId: project.id, nodeId: node.id, markdown: `# Canonical note ${noteOrdinal}\n\nDeterministic EV12 content.`, version: 1, createdAt: AT, updatedAt: AT })
      }
      if (type === 'DIAGRAM') {
        diagramOrdinal += 1
        diagrams.push({ id: id(5, diagramOrdinal), projectId: project.id, nodeId: node.id, title: `Canonical diagram ${diagramOrdinal}`, elements: [{ id: `concept-${diagramOrdinal}`, kind: 'CONCEPT', label: `Concept ${diagramOrdinal}` }], edges: [], formatVersion: 1, version: 1, createdAt: AT, updatedAt: AT })
      }
    }
  }

  const connections = []
  for (let projectIndex = 0; projectIndex < projects.length; projectIndex += 1) {
    const projectNodes = nodes.filter(node => node.projectId === projects[projectIndex].id)
    for (let local = 0; local < 60; local += 1) {
      const source = projectNodes[local % 40]
      const target = projectNodes[(local + (local < 40 ? 1 : 7)) % 40]
      connections.push({
        id: id(3, connections.length + 1), projectId: projects[projectIndex].id,
        sourceNodeId: source.id, targetNodeId: target.id, direction: 'FORWARD', contextPolicy: { routing: 'SMOOTH' },
        capabilities: ['HANDOFF'], lastHandoffId: null, state: 'IDLE', createdAt: AT, updatedAt: AT,
      })
    }
  }

  const workSessions = Array.from({ length: 24 }, (_, index) => {
    const project = projects[index % 3]
    const firstNode = nodes.find(node => node.projectId === project.id)
    return { id: id(6, index + 1), projectId: project.id, title: `Canonical session ${index + 1}`, pinned: index < 3, version: 0, visual: emptyVisual(firstNode.id), runIds: [], handoffIds: [], createdAt: AT, updatedAt: AT, lastOpenedAt: AT }
  })

  const layouts = Array.from({ length: 30 }, (_, index) => {
    const project = projects[index % 3]
    const projectNodes = nodes.filter(node => node.projectId === project.id)
    return { id: `layout-${String(index + 1).padStart(3, '0')}`, projectId: project.id, name: `Canonical layout ${index + 1}`, version: 0, presentation: emptyPresentation(projectNodes, projectNodes[0].id), createdAt: AT, updatedAt: AT }
  })
  const favorites = Array.from({ length: 50 }, (_, index) => {
    const node = nodes[index]
    return { id: `favorite-${String(index + 1).padStart(3, '0')}`, target: { kind: 'NODE', projectId: node.projectId, entityId: node.id }, label: `Canonical favorite ${index + 1}`, createdAt: AT }
  })

  const activity = Array.from({ length: 1000 }, (_, index) => {
    const project = projects[index % 3]
    const projectNodes = nodes.filter(value => value.projectId === project.id)
    const node = projectNodes[index % projectNodes.length]
    return { id: id(7, index + 1), projectId: project.id, type: 'CANONICAL_ACTIVITY', summary: `Canonical activity ${index + 1}`, entityType: 'NODE', entityId: node.id, metadata: { ordinal: index + 1 }, occurredAt: new Date(Date.parse(AT) + index).toISOString() }
  })

  const permissionRules = []
  for (let index = 0; index < capabilities.length; index += 1) permissionRules.push({ id: id(8, permissionRules.length + 1), capability: capabilities[index], decision: ['ALLOW', 'ASK', 'DENY'][index % 3], scope: 'GLOBAL', scopeId: null, createdAt: AT, updatedAt: AT })
  for (const project of projects) for (let index = 0; index < capabilities.length; index += 1) permissionRules.push({ id: id(8, permissionRules.length + 1), capability: capabilities[index], decision: capabilities[index] === 'OUTSIDE_WORKSPACE_ACCESS' ? 'ASK' : ['ASK', 'DENY', 'ALLOW'][index % 3], scope: 'PROJECT', scopeId: project.id, createdAt: AT, updatedAt: AT })
  for (let index = 0; index < 40; index += 1) permissionRules.push({ id: id(8, permissionRules.length + 1), capability: capabilities[index % capabilities.length], decision: ['DENY', 'ALLOW', 'ASK'][index % 3], scope: 'NODE', scopeId: nodes[index].id, createdAt: AT, updatedAt: AT })

  const permissionRequests = Array.from({ length: 40 }, (_, index) => {
    const node = nodes[index]
    const project = projects.find(value => value.id === node.projectId)
    const session = workSessions.find(value => value.projectId === project.id)
    return {
      id: id(9, index + 1), projectId: project.id, runId: null, sessionId: null, workSessionId: session.id,
      nodeId: node.id, capability: capabilities[index % capabilities.length], resource: `canonical://resource/${index + 1}`,
      action: `Canonical permission action ${index + 1}`, reason: 'EV12 deterministic permission request',
      intentKey: `ev12-canonical-intent-${String(index + 1).padStart(3, '0')}`, status: 'PENDING', decisionScope: null,
      resolvedByRuleId: null, createdAt: AT, resolvedAt: null,
    }
  })

  return {
    version: EV12_FIXTURE_VERSION, seed: EV12_FIXTURE_SEED, createdAt: AT,
    scenarios: [
      { id: 'permission-center', variant: 'clean' }, { id: 'recovery', variant: 'recovery' },
      { id: 'export-import', variant: 'clean' }, { id: 'native-ui', variant: 'clean' },
    ],
    variants: { clean: { recoveryState: 'CLEAN' }, recovery: { recoveryState: 'RUNNING' } },
    projects, nodes, connections, notes, diagrams, workSessions, layouts, favorites, activity, permissionRules, permissionRequests,
  }
}

export function validateCanonicalFixture(fixture) {
  const errors = []
  if (fixture?.version !== EV12_FIXTURE_VERSION) errors.push(`version: expected ${EV12_FIXTURE_VERSION}`)
  if (fixture?.seed !== EV12_FIXTURE_SEED) errors.push(`seed: expected ${EV12_FIXTURE_SEED}`)
  for (const [key, expected] of Object.entries(EV12_FIXTURE_COUNTS)) if (!Array.isArray(fixture?.[key]) || fixture[key].length !== expected) errors.push(`${key}: expected ${expected}, observed ${fixture?.[key]?.length ?? 'missing'}`)
  const projectIds = new Set(fixture?.projects?.map(value => value.id) ?? [])
  const nodeIds = new Set(fixture?.nodes?.map(value => value.id) ?? [])
  const sessionIds = new Set(fixture?.workSessions?.map(value => value.id) ?? [])
  for (const node of fixture?.nodes ?? []) if (!projectIds.has(node.projectId)) errors.push(`node ${node.id}: dangling projectId`)
  for (const connection of fixture?.connections ?? []) {
    if (!projectIds.has(connection.projectId)) errors.push(`connection ${connection.id}: dangling projectId`)
    if (!nodeIds.has(connection.sourceNodeId)) errors.push(`connection ${connection.id}: dangling sourceNodeId`)
    if (!nodeIds.has(connection.targetNodeId)) errors.push(`connection ${connection.id}: dangling targetNodeId`)
  }
  for (const value of [...(fixture?.notes ?? []), ...(fixture?.diagrams ?? [])]) if (!projectIds.has(value.projectId) || !nodeIds.has(value.nodeId)) errors.push(`${value.id}: dangling content relationship`)
  for (const session of fixture?.workSessions ?? []) if (!projectIds.has(session.projectId)) errors.push(`session ${session.id}: dangling projectId`)
  for (const layout of fixture?.layouts ?? []) if (!projectIds.has(layout.projectId)) errors.push(`layout ${layout.id}: dangling projectId`)
  for (const favorite of fixture?.favorites ?? []) if (!projectIds.has(favorite.target.projectId) || !nodeIds.has(favorite.target.entityId)) errors.push(`favorite ${favorite.id}: dangling target`)
  for (const request of fixture?.permissionRequests ?? []) if (!projectIds.has(request.projectId) || !nodeIds.has(request.nodeId) || !sessionIds.has(request.workSessionId)) errors.push(`permission request ${request.id}: dangling requester`)
  const nodeProjects = new Map((fixture?.nodes ?? []).map(value => [value.id, value.projectId]))
  for (const event of fixture?.activity ?? []) if (!projectIds.has(event.projectId) || event.entityId && nodeProjects.get(event.entityId) !== event.projectId) errors.push(`activity ${event.id}: dangling entity ownership`)
  const ruleKeys = new Set()
  for (const rule of fixture?.permissionRules ?? []) {
    const key = `${rule.capability}:${rule.scope}:${rule.scopeId ?? '-'}`
    if (ruleKeys.has(key)) errors.push(`permission rule ${rule.id}: duplicate scope key`)
    ruleKeys.add(key)
  }
  return { valid: errors.length === 0, errors }
}

export function canonicalFixtureBytes(fixture = createCanonicalFixture()) {
  const validation = validateCanonicalFixture(fixture)
  if (!validation.valid) throw new Error(`Invalid EV12 canonical fixture: ${validation.errors.join('; ')}`)
  return Buffer.from(`${JSON.stringify(fixture, null, 2)}\n`, 'utf8')
}

export function canonicalFixtureSha256(fixture = createCanonicalFixture()) {
  return createHash('sha256').update(canonicalFixtureBytes(fixture)).digest('hex')
}

export function canonicalMaterializationSha256(fixtureSha256, variant) {
  if (!['clean', 'recovery'].includes(variant)) throw new Error(`Unknown fixture variant: ${variant}`)
  const recoveryState = variant === 'clean' ? 'CLEAN' : 'RUNNING'
  return createHash('sha256').update(`${fixtureSha256}:${variant}:${recoveryState}\n`, 'utf8').digest('hex')
}

export async function loadCanonicalFixtureArtifact() {
  const artifactUrl = new URL('../fixtures/ev12-performance-v1.json', import.meta.url)
  const manifestUrl = new URL('../fixtures/ev12-performance-v1.sha256.json', import.meta.url)
  const bytes = await readFile(artifactUrl)
  const manifest = JSON.parse(await readFile(manifestUrl, 'utf8'))
  const sha256 = createHash('sha256').update(bytes).digest('hex')
  if (sha256 !== manifest.sha256) throw new Error('EV12 fixture artifact hash mismatch')
  const fixture = JSON.parse(bytes.toString('utf8'))
  const validation = validateCanonicalFixture(fixture)
  if (!validation.valid) throw new Error(`EV12 fixture artifact invalid: ${validation.errors.join('; ')}`)
  if (!Buffer.from(canonicalFixtureBytes(fixture)).equals(bytes)) throw new Error('EV12 fixture artifact is not canonically serialized')
  for (const variant of ['clean', 'recovery']) if (manifest.materializations?.[variant] !== canonicalMaterializationSha256(sha256, variant)) throw new Error(`EV12 ${variant} materialization hash mismatch`)
  return { fixture, manifest, bytes, sha256 }
}

export async function seedCanonicalDatabase({ databasePath, variant, workspaceRoot }) {
  if (!databasePath || !workspaceRoot) throw new Error('databasePath and workspaceRoot are required')
  if (!['clean', 'recovery'].includes(variant)) throw new Error(`Unknown fixture variant: ${variant}`)
  const { fixture, manifest, sha256 } = await loadCanonicalFixtureArtifact()
  const { createCoreApplication } = await import('@nodus/core')
  const core = createCoreApplication({ databasePath, clock: () => AT })
  core.start()
  try {
    for (const project of fixture.projects) core.repositories.projects.insert({ ...project, workspacePath: `${workspaceRoot}/${project.id}` })
    for (const node of fixture.nodes) core.repositories.nodes.insert(node)
    for (const connection of fixture.connections) core.repositories.connections.insert(connection)
    for (const note of fixture.notes) core.repositories.notes.insert(note)
    for (const diagram of fixture.diagrams) core.repositories.diagrams.insert(diagram)
    for (const session of fixture.workSessions) core.repositories.navigation.insert(session)
    core.repositories.navigation.savePreferences({
      collapsed: false,
      activeSessionId: fixture.workSessions[0].id,
      profile: { name: 'EV12 Canonical', avatar: null },
      layouts: fixture.layouts,
      favorites: fixture.favorites,
    })
    for (const project of fixture.projects) {
      const projectNodes = fixture.nodes.filter(node => node.projectId === project.id)
      core.repositories.canvasDocuments.save({
        projectId: project.id,
        version: 0,
        updatedAt: AT,
        structure: {
          nodes: projectNodes.map(node => ({ id: node.id, type: node.type, position: node.position, size: node.size, frameId: null })),
          frames: [],
          preferences: { background: 'DOTS', intensity: 0.35, minimap: true, snap: true },
        },
      })
    }
    for (const event of fixture.activity) core.repositories.activity.insert(event)
    for (const rule of fixture.permissionRules) core.repositories.permissionRules.upsert(rule)
    for (const request of fixture.permissionRequests) core.repositories.permissionRequests.insert(request)
    if (variant === 'clean') await core.stop()
    else core.database.close()
  } catch (error) {
    try { core.database.close() } catch { /* database was already closed */ }
    throw error
  }
  return {
    fixtureVersion: fixture.version,
    fixtureSha256: sha256,
    materializationSha256: manifest.materializations[variant],
    variant,
    counts: { ...EV12_FIXTURE_COUNTS },
  }
}
