import { describe, expect, it } from 'vitest'

import { assertBundleContainsNoSecrets, parseProjectBundle, projectBundleV1Schema } from './project-bundle.js'

const time = '2026-09-13T12:00:00.000Z'
const empty = () => ({
  format: 'NODUS_PROJECT_BUNDLE' as const, formatVersion: 1 as const,
  manifest: { exportedAt: time, sourceProjectLabel: 'Portable project', sections: ['PROJECT'] as const, secretsIncluded: false as const, artifactPolicy: 'NONE' as const, counts: { nodes: 0, connections: 0, notes: 0, diagrams: 0, workSessions: 0, layouts: 0, favorites: 0, references: 0 } },
  project: { name: 'Portable project' }, canvas: null, nodes: [], connections: [], notes: [], diagrams: [], workSessions: [], layouts: [], favorites: [], settings: { notifications: null }, references: [],
})

describe('EV12 Nodus bundle V1', () => {
  it('accepts a strict current-version empty bundle', () => expect(projectBundleV1Schema.parse(empty())).toEqual(empty()))
  it('rejects malformed and unsupported versions with readable errors', () => {
    expect(() => parseProjectBundle('{')).toThrow('malformed JSON')
    expect(() => parseProjectBundle(JSON.stringify({ ...empty(), formatVersion: 2 }))).toThrow('Unsupported Nodus bundle version: 2')
  })
  it('rejects unknown fields and count mismatches', () => {
    expect(() => projectBundleV1Schema.parse({ ...empty(), unexpected: true })).toThrow()
    expect(() => projectBundleV1Schema.parse({ ...empty(), manifest: { ...empty().manifest, counts: { ...empty().manifest.counts, nodes: 1 } } })).toThrow('count mismatch')
  })
  it('rejects duplicate ids and traversal or absolute workspace references', () => {
    const id = '10000000-0000-4000-8000-000000000001'
    const reference = { id, nodeId: id, kind: 'FILE' as const, classification: 'WORKSPACE_RELATIVE' as const, path: '../secret', externalLabel: null, relinkRequired: false }
    expect(() => projectBundleV1Schema.parse({ ...empty(), references: [reference], manifest: { ...empty().manifest, counts: { ...empty().manifest.counts, references: 1 } } })).toThrow('normalized project-relative path')
    expect(() => projectBundleV1Schema.parse({ ...empty(), references: [{ ...reference, path: 'C:/secret' }], manifest: { ...empty().manifest, counts: { ...empty().manifest.counts, references: 1 } } })).toThrow()
  })
  it('rejects secret-shaped fields anywhere in untrusted input', () => {
    expect(() => assertBundleContainsNoSecrets({ project: { apiKey: 'sk-test' } })).toThrow('forbidden secret-shaped field')
    expect(() => parseProjectBundle(JSON.stringify({ ...empty(), project: { ...empty().project, token: 'x' } }))).toThrow('forbidden secret-shaped field')
    expect(() => assertBundleContainsNoSecrets({ note: 'ghp_123456789012345678901234567890123456' })).toThrow('forbidden secret-shaped value')
    expect(() => assertBundleContainsNoSecrets({ note: '-----BEGIN PRIVATE KEY-----' })).toThrow('forbidden secret-shaped value')
  })
  it('rejects dangling node references and inconsistent external reference metadata', () => {
    const nodeId = '10000000-0000-4000-8000-000000000001'
    const referenceId = '10000000-0000-4000-8000-000000000002'
    const external = { id: referenceId, nodeId, kind: 'FOLDER' as const, classification: 'EXTERNAL_REFERENCE' as const, path: null, externalLabel: 'Original external folder', relinkRequired: true }
    expect(() => projectBundleV1Schema.parse({ ...empty(), references: [external], manifest: { ...empty().manifest, counts: { ...empty().manifest.counts, references: 1 } } })).toThrow('Reference node is outside bundle nodes')
    expect(() => projectBundleV1Schema.parse({ ...empty(), references: [{ ...external, nodeId: referenceId, path: 'outside' }], nodes: [{ id: referenceId, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 320, height: 220 }, configuration: {}, visualState: {}, createdAt: time, updatedAt: time }], manifest: { ...empty().manifest, counts: { ...empty().manifest.counts, nodes: 1, references: 1 } } })).toThrow('External references must be unresolved')
  })
})
