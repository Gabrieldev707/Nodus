import { isDeepStrictEqual } from 'node:util'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'

export const RESET_STRATEGY_AUTHORITY = 'FRESH_FIXTURE_PER_WORKLOAD_CONTINUOUS_SEGMENTS_WITH_FRAME_UNDO' as const
export const CELL_DEADLINE_MS = 120000 // Existing tooling lifecycle bound; never a product latency threshold.

export function cellDeadline(timeoutMs = CELL_DEADLINE_MS) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('INVALID_CELL_DEADLINE')
  const expiresAt = Date.now() + timeoutMs
  const controller = new AbortController()
  let expired = false
  const timeoutError = () => new Error('CELL_DEADLINE_EXPIRED')
  const assertActive = () => { if (controller.signal.aborted || expired || Date.now() >= expiresAt) throw timeoutError() }
  return {
    get expired() { return expired || Date.now() >= expiresAt },
    get remainingMs() { return Math.max(0, expiresAt - Date.now()) },
    get signal() { return controller.signal },
    assertActive,
    async run<T>(operation: (signal: AbortSignal) => Promise<T>, cancel: () => void | Promise<void> = () => {}): Promise<T> {
      if (expired || Date.now() >= expiresAt) { expired = true; controller.abort(timeoutError()); throw timeoutError() }
      let cancellation: Promise<void> | undefined
      let rejectTimeout: (error: Error) => void = () => {}
      const timedOut = new Promise<never>((_, reject) => { rejectTimeout = reject })
      const expire = () => {
        if (expired) return
        expired = true
        controller.abort(timeoutError())
        cancellation = Promise.resolve().then(cancel)
        rejectTimeout(timeoutError())
      }
      const timer: ReturnType<typeof setTimeout> = setTimeout(expire, Math.max(1, expiresAt - Date.now()))
      try {
        const result = await Promise.race([operation(controller.signal), timedOut])
        if (Date.now() >= expiresAt) expire()
        assertActive()
        return result
      } catch (error) {
        if (Date.now() >= expiresAt) expire()
        if (expired) {
          // The caller cannot start teardown or a new cell until cancellation settles.
          if (cancellation) await cancellation.catch(() => {})
          throw timeoutError()
        }
        throw error
      } finally { clearTimeout(timer) }
    },
  }
}

export async function closeOwnedOnce(close: () => Promise<{ cleanShutdownProven: boolean }>, timeoutMs = 15000) {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const result = await Promise.race([close(), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('CLEANUP_TIMED_OUT')), timeoutMs) })])
    return { status: result.cleanShutdownProven ? 'COMPLETE' : 'FAILED', result }
  } catch (error) { return { status: error instanceof Error && error.message === 'CLEANUP_TIMED_OUT' ? 'TIMED_OUT' : 'FAILED', error } }
  finally { if (timer) clearTimeout(timer) }
}

export function cellIdentity(runId: string, workload: { nodes: number; edges: number }, interaction: string) {
  if (!/^[a-zA-Z0-9-]+$/.test(runId) || !/^[a-zA-Z0-9-]+$/.test(interaction)) throw new Error('INVALID_CELL_IDENTITY')
  const cellId = `${workload.nodes}-${workload.edges}-${interaction}`
  return { RUN_ID: runId, CELL_ID: cellId, FIXTURE_ID: `${runId}-${cellId}`, EVIDENCE_DIR: cellId }
}

export async function reserveCell(root: string, identity: ReturnType<typeof cellIdentity>, evidenceRoot = root) {
  const fixtureDir = join(root, 'fixtures', identity.FIXTURE_ID)
  const evidenceDir = join(evidenceRoot, 'cells', identity.EVIDENCE_DIR)
  await mkdir(join(root, 'fixtures'), { recursive: true })
  await mkdir(join(evidenceRoot, 'cells'), { recursive: true })
  try { await mkdir(fixtureDir, { recursive: false }); await mkdir(evidenceDir, { recursive: false }) }
  catch (error) { throw Object.assign(new Error('DUPLICATE_CELL_IDENTITY'), { cause: error }) }
  return { fixtureDir, evidenceDir }
}

export function stateDiff(expected: unknown, actual: unknown) {
  const diffs: Array<{ field: string; expected: unknown; actual: unknown }> = []
  const visit = (a: unknown, b: unknown, field: string) => {
    if (isDeepStrictEqual(a, b)) return
    if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
      for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) visit((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key], field ? `${field}.${key}` : key)
    } else diffs.push({ field, expected: a, actual: b })
  }
  visit(expected, actual, '')
  return diffs
}
export function assertReset(expected: unknown, actual: unknown): void {
  if (!isDeepStrictEqual(expected, actual)) throw Object.assign(new Error('RESET_BLOCKED'), { EXPECTED_STATE: expected, ACTUAL_STATE: actual, FIELD_DIFF: stateDiff(expected, actual) })
}
export async function durableLifecycle(execute: () => Promise<unknown>, write: (record: unknown) => Promise<void>, cleanup: () => Promise<void>, deadlineMs = 120000) {
  let record: unknown, blocked = false
  const deadline = Date.now() + deadlineMs
  const bounded = async <T>(operation: () => Promise<T>): Promise<T> => {
    const remaining = deadline - Date.now()
    if (remaining <= 0) throw new Error('CELL_DEADLINE_EXPIRED')
    let timer: ReturnType<typeof setTimeout> | undefined
    try { return await Promise.race([operation(), new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('CELL_DEADLINE_EXPIRED')), remaining) })]) }
    finally { if (timer) clearTimeout(timer) }
  }
  try { record = { kind: 'INTERACTION', status: 'CAPTURED', VALIDITY: 'UNKNOWN', value: await bounded(execute) } }
  catch (error) { blocked = true; record = { kind: 'INTERACTION', status: 'BLOCKED', VALIDITY: 'BLOCKED', errorType: error instanceof Error ? error.name : 'UnknownError', reason: error instanceof Error ? error.message : 'UNKNOWN' } }
  await write(record)
  try { await bounded(cleanup); await write({ kind: 'CLEANUP', CLEANUP_STATUS: 'COMPLETE' }) }
  catch (error) { blocked = true; await write({ kind: 'CLEANUP', CLEANUP_STATUS: error instanceof Error && error.message === 'CELL_DEADLINE_EXPIRED' ? 'TIMED_OUT' : 'FAILED', errorType: error instanceof Error ? error.name : 'UnknownError' }) }
  return { status: blocked ? 'BLOCKED' : 'COMPLETE' }
}
