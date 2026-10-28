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

describe.runIf(process.env['NODUS_LIVE_CODEX'] === '1')('Gate 4 live Codex roundtrip', () => {
  it('turns an explicit Handoff into a deterministic persisted RunResult through the official CLI', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-gate4-codex-'))
    temporaryDirectories.push(directory)
    const workspace = join(directory, 'workspace')
    mkdirSync(workspace)
    execFileSync('git', ['init'], { cwd: workspace, stdio: 'ignore' })
    const notifications: string[] = []
    const application = createCoreApplication({
      databasePath: join(directory, 'nodus.sqlite'),
      artifactsRoot: join(directory, '.data'),
      codex: { sandbox: 'read-only' },
      notifications: { notify: ({ title }) => { notifications.push(title) } },
    })
    application.start()
    try {
      const project = await graphql(application,
        'mutation($input: CreateProjectInput!) { createProject(input: $input) { id } }',
        { input: { name: 'Nodus Gate 4', workspacePath: workspace } },
      )
      const projectId = (project.data?.['createProject'] as { id: string }).id
      const handoff = await graphql(application, `mutation($input: CreateHandoffInput!) {
        createHandoff(input: $input) { id status }
      }`, { input: {
        projectId, sourceKind: 'CONVERSATION', sourceId: null, destinationKind: 'CODEX', destinationId: null,
        instruction: 'Respond with exactly NODUS_GATE4_RUNRESULT_OK. Do not run tools or change files.',
        context: [{ id: 'gate4-objective', type: 'USER_INSTRUCTION', ordinal: 0, included: true, sourceJson: '{"author":"user"}', content: 'NODUS_GATE4_RUNRESULT_OK' }],
      } })
      expect(handoff.errors).toBeUndefined()
      const handoffId = (handoff.data?.['createHandoff'] as { id: string }).id
      const dispatch = graphql(application, `mutation($handoff: ID!) {
        dispatchHandoff(handoffId: $handoff) { runId status changedFiles exitCode artifacts }
      }`, { handoff: handoffId })

      await vi.waitFor(() => expect(application.permissionService.snapshot(projectId).pending).toHaveLength(1))
      const permission = application.permissionService.snapshot(projectId).pending[0]!
      expect(permission).toMatchObject({ projectId, capability: 'EXTERNAL_INTEGRATION_ACTION', resource: 'executor:codex', status: 'PENDING' })
      await application.permissionService.resolve({ requestId: permission.id, decision: 'ALLOW', persistScope: null })
      expect(application.permissionService.snapshot(projectId).rules).toHaveLength(0)
      const dispatched = await dispatch

      expect(dispatched.errors).toBeUndefined()
      const result = dispatched.data?.['dispatchHandoff'] as {
        runId: string; status: string; changedFiles: string[]; exitCode: number; artifacts: string[]
      }
      expect(result).toMatchObject({ status: 'COMPLETED', changedFiles: [], exitCode: 0 })
      const run = application.repositories.runs.get(result.runId)
      expect(run?.adapterId).toBe('codex')
      expect(application.repositories.terminals.get(run!.terminalSessionId)?.status).toBe('STOPPED')
      expect(await readFile(run!.logPath, 'utf8')).toContain('NODUS_GATE4_RUNRESULT_OK')
      expect(notifications).toEqual(['Permission required', 'Codex completed'])
    } finally {
      await application.stop()
    }
  }, 120_000)
})
