import { entityIdSchema, type TerminalSession } from '@nodus/domain'
import type { TerminalOutputEvent } from '@nodus/terminal-runtime'
import { z } from 'zod'

import type { ContextIpcMain } from './context-ipc.js'

export const terminalIpcChannels = Object.freeze({
  snapshot: 'nodus:terminal:snapshot', start: 'nodus:terminal:start', write: 'nodus:terminal:write',
  resize: 'nodus:terminal:resize', interrupt: 'nodus:terminal:interrupt', stop: 'nodus:terminal:stop',
  attach: 'nodus:terminal:attach', detach: 'nodus:terminal:detach',
})
export const terminalOutputChannel = 'nodus:terminal:output'

const scopeSchema = z.object({ projectId: entityIdSchema, nodeId: entityIdSchema })
const sessionScopeSchema = scopeSchema.extend({ nodeId: entityIdSchema.nullable(), sessionId: entityIdSchema }).strict()
const attachmentScopeSchema = sessionScopeSchema.extend({ subscriptionId: entityIdSchema.optional() }).strict()
const startSchema = scopeSchema.extend({ columns: z.number().int().min(20).max(240), rows: z.number().int().min(4).max(80) })
const writeSchema = sessionScopeSchema.extend({ data: z.string().min(1).max(1_000_000) })
const resizeSchema = sessionScopeSchema.extend({ columns: z.number().int().min(20).max(240), rows: z.number().int().min(4).max(80) })

export interface TerminalNodeSnapshot { readonly session: TerminalSession | null; readonly scrollback: string; readonly sequence?:number }
export interface TerminalNodeService {
  validate?(projectId: string, nodeId: string | null, sessionId: string): void
  snapshot(projectId: string, nodeId: string): TerminalNodeSnapshot | Promise<TerminalNodeSnapshot>
  start(projectId: string, nodeId: string, columns: number, rows: number): TerminalSession | Promise<TerminalSession>
  write(projectId: string, nodeId: string | null, sessionId: string, data: string): void | Promise<void>
  resize(projectId: string, nodeId: string | null, sessionId: string, columns: number, rows: number): void | Promise<void>
  interrupt(projectId: string, nodeId: string | null, sessionId: string): void | Promise<void>
  stop(projectId: string, nodeId: string | null, sessionId: string): void | Promise<void>
  observe(projectId: string, nodeId: string | null, sessionId: string): AsyncIterable<TerminalOutputEvent>
}

interface TerminalIpcEvent { readonly sender?: { send(channel: string, value: unknown): void } }

export function registerTerminalIpc(ipc: ContextIpcMain, service: TerminalNodeService, isTrusted: (event: unknown) => boolean): () => void {
  const streams = new Map<unknown, Map<string, AsyncIterator<TerminalOutputEvent>>>()
  const parse = <Value>(event: unknown, schema: z.ZodType<Value>, input: unknown): Value => {
    if (!isTrusted(event)) throw new Error('Untrusted Terminal IPC sender')
    const result = schema.safeParse(input)
    if (!result.success) throw new Error('Invalid Terminal capability input')
    return result.data
  }
  const sender = (event: unknown) => (event as { sender?: object }).sender ?? event
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [terminalIpcChannels.snapshot, (event, input) => { const value = parse(event, scopeSchema, input); return service.snapshot(value.projectId, value.nodeId) }],
    [terminalIpcChannels.start, (event, input) => { const value = parse(event, startSchema, input); return service.start(value.projectId, value.nodeId, value.columns, value.rows) }],
    [terminalIpcChannels.write, (event, input) => { const value = parse(event, writeSchema, input); return service.write(value.projectId, value.nodeId, value.sessionId, value.data) }],
    [terminalIpcChannels.resize, (event, input) => { const value = parse(event, resizeSchema, input); return service.resize(value.projectId, value.nodeId, value.sessionId, value.columns, value.rows) }],
    [terminalIpcChannels.interrupt, (event, input) => { const value = parse(event, sessionScopeSchema, input); return service.interrupt(value.projectId, value.nodeId, value.sessionId) }],
    [terminalIpcChannels.stop, (event, input) => { const value = parse(event, sessionScopeSchema, input); return service.stop(value.projectId, value.nodeId, value.sessionId) }],
    [terminalIpcChannels.attach, (event, input) => {
      const value = parse(event, attachmentScopeSchema, input); const identity = sender(event); const owned = streams.get(identity) ?? new Map<string, AsyncIterator<TerminalOutputEvent>>(); const key = value.sessionId + (value.subscriptionId ? ':' + value.subscriptionId : ''); service.validate?.(value.projectId,value.nodeId,value.sessionId)
      if (owned.has(key)) return true
      const iterator = service.observe(value.projectId, value.nodeId, value.sessionId)[Symbol.asyncIterator](); owned.set(key, iterator); streams.set(identity, owned)
      void (async () => {
        try {
          for (;;) {
            const next = await iterator.next(); if (next.done) break
            ;(event as TerminalIpcEvent).sender?.send(terminalOutputChannel, value.subscriptionId ? { ...next.value, subscriptionId: value.subscriptionId } : next.value)
          }
        } catch { /* A stopped PTY closes the stream; renderer refreshes authoritative state. */ }
        finally { if (owned.get(key) === iterator) owned.delete(key); if (!owned.size && streams.get(identity) === owned) streams.delete(identity) }
      })()
      return true
    }],
    [terminalIpcChannels.detach, async (event, input) => {
      const value = parse(event, attachmentScopeSchema, input); const identity = sender(event); const owned = streams.get(identity); const key = value.sessionId + (value.subscriptionId ? ':' + value.subscriptionId : ''); service.validate?.(value.projectId,value.nodeId,value.sessionId); const iterator = owned?.get(key)
      owned?.delete(key); if (owned && !owned.size) streams.delete(identity); await iterator?.return?.(); return true
    }],
  ]
  for (const [channel, handler] of handlers) ipc.handle(channel, handler)
  return () => {
    for (const [channel] of handlers) ipc.removeHandler(channel)
    for (const owned of streams.values()) for (const iterator of owned.values()) void iterator.return?.()
    streams.clear()
  }
}
