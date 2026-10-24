import { describe, expect, it, vi } from 'vitest'
import { executionIpcChannels, registerExecutionIpc, type ExecutionIpcMain } from './execution-ipc.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const noteId = '10000000-0000-4000-8000-000000000002'
const itemId = '10000000-0000-4000-8000-000000000003'
const previewId = '10000000-0000-4000-8000-000000000004'
const profileId = '10000000-0000-4000-8000-000000000005'
const runId = '10000000-0000-4000-8000-000000000006'
describe('EV8 execution IPC', () => {
  it('validates scope, rejects untrusted senders and exposes the complete bounded surface', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipc: ExecutionIpcMain = { handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => { handlers.delete(channel) } }
    const service = { agentTerminal:vi.fn(),startAgentTerminal:vi.fn(),cancelAgentTerminal:vi.fn(), bindCanvasAgent:vi.fn(()=>({id:noteId})),canvasApiProviders:vi.fn(()=>[]), workspace:vi.fn(),updatePresentation:vi.fn(),selectSession:vi.fn(),createShellSession:vi.fn(),workspaceShell:vi.fn(),prepareAgentTask:vi.fn(), createAgentSession: vi.fn(() => ({ id: previewId })), listAgentSessions: vi.fn(() => []), agentSessionDetail: vi.fn(() => ({ session: { id: previewId }, runs: [] })), catalog: vi.fn(() => []), listProfiles: vi.fn(() => Promise.resolve([])), saveProfile: vi.fn(), deleteProfile: vi.fn(),
      note: vi.fn(() => ({ config: null, items: [] })), configureNote: vi.fn(), transitionItem: vi.fn(), previewItem: vi.fn(() => ({ previewId })), executeItem: vi.fn(),
      previewRun: vi.fn(() => ({ previewId })), startRun: vi.fn(() => ({ runId })), runDetail: vi.fn(() => ({ run: { id: runId } })),
      runDiff: vi.fn(() => 'diff --git a/file b/file'), formatRunResult: vi.fn(() => 'Completed Run'),
      addResultToConversation: vi.fn(() => ({ id: 'local-result-source' })),
    }
    const dispose = registerExecutionIpc(ipc, service, event => event === 'trusted')
    expect(()=>handlers.get(executionIpcChannels.bindCanvasAgent)!('untrusted',{projectId,nodeId:noteId,kind:'CLI',profileId})).toThrow('Untrusted')
    expect(()=>handlers.get(executionIpcChannels.bindCanvasAgent)!('trusted',{projectId,nodeId:noteId,kind:'CLI',profileId,instruction:'auto-dispatch'})).toThrow('Invalid')
    expect(handlers.get(executionIpcChannels.bindCanvasAgent)!('trusted',{projectId,nodeId:noteId,kind:'CLI',profileId})).toEqual({id:noteId})
    expect(()=>handlers.get(executionIpcChannels.canvasApiProviders)!('untrusted',{projectId})).toThrow('Untrusted')
    expect(()=>handlers.get(executionIpcChannels.canvasApiProviders)!('trusted',{projectId,endpoint:'https://example.invalid'})).toThrow('Invalid')
    for(const method of ['agentTerminal','startAgentTerminal','cancelAgentTerminal'] as const) {
      expect(()=>handlers.get(executionIpcChannels[method])!('untrusted',{projectId,agentId:previewId})).toThrow('Untrusted')
      expect(()=>handlers.get(executionIpcChannels[method])!('trusted',{projectId,agentId:previewId,command:'arbitrary'})).toThrow('Invalid')
      handlers.get(executionIpcChannels[method])!('trusted',{projectId,agentId:previewId})
      expect(service[method]).toHaveBeenCalledWith(projectId,previewId)
    }
    expect([...handlers.keys()].sort()).toEqual(Object.values(executionIpcChannels).sort())
    await expect(Promise.resolve(handlers.get(executionIpcChannels.note)!('trusted', { projectId, noteId }))).resolves.toEqual({ config: null, items: [] })
    expect(() => handlers.get(executionIpcChannels.executeItem)!('trusted', { projectId, noteId, itemId: '../escape' })).toThrow('Invalid execution input')
    expect(handlers.get(executionIpcChannels.previewItem)!('trusted', { projectId, noteId, itemId })).toEqual({ previewId })
    handlers.get(executionIpcChannels.executeItem)!('trusted', { projectId, noteId, itemId, previewId })
    expect(service.executeItem).toHaveBeenCalledWith(projectId, noteId, itemId, previewId)
    expect(() => handlers.get(executionIpcChannels.catalog)!('untrusted')).toThrow('Untrusted execution IPC sender')
    const runInput = { projectId, profileId, source: { kind: 'NOTE', id: noteId }, instruction: 'Review saved Note' }
    expect(handlers.get(executionIpcChannels.previewRun)!('trusted', runInput)).toEqual({ previewId })
    expect(service.previewRun).toHaveBeenCalledWith(runInput)
    expect(() => handlers.get(executionIpcChannels.previewRun)!('trusted', { ...runInput, source: { kind: 'FILES', id: noteId } })).toThrow('Invalid execution input')
    expect(() => handlers.get(executionIpcChannels.previewRun)!('trusted', { ...runInput, extra: true })).toThrow('Invalid execution input')
    expect(handlers.get(executionIpcChannels.startRun)!('trusted', { projectId, previewId })).toEqual({ runId })
    expect(handlers.get(executionIpcChannels.runDetail)!('trusted', { projectId, runId })).toEqual({ run: { id: runId } })
    expect(handlers.get(executionIpcChannels.runDiff)!('trusted', { projectId, runId })).toBe('diff --git a/file b/file')
    expect(handlers.get(executionIpcChannels.formatRunResult)!('trusted', { projectId, runId })).toBe('Completed Run')
    expect(() => handlers.get(executionIpcChannels.runDetail)!('untrusted', { projectId, runId })).toThrow('Untrusted execution IPC sender')
    expect(() => handlers.get(executionIpcChannels.addResult)!('untrusted', { projectId, runId, nodeId: noteId })).toThrow('Untrusted execution IPC sender')
    expect(() => handlers.get(executionIpcChannels.addResult)!('trusted', { projectId, runId, nodeId: '../escape' })).toThrow('Invalid execution input')
    expect(handlers.get(executionIpcChannels.addResult)!('trusted', { projectId, runId, nodeId: noteId })).toEqual({ id: 'local-result-source' })
    expect(service.addResultToConversation).toHaveBeenCalledWith(projectId, runId, noteId)
    expect(() => handlers.get(executionIpcChannels.createAgentSession)!('untrusted', { projectId, profileId })).toThrow('Untrusted')
    expect(() => handlers.get(executionIpcChannels.createAgentSession)!('trusted', { projectId, profileId, instruction: 'execute automatically' })).toThrow('Invalid')
    expect(handlers.get(executionIpcChannels.createAgentSession)!('trusted', { projectId, profileId })).toEqual({ id: previewId })
    expect(handlers.get(executionIpcChannels.listAgentSessions)!('trusted', { projectId })).toEqual([])
    expect(() => handlers.get(executionIpcChannels.agentSessionDetail)!('trusted', { projectId, sessionId: '../escape' })).toThrow('Invalid')
    expect(handlers.get(executionIpcChannels.agentSessionDetail)!('trusted', { projectId, sessionId: previewId })).toMatchObject({ session: { id: previewId } })
    expect(() => handlers.get(executionIpcChannels.workspace)!('untrusted',{projectId})).toThrow('Untrusted')
    expect(() => handlers.get(executionIpcChannels.updatePresentation)!('trusted',{projectId,id:previewId,kind:'SHELL'})).toThrow('Invalid')
    expect(() => handlers.get(executionIpcChannels.updatePresentation)!('trusted',{projectId,id:previewId,draft:'x'.repeat(32769)})).toThrow('Invalid')
    expect(() => handlers.get(executionIpcChannels.prepareAgentTask)!('trusted',{projectId,sessionId:previewId,instruction:'Task',sourceIds:[],includePreviousResult:false,vendorSessionId:runId})).toThrow('Invalid')
    handlers.get(executionIpcChannels.updatePresentation)!('trusted',{projectId,id:previewId,title:'Readable session'})
    expect(service.updatePresentation).toHaveBeenCalledWith({projectId,id:previewId,title:'Readable session'})
    expect(service.createShellSession).not.toHaveBeenCalled(); expect(service.prepareAgentTask).not.toHaveBeenCalled()
    expect(service.startRun).toHaveBeenCalledTimes(1)
    dispose()
    expect(handlers.size).toBe(0)
  })
})
