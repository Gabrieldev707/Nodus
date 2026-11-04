import { closeSync, fsyncSync, openSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { z } from 'zod'
import type { ContextIpcMain } from './context-ipc.js'

const preference = z.enum(['en', 'pt-BR', 'system'])
const record = z.object({ version: z.literal(1), preference }).strict()

/** One durable preference owner. The renderer never chooses a path or reads other files. */
export function registerLocaleIpc(ipc: ContextIpcMain, file: string, isTrusted: (event: unknown) => boolean): () => void {
  const get = 'nodus:locale:read', set = 'nodus:locale:save'
  ipc.handle(get, (event, input) => {
    if (!isTrusted(event)) throw new Error('Untrusted locale IPC sender')
    if (input !== undefined) throw new Error('Locale read input is not accepted')
    try { return record.parse(JSON.parse(readFileSync(file, 'utf8'))).preference } catch { return 'system' }
  })
  ipc.handle(set, (event, input) => {
    if (!isTrusted(event)) throw new Error('Untrusted locale IPC sender')
    const value = preference.parse(input)
    let fd: number | undefined
    try {
      fd = openSync(file + '.tmp', 'w')
      writeFileSync(fd, JSON.stringify({ version: 1, preference: value }) + '\n')
      fsyncSync(fd); closeSync(fd); fd = undefined
      renameSync(file + '.tmp', file)
    } catch {
      throw new Error('Language preference could not be saved')
    } finally { if (fd !== undefined) { try { closeSync(fd) } catch { /* bounded storage failure */ } } }
  })
  return () => { ipc.removeHandler(get); ipc.removeHandler(set) }
}
