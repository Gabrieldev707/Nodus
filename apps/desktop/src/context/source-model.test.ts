import type { Source } from '@nodus/domain'
import { describe, expect, it } from 'vitest'

import { contextPreviewText, describeSource, parseSourceDrag, sourceDragPayload } from './source-model.js'

const source: Source = {
  id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
  type: 'FILE', origin: 'workspace', identityKey: 'hash', locator: { path: 'src/a.ts', range: { startLine: 2, endLine: 4 } },
  metadata: {}, trust: 'TRUSTED_LOCAL', referenceMode: 'LIVE_REFERENCE', selected: true,
  payload: null, payloadArtifact: null, payloadSha256: null, payloadBytes: null, baselineSha256: 'a'.repeat(64), baselineBytes: 24,
  createdAt: '2026-09-10T05:00:00.000Z', updatedAt: '2026-09-10T05:00:00.000Z',
}

describe('EV7 Source UI model', () => {
  it('uses a narrow stable drag payload and rejects foreign or malformed data', () => {
    const payload = sourceDragPayload(source)
    expect(JSON.parse(payload)).toEqual({ version: 1, projectId: source.projectId, sourceId: source.id })
    expect(parseSourceDrag(payload, source.projectId)).toEqual({ sourceId: source.id })
    expect(parseSourceDrag(payload, '10000000-0000-4000-8000-000000000001')).toBeNull()
    expect(parseSourceDrag('{"sourceId":"bad"}', source.projectId)).toBeNull()
  })

  it('presents provenance without exposing stored payload bodies', () => {
    expect(describeSource(source)).toEqual({
      title: 'src/a.ts', kind: 'File', origin: 'workspace', range: 'L2–L4',
      trust: 'Trusted local data', reference: 'Live reference', size: '24 bytes',
    })
  })

  it('bounds preview rendering without changing the immutable source bytes', () => {
    const exact = 'x'.repeat(20_001)
    expect(contextPreviewText(exact)).toBe(`${'x'.repeat(20_000)}\n… preview truncated; exact bytes remain in the snapshot`)
    expect(exact).toHaveLength(20_001)
  })
})
