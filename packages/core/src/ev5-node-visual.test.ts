import { describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

describe('EV5 Core-owned Conversation capture policy', () => {
  it('requires an eligible explicit Connection and persists a ready Handoff without dispatch', async () => {
    const core = createCoreApplication({ databasePath: ':memory:', createId: (() => { let value = 0; return () => `10000000-0000-4000-8000-${String(++value).padStart(12, '0')}` })() })
    core.start()
    try {
      const project = await core.projectService.create({ name: 'EV5', workspacePath: process.cwd() })
      const conversation = await core.canvasService.createNode({ projectId: project.id, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      const terminal = await core.canvasService.createNode({ projectId: project.id, type: 'TERMINAL', position: { x: 320, y: 0 }, size: { width: 280, height: 180 } })
      const input = { projectId: project.id, nodeId: conversation.id, providerId: 'manual', conversationSessionId: null, destination: { kind: 'TERMINAL', id: terminal.id }, instruction: 'Use selection', selectedText: 'Explicit text only' } as const
      expect(() => core.conversationNodes.capture(input)).toThrow('eligible explicit Connection')
      await core.canvasService.createConnection({ projectId: project.id, sourceNodeId: conversation.id, targetNodeId: terminal.id })
      const handoff = await core.conversationNodes.capture(input)
      expect(handoff).toMatchObject({ projectId: project.id, status: 'READY', source: { kind: 'CONVERSATION', id: conversation.id }, destination: { kind: 'TERMINAL', id: terminal.id } })
      expect(core.repositories.handoffs.listContext(handoff.id)).toEqual([expect.objectContaining({ type: 'CONVERSATION_SELECTION', content: 'Explicit text only', source: { providerId: 'manual', transfer: 'EXPLICIT_SELECTION', trust: 'UNTRUSTED_DATA' } })])
      expect(core.repositories.connections.listByProject(project.id)).toEqual([expect.objectContaining({ lastHandoffId: handoff.id, state: 'HANDOFF' })])
    } finally { await core.stop() }
  })
})
