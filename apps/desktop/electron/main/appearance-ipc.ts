import { z } from 'zod'
import type { ResolvedTheme } from '../shared/theme-palette.js'
import type { ContextIpcMain } from './context-ipc.js'

export function registerAppearanceIpc(ipc: ContextIpcMain, apply: (theme: ResolvedTheme) => void, isTrusted: (event: unknown) => boolean): () => void {
  const channel = 'nodus:appearance:apply'
  ipc.handle(channel, (event, input) => {
    if (!isTrusted(event)) throw new Error('Untrusted appearance IPC sender')
    apply(z.enum(['light', 'graphite', 'true-black']).parse(input))
  })
  return () => ipc.removeHandler(channel)
}
