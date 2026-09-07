import type { Handoff, RunResult } from '@nodus/domain'
import { describe, expect, it } from 'vitest'

import { ConversationBridgeService, type CreateHandoffPort } from './conversation-bridge-service.js'

describe('ConversationBridgeService', () => {
  it('turns only an explicit user selection into a provenance-bearing Handoff', async () => {
    const calls: Parameters<CreateHandoffPort['create']>[0][] = []
    const handoff: Handoff = {
      id: 'handoff-1', projectId: 'project-1', source: { kind: 'CONVERSATION', id: null },
      destination: { kind: 'CODEX', id: null }, instruction: 'Implement the selected requirement', status: 'READY',
      createdAt: '2026-09-04T18:00:00.000Z', sentAt: null, metadata: {},
    }
    const service = new ConversationBridgeService({
      handoffs: { create: async (input) => { calls.push(input); return { handoff } } },
      createId: () => 'selection-1',
    })

    const result = await service.captureSelection({
      projectId: 'project-1', providerId: 'chatgpt', conversationSessionId: null,
      destination: { kind: 'CODEX', id: null }, instruction: 'Implement the selected requirement',
      selectedText: 'Keep authentication inside the provider session.',
    })

    expect(result).toBe(handoff)
    expect(calls).toEqual([{
      projectId: 'project-1', source: { kind: 'CONVERSATION', id: null }, destination: { kind: 'CODEX', id: null },
      instruction: 'Implement the selected requirement', context: [{
        id: 'selection-1', type: 'CONVERSATION_SELECTION', ordinal: 0, included: true,
        source: { providerId: 'chatgpt', transfer: 'EXPLICIT_SELECTION' },
        content: 'Keep authentication inside the provider session.',
      }],
    }])
  })

  it('formats observable RunResult facts without inferred prose or local artifact paths', () => {
    const result: RunResult = {
      id: 'result-1', runId: 'run-1', status: 'COMPLETED', changedFiles: ['src/a.ts', 'src/b.ts'],
      diffArtifact: 'C:/private/work/.data/diff.patch', testResults: null, durationMs: 1250, exitCode: 0,
      sourcesConsulted: [], artifacts: ['C:/private/work/.data/context.txt'], createdAt: '2026-09-04T18:00:01.000Z',
    }
    const service = new ConversationBridgeService({ handoffs: { create: async () => { throw new Error('unused') } } })

    expect(service.formatResult(result)).toBe([
      'NODUS RUN RESULT',
      'Run: run-1',
      'Status: COMPLETED',
      'Exit code: 0',
      'Duration: 1250 ms',
      'Changed files (2):',
      '- src/a.ts',
      '- src/b.ts',
      'Git diff artifact available locally: yes',
      'Generated from observable RunResult at: 2026-09-04T18:00:01.000Z',
    ].join('\n'))
  })
})

