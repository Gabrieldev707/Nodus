import { randomUUID } from 'node:crypto'

import type { Handoff, RunResult } from '@nodus/domain'

import type { CreateHandoffInput } from './handoff-service.js'

export interface CreateHandoffPort {
  create(input: CreateHandoffInput):
    | Readonly<{ handoff: Handoff }>
    | Promise<Readonly<{ handoff: Handoff }>>
}

export interface CaptureConversationSelectionInput {
  readonly projectId: string
  readonly providerId: string
  readonly conversationSessionId: string | null
  readonly destination: Handoff['destination']
  readonly instruction: string
  readonly selectedText: string
}

export class ConversationBridgeService {
  private readonly createId: () => string

  constructor(private readonly dependencies: {
    readonly handoffs: CreateHandoffPort
    readonly createId?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
  }

  async captureSelection(input: CaptureConversationSelectionInput, connectionId?: string): Promise<Handoff> {
    const created = await this.dependencies.handoffs.create({
      projectId: input.projectId,
      ...(connectionId ? { connectionId } : {}),
      source: { kind: 'CONVERSATION', id: input.conversationSessionId },
      destination: input.destination,
      instruction: input.instruction,
      context: [{
        id: this.createId(),
        type: 'CONVERSATION_SELECTION',
        ordinal: 0,
        included: true,
        source: { providerId: input.providerId, transfer: 'EXPLICIT_SELECTION', trust: 'UNTRUSTED_DATA' },
        content: input.selectedText,
      }],
    })
    return created.handoff
  }

  formatResult(result: RunResult, failureReason: string | null = null, gitObserved: boolean | null = null): string {
    return [
      'NODUS RUN RESULT',
      `Run: ${result.runId}`,
      `Status: ${result.status}`,
      ...(failureReason ? [`Failure reason: ${failureReason}`] : []),
      `Exit code: ${result.exitCode ?? 'unavailable'}`,
      `Duration: ${result.durationMs} ms`,
      result.changedFiles.length || gitObserved === true ? `Changed files (${result.changedFiles.length}):` : 'Changed files: not observed (Git unavailable or unreported)',
      ...(result.changedFiles.length > 0 ? result.changedFiles.map((path) => `- ${path}`) : gitObserved === true ? ['- none'] : []),
      `Git diff artifact available locally: ${result.diffArtifact ? 'yes' : 'no'}`,
      `Generated from observable RunResult at: ${result.createdAt}`,
    ].join('\n')
  }
}
