import { canvasCommitInputSchema, canvasNodeScopeSchema, entityIdSchema } from '@nodus/domain'
import type { CanvasIpcMain } from './canvas-ipc.js'
export function registerCanvasStructureIpc(ipc: CanvasIpcMain, query: (document: string, variables: Record<string, unknown>) => Promise<string>, trusted: (event: unknown) => boolean) {
  const operations = ['snapshot', 'commit', 'runtime', 'stop'] as const
  for (const operation of operations) ipc.handle(`nodus:canvas-structure:${operation}`, async (event, input) => {
    if (!trusted(event)) throw new Error('Untrusted Canvas structure IPC sender')
    let document: string; let variables: Record<string, unknown>
    if (operation === 'snapshot' || operation === 'runtime') {
      document = operation === 'snapshot' ? 'query($projectId: ID!) { canvasDocument(projectId: $projectId) }' : 'query($projectId: ID!) { canvasRuntime(projectId: $projectId) }'
      variables = { projectId: entityIdSchema.parse(input) }
    } else {
      document = operation === 'commit' ? 'mutation($input: String!) { commitCanvas(inputJson: $input) }' : 'mutation($input: String!) { stopCanvasNode(inputJson: $input) }'
      variables = { input: JSON.stringify(operation === 'commit' ? canvasCommitInputSchema.parse(input) : canvasNodeScopeSchema.parse(input)) }
    }
    return JSON.parse(await query(document, variables)) as unknown
  })
  return () => { for (const operation of operations) ipc.removeHandler(`nodus:canvas-structure:${operation}`) }
}
