import { describe, expect, it } from 'vitest'

import { captureConversationSelectionInputSchema } from './schemas.js'

describe('conversation selection boundary schema', () => {
  const base = {
    projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
    providerId: 'chatgpt',
    conversationSessionId: null,
    destination: { kind: 'CODEX', id: null },
    instruction: 'Implement this requirement',
  }

  it('preserves selected discussion text exactly', () => {
    const selectedText = '\nUser: preserve this formatting\n\nAssistant: acknowledged\n'
    const parsed = captureConversationSelectionInputSchema.parse({ ...base, selectedText })

    expect(parsed.selectedText).toBe(selectedText)
  })

  it('rejects an empty or whitespace-only transfer', () => {
    expect(captureConversationSelectionInputSchema.safeParse({ ...base, selectedText: '   \n' }).success).toBe(false)
  })
})

