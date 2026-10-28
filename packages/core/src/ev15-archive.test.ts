import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { migrate } from '@nodus/persistence'
import { archiveCaptureSchema } from '@nodus/domain'
import { createCoreApplication } from './application.js'

const cleanups: (() => Promise<void>)[] = []
afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup() })
async function setup(path = ':memory:') {
  const core = createCoreApplication({ databasePath: path }); core.start()
  cleanups.push(() => core.stop())
  const project = await core.projectService.create({ name: 'Synthetic archive project', workspacePath: process.cwd() })
  const node = await core.canvasService.createNode({ projectId: project.id, type: 'CONVERSATION', position: { x: 0,y: 0 }, size: { width: 280,height: 180 } })
  const input = { requestId: randomUUID(),projectId: project.id,originNodeId: node.id,title: 'Português 🧪',sourceKind: 'CHATGPT_WEB',providerId: 'chatgpt',captureMethod: 'EXPLICIT_USER_PASTE',content: '# Revisão\r\n\r\n```ts\r\n  const texto = "ação 🧪"\r\n```\r\n' } as const
  const capture = () => { const result = core.archive.capture(input); if (result.status !== 'CAPTURED') throw new Error('capture failed'); return result.entry }
  return { core,project,node,input,capture }
}
describe('EV15-C durable archive and truthful continuation', () => {
  it('canonicalizes CRLF only, preserves Markdown/code/Unicode, separates duplicate events and request retry identities', async () => {
    const { core,input,capture } = await setup(); const first = capture(); const again = capture()
    expect(again.id).toBe(first.id)
    const second = core.archive.capture({ ...input,requestId: randomUUID(),content: input.content.replaceAll('\r\n','\n') })
    expect(second.status).toBe('CAPTURED'); if (second.status !== 'CAPTURED') return
    expect(second.entry.id).not.toBe(first.id); expect(second.entry.contentHash).toBe(first.contentHash)
    const read = core.archive.read({ projectId: input.projectId,archiveId: first.id })
    expect(read.integrity).toBe('VERIFIED'); expect(read.content).toBe(input.content.replaceAll('\r\n','\n'))
    expect(read.entry).toMatchObject({ remoteSessionId: null,officialRemoteSessionIdStatus: 'UNAVAILABLE',authentication: 'UNKNOWN',remoteHistorySynced: false })
    expect(() => core.archive.capture({ ...input,content: 'different' })).toThrow('already finalized')
  })
  it('enforces Off / Ask decline and accept / Always only for explicit eligible local events', async () => {
    const { core,input,project } = await setup(); const event = () => ({ ...input,requestId: randomUUID(),mode: 'ELIGIBLE_LOCAL_EVENT' as const })
    expect(core.archive.policy()).toBe('OFF'); expect(core.archive.capture(event()).status).toBe('NOT_ARCHIVED')
    expect(core.archive.list({ projectId: project.id })).toHaveLength(0)
    core.archive.setPolicy('ASK'); const ask = event(); expect(core.archive.capture(ask).status).toBe('ASK_REQUIRED')
    expect(core.archive.capture({ ...ask,decision: false }).status).toBe('NOT_ARCHIVED')
    expect(core.archive.capture({ ...ask,decision: true }).status).toBe('CAPTURED')
    core.archive.setPolicy('ALWAYS'); expect(core.archive.capture(event()).status).toBe('CAPTURED')
    expect(() => core.archive.capture({ ...event(),originNodeId: null })).toThrow('requires an explicit')
    expect(() => core.archive.capture({ ...input,sourceKind: 'CODEX_CLI',providerId: null })).toThrow('CLI capture is not supported')
    expect(core.terminals.listLive()).toHaveLength(0)
  })
  it('blocks finalized content/provenance writes, audits pin changes without affecting selections or hashes', async () => {
    const { core,input,capture } = await setup(); const entry = capture(); const scope = { projectId: input.projectId,archiveId: entry.id }
    expect(() => core.database.sqlite.prepare('UPDATE conversation_archive SET content=? WHERE id=?').run('mutated',entry.id)).toThrow('immutable')
    expect(() => core.database.sqlite.prepare('UPDATE conversation_archive SET record=? WHERE id=?').run('{}',entry.id)).toThrow('immutable')
    const before = core.archive.continuation(scope)
    const pinned = core.archive.pin(scope,true); expect(pinned.metadataVersion).toBe(2); expect(pinned.recordHash).toBe(entry.recordHash)
    expect(core.database.sqlite.prepare('SELECT * FROM archive_metadata_audit').all()).toHaveLength(1)
    expect(core.archive.continuation(scope)).toEqual(before)
    expect(core.archive.pin(scope,true).metadataVersion).toBe(2)
  })
  it('searches content/title/source literally and paginates/filter projects/provider/pins without returning full content', async () => {
    const { core,input,project } = await setup()
    for (let i=0;i<100;i++) core.archive.capture({ ...input,requestId: randomUUID(),title: `Capture ${i}`,content: `Português linha ${i}\ncode % _` })
    expect(core.archive.list({ projectId: project.id,query: 'linha 99' })).toHaveLength(1)
    expect(core.archive.list({ query: 'CHATGPT_WEB' })).toHaveLength(30)
    expect(core.archive.list({ query: '% _',offset: 90 })).toHaveLength(10)
    expect(core.archive.list({ providerId: 'local' })).toHaveLength(0)
    const first = core.archive.list({})[0]!; expect(first).not.toHaveProperty('content')
    core.archive.pin({ projectId: project.id,archiveId: first.id },true)
    expect(core.archive.list({ pinnedOnly: true })).toHaveLength(1)
    const other = await core.projectService.create({ name: 'Other project',workspacePath: tmpdir() })
    expect(core.archive.list({ projectId: other.id })).toHaveLength(0)
    expect(() => core.archive.read({ projectId: other.id,archiveId: first.id })).toThrow('missing in project')
  })
  it('compiles exact selected ranges and new context deterministically; Source/Handoff preserve archive provenance and content remains unchanged', async () => {
    const { core,input,capture } = await setup(); const entry = capture(); const scope = { projectId: input.projectId,archiveId: entry.id }
    const before = core.archive.read(scope); const selected = { ...scope,range: { start: 15,end: 30 },instruction: 'Review exact selection' }
    const context = core.archive.continuation(selected); expect(context).toEqual(core.archive.continuation(selected))
    expect(context.items[0]!.type).toBe('CAPTURED_TRANSCRIPT_SELECTION'); expect(context.items[0]!.content).toBe(before.content.slice(15,30))
    const source = await core.archive.useAsSource(selected)
    expect(source).toMatchObject({ type: 'CAPTURED_TRANSCRIPT_SELECTION',referenceMode: 'CAPTURED_REFERENCE',metadata: { archiveId: entry.id,contentHash: entry.contentHash,range: { start: 15,end: 30 } } })
    expect((await core.sources.inspect(input.projectId,source.id)).status).toBe('AVAILABLE')
    const compilation = await core.sources.compile(input.projectId,[source.id]); expect(compilation.excluded).toHaveLength(0)
    expect(compilation.selections[0]!.type).toBe('CAPTURED_TRANSCRIPT_SELECTION')
    expect(compilation.selections[0]!.source).toMatchObject({ archiveId: entry.id, archiveVersion: 1, contentHash: entry.contentHash, capturedAt: entry.capturedAt, range: { start: 15, end: 30 } })
    const result = await core.archive.handoff(selected); expect(result.handoff.sentAt).toBeNull(); expect(result.handoff.destination.kind).toBe('LOCAL_SNAPSHOT')
    expect(result.snapshot.manifest.estimatedTokens).toBeGreaterThan(0); expect(core.archive.read(scope)).toEqual(before)
    expect(() => core.archive.selection({ ...scope,range: { start: 0,end: 10000 } })).toThrow('outside transcript')
    const emoji = before.content.indexOf('🧪'); expect(() => core.archive.selection({ ...scope,range: { start: emoji,end: emoji+1 } })).toThrow('Unicode')
  })
  it('rejects corruption and missing archives on Source refresh/compile while frozen Handoff snapshots remain unchanged', async () => {
    const { core,input,capture } = await setup(); const entry = capture(); const scope = { projectId: input.projectId,archiveId: entry.id }
    const source = await core.archive.useAsSource(scope); const handoff = await core.archive.handoff(scope)
    core.database.sqlite.exec('DROP TRIGGER conversation_archive_immutable')
    core.database.sqlite.prepare('UPDATE conversation_archive SET content=? WHERE id=?').run('damaged',entry.id)
    expect(core.archive.read(scope).integrity).toBe('CORRUPT')
    expect(() => core.archive.continuation(scope)).toThrow('integrity failed')
    expect((await core.sources.inspect(input.projectId,source.id)).status).toBe('CORRUPT')
    expect((await core.sources.compile(input.projectId,[source.id])).excluded[0]!.reasonCode).toBe('SOURCE_CORRUPT')
    core.database.sqlite.prepare('DELETE FROM conversation_archive WHERE id=?').run(entry.id)
    expect((await core.sources.inspect(input.projectId,source.id)).status).toBe('CORRUPT')
    expect(core.handoffService.snapshot(handoff.handoff.id).serialization).toBe(handoff.snapshot.serialization)
  })
  it('keeps sensitive literal historical text local and applies existing redaction only to derived context', async () => {
    const { core,input } = await setup(); const result = core.archive.capture({ ...input,content: 'password=synthetic-fixture-only\n  código preservado' }); if (result.status !== 'CAPTURED') throw new Error('capture failed')
    const scope = { projectId: input.projectId,archiveId: result.entry.id }
    expect(core.archive.read(scope).content).toContain('synthetic-fixture-only')
    expect(core.archive.continuation(scope).serialization).toContain('password=[REDACTED]')
    const selection = core.archive.selection(scope)
    await expect(core.sources.create({ projectId: input.projectId,type: 'CAPTURED_TRANSCRIPT_SELECTION',origin: 'archive',locator: { reference: 'forged' },metadata: selection.source,content: 'forged bytes' })).rejects.toThrow('missing or corrupt')
  })
  it('survives existing database migration and restart with policy/metadata/content unchanged', async () => {
    const root = await mkdtemp(join(tmpdir(),'nodus-ev15c-')); cleanups.unshift(() => rm(root,{ recursive: true,force: true }))
    const path = join(root,'archive.sqlite'); const { core,input,capture } = await setup(path); const entry = capture(); const scope = { projectId: input.projectId,archiveId: entry.id }
    core.archive.setPolicy('ASK'); const before = core.archive.read(scope); await core.stop(); cleanups.pop()
    const reopened = createCoreApplication({ databasePath: path }); reopened.start(); cleanups.push(() => reopened.stop())
    expect(reopened.archive.policy()).toBe('ASK'); expect(reopened.archive.read(scope)).toEqual(before)
    expect(reopened.archive.capture(input)).toMatchObject({ status: 'CAPTURED',entry: { id: entry.id } })
    migrate(reopened.database); expect(reopened.archive.list({})).toHaveLength(1)
  })
  it('does not create phantom captures on transaction interruption; retry after durable commit is idempotent', async () => {
    const { core,capture } = await setup()
    core.database.sqlite.exec('BEGIN IMMEDIATE'); capture(); core.database.sqlite.exec('ROLLBACK')
    expect(core.archive.list({})).toHaveLength(0)
    const finalized = capture(); expect(capture().id).toBe(finalized.id); expect(core.archive.list({})).toHaveLength(1)
  })
  it('keeps History out of project export and rejects forged capture provenance', async () => {
    const { core,input,capture } = await setup(); const entry = capture(); const scope = { projectId: input.projectId,archiveId: entry.id }
    const bundle = core.projectBundleService.serialize(input.projectId)
    expect(bundle).not.toContain(entry.contentHash); expect(bundle).not.toContain(entry.recordHash); expect(bundle).not.toContain(input.content)
    expect(JSON.parse(bundle).manifest.sections).not.toContain('HISTORY')
    const selection = core.archive.selection(scope)
    await expect(core.sources.create({ projectId: input.projectId,type: 'CAPTURED_TRANSCRIPT_SELECTION',origin: 'archive',locator: { reference: 'forged-provenance' },metadata: { ...selection.source,sourceKind: 'CODEX_CLI' },content: selection.content })).rejects.toThrow('missing or corrupt')
  })
  it('bounds imports, rejects remote identity and capabilities rather than inferring official sessions', async () => {
    const { core,input } = await setup()
    expect(() => archiveCaptureSchema.parse({ ...input,remoteSessionId: 'pid-123' })).toThrow()
    expect(() => core.archive.capture({ ...input,providerId: 'claude' })).toThrow('does not match')
    for (const [sourceKind,providerId] of [['CHATGPT_WEB','chatgpt'],['CLAUDE_WEB','claude'],['GEMINI_WEB','gemini'],['NODUS_CONVERSATION',null],['MANUAL_IMPORT',null]] as const) {
      const captured = core.archive.capture({ ...input,requestId: randomUUID(),sourceKind,providerId })
      expect(captured).toMatchObject({ status: 'CAPTURED',entry: { sourceKind,providerId,authentication: 'UNKNOWN',remoteSessionId: null } })
    }
    for (const sourceKind of ['CODEX_CLI','CLAUDE_CODE','TERMINAL'] as const) expect(() => core.archive.capture({ ...input,requestId: randomUUID(),sourceKind,providerId: null })).toThrow('CLI capture is not supported')
    expect(() => core.archive.capture({ ...input,content: '🧪'.repeat(600000) })).toThrow('2 MB')
    expect(() => core.archive.capture({ ...input,content: '   ' })).toThrow('nonempty')
    expect(() => core.archive.capture({ ...input,content: String.fromCharCode(0xD800) })).toThrow('UTF-8')
    expect(() => core.archive.capture({ ...input,captureMethod: 'EXPLICIT_TEXT_IMPORT' })).toThrow('Manual import')
    const imported = core.archive.capture({ ...input,sourceKind: 'MANUAL_IMPORT',captureMethod: 'EXPLICIT_TEXT_IMPORT' }); expect(imported.status).toBe('CAPTURED')
  })
})
