import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { createCoreApplication } from './application.js'

const temporaryDirectories: string[] = []
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true }))) })

async function graphql(application: ReturnType<typeof createCoreApplication>, query: string, variables?: object) {
  const response = await application.graphql.fetch('http://nodus.local/graphql', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }),
  })
  return response.json() as Promise<{ data?: Record<string, unknown>; errors?: Array<{ message: string }> }>
}

describe.runIf(process.env['NODUS_LIVE_CODEX'] === '1')('Gate 5 live explicit conversation bridge', () => {
  it('transfers an explicit selection through real Codex and renders observable result text', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-gate5-bridge-'))
    temporaryDirectories.push(directory)
    const workspace = join(directory, 'workspace')
    mkdirSync(workspace)
    execFileSync('git', ['init'], { cwd: workspace, stdio: 'ignore' })
    const application = createCoreApplication({
      databasePath: join(directory, 'nodus.sqlite'), artifactsRoot: join(directory, '.data'),
      codex: { sandbox: 'read-only' },
    })
    application.start()
    try {
      const project = await graphql(application,
        'mutation($input: CreateProjectInput!) { createProject(input: $input) { id } }',
        { input: { name: 'Nodus Gate 5', workspacePath: workspace } },
      )
      const projectId = (project.data?.['createProject'] as { id: string }).id
      const captured = await graphql(application, `mutation($input: CaptureConversationSelectionInput!) {
        captureConversationSelection(input: $input) { id status }
      }`, { input: {
        projectId, providerId: 'chatgpt', conversationSessionId: null,
        destinationKind: 'CODEX', destinationId: null,
        instruction: 'Respond with exactly NODUS_GATE5_BRIDGE_OK. Do not run tools or change files.',
        selectedText: 'The explicitly selected acceptance token is NODUS_GATE5_BRIDGE_OK.',
      } })
      expect(captured.errors).toBeUndefined()
      const handoffId = (captured.data?.['captureConversationSelection'] as { id: string }).id
      const context = application.repositories.handoffs.listContext(handoffId)
      expect(context).toMatchObject([{
        type: 'CONVERSATION_SELECTION',
        source: { providerId: 'chatgpt', transfer: 'EXPLICIT_SELECTION' },
      }])

      const dispatch = graphql(application, `mutation($handoff: ID!) {
        dispatchHandoff(handoffId: $handoff) { runId status changedFiles exitCode }
      }`, { handoff: handoffId })
      await vi.waitFor(() => expect(application.permissionService.snapshot(projectId).pending).toHaveLength(1))
      const permission = application.permissionService.snapshot(projectId).pending[0]!
      expect(permission).toMatchObject({ projectId, capability: 'EXTERNAL_INTEGRATION_ACTION', resource: 'executor:codex', status: 'PENDING' })
      await application.permissionService.resolve({ requestId: permission.id, decision: 'ALLOW', persistScope: null })
      expect(application.permissionService.snapshot(projectId).rules).toHaveLength(0)
      const dispatched = await dispatch
      expect(dispatched.errors).toBeUndefined()
      const result = dispatched.data?.['dispatchHandoff'] as {
        runId: string; status: string; changedFiles: string[]; exitCode: number
      }
      expect(result).toMatchObject({ status: 'COMPLETED', changedFiles: [], exitCode: 0 })

      const transfer = await graphql(application,
        'query($runId: ID!) { conversationResultTransfer(runId: $runId) }', { runId: result.runId })
      const text = transfer.data?.['conversationResultTransfer'] as string
      expect(text).toContain(`Run: ${result.runId}`)
      expect(text).toContain('Status: COMPLETED')
      expect(text).toContain('Changed files (0):\n- none')
      expect(text).not.toContain(directory)
      expect(await readFile(application.repositories.runs.get(result.runId)!.logPath, 'utf8'))
        .toContain('NODUS_GATE5_BRIDGE_OK')
    } finally {
      await application.stop()
    }
  }, 120_000)
})
