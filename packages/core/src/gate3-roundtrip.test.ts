import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

const temporaryDirectories: string[] = []
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true }))) })

async function graphql(application: ReturnType<typeof createCoreApplication>, query: string, variables?: object) {
  const response = await application.graphql.fetch('http://nodus.local/graphql', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }),
  })
  return response.json() as Promise<{ data?: Record<string, unknown>; errors?: Array<{ message: string }> }>
}

describe('Gate 3 deterministic roundtrip', () => {
  it('persists Handoff, Shell Run, Git result, Activity, notification, and restart history', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-gate3-'))
    temporaryDirectories.push(directory)
    const workspace = join(directory, 'workspace')
    mkdirSync(workspace)
    const git = (...args: string[]) => execFileSync('git', args, { cwd: workspace, stdio: 'ignore' })
    git('init')
    git('config', 'user.email', 'nodus@example.invalid')
    git('config', 'user.name', 'Nodus Test')
    writeFileSync(join(workspace, 'gate3.txt'), 'before\n')
    git('add', 'gate3.txt')
    git('commit', '-m', 'baseline')
    const databasePath = join(directory, 'nodus.sqlite')
    const notifications: string[] = []
    const first = createCoreApplication({
      databasePath,
      artifactsRoot: join(directory, '.data'),
      notifications: { notify: ({ title }) => { notifications.push(title) } },
    })
    first.start()
    const project = await graphql(first,
      'mutation($input: CreateProjectInput!) { createProject(input: $input) { id } }',
      { input: { name: 'Nodus', workspacePath: workspace } },
    )
    const projectId = (project.data?.['createProject'] as { id: string }).id
    const terminal = await graphql(first,
      'mutation($id: ID!, $cwd: String!) { startTerminal(projectId: $id, cwd: $cwd) { id } }',
      { id: projectId, cwd: workspace },
    )
    const terminalSessionId = (terminal.data?.['startTerminal'] as { id: string }).id
    const handoff = await graphql(first, `mutation($input: CreateHandoffInput!) {
      createHandoff(input: $input) { id status }
    }`, { input: {
      projectId, sourceKind: 'CONVERSATION', sourceId: null,
      destinationKind: 'TERMINAL', destinationId: terminalSessionId,
      instruction: `node -e "require('fs').writeFileSync('gate3.txt','after\\n')"`,
      context: [{ id: 'objective', type: 'USER_INSTRUCTION', ordinal: 0, included: true, sourceJson: '{"author":"user"}', content: 'Update gate3.txt' }],
    } })
    expect(handoff.errors).toBeUndefined()
    const handoffId = (handoff.data?.['createHandoff'] as { id: string }).id
    const dispatched = await graphql(first, `mutation($handoff: ID!, $terminal: ID!) {
      dispatchHandoff(handoffId: $handoff, terminalSessionId: $terminal) {
        runId status changedFiles diffArtifact exitCode
      }
    }`, { handoff: handoffId, terminal: terminalSessionId })

    expect(dispatched.errors).toBeUndefined()
    const result = dispatched.data?.['dispatchHandoff'] as { runId: string; status: string; changedFiles: string[]; diffArtifact: string; exitCode: number }
    expect(result).toMatchObject({ status: 'COMPLETED', changedFiles: ['gate3.txt'], exitCode: 0 })
    expect(result.diffArtifact).toContain('diff.patch')
    expect(notifications).toEqual(['Shell completed'])
    expect(first.repositories.activity.listByProject(projectId).map((event) => event.type)).toEqual(
      expect.arrayContaining(['HANDOFF_CREATED', 'HANDOFF_SENT', 'RUN_CREATED', 'RUN_STARTED', 'RUN_COMPLETED']),
    )
    await first.stop()

    const reopened = createCoreApplication({ databasePath, artifactsRoot: join(directory, '.data') })
    reopened.start()
    const history = await graphql(reopened, `query($project: ID!, $run: ID!) {
      handoffs(projectId: $project) { id status }
      runs(projectId: $project) { id status }
      runResult(runId: $run) { runId status changedFiles }
    }`, { project: projectId, run: result.runId })
    expect(history.errors).toBeUndefined()
    expect(history.data?.['handoffs']).toEqual([{ id: handoffId, status: 'SENT' }])
    expect(history.data?.['runs']).toEqual([expect.objectContaining({ id: result.runId, status: 'COMPLETED' })])
    expect(history.data?.['runResult']).toMatchObject({ runId: result.runId, status: 'COMPLETED', changedFiles: ['gate3.txt'] })
    await reopened.stop()
  }, 30_000)
})
