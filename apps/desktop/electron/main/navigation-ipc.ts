import { navigationCommandSchema } from '@nodus/domain'
import type { CanvasIpcMain } from './canvas-ipc.js'

export function registerNavigationIpc(ipc: CanvasIpcMain, query: (document: string, variables: Record<string, unknown>) => Promise<string>, trusted: (event: unknown) => boolean) {
  ipc.handle('nodus:navigation', async (event, input) => {
    if (!trusted(event)) throw new Error('Untrusted navigation IPC sender')
    const serialized = input === undefined
      ? await query('{ navigationSnapshot }', {})
      : await query('mutation($input: String!) { navigationCommand(inputJson: $input) }', { input: JSON.stringify(navigationCommandSchema.parse(input)) })
    return JSON.parse(serialized) as unknown
  })
  return () => ipc.removeHandler('nodus:navigation')
}
