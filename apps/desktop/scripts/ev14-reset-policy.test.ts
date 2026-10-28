import { test, expect } from 'vitest'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { assertReset, durableLifecycle, cellIdentity, reserveCell, cellDeadline, closeOwnedOnce, CELL_DEADLINE_MS, RESET_STRATEGY_AUTHORITY } from './ev14-reset-policy.ts'

const state = { identity: 'project/sqlite', structure: { nodes: [{ id: 'n', frameId: 'f', position: { x: 10, y: 20 } }], frames: [{ id: 'f', position: { x: 5, y: 5 } }] }, edges: [{ id: 'e' }], selection: [], viewport: '1,2,.5', mode: 'EDIT', canUndo: false, canRedo: true, connection: false, pendingSave: false, collectorActive: false }
test('complete reset accepts equality and rejects stale frame, save, viewport and owned collector', () => {
  expect(() => assertReset(state, structuredClone(state))).not.toThrow()
  for (const patch of [{ structure: { ...state.structure, frames: [] } }, { pendingSave: true }, { viewport: 'wrong' }, { collectorActive: true }, { canUndo: true }]) expect(() => assertReset(state, { ...state, ...patch })).toThrow('RESET_BLOCKED')
})
test('EV4 authority requires continuous segments within each fresh workload fixture', () => {
  expect(RESET_STRATEGY_AUTHORITY).toBe('FRESH_FIXTURE_PER_WORKLOAD_CONTINUOUS_SEGMENTS_WITH_FRAME_UNDO')
})
test('Canvas and Palette identities differ; a duplicate identity is rejected', async () => {
  const root = await mkdtemp(resolve('.tmp', 'ev14-identity-'))
  const canvas = cellIdentity('series-1', { nodes: 100, edges: 200 }, 'pan')
  const palette = cellIdentity('series-1', { nodes: 100, edges: 200 }, 'command-palette')
  expect(canvas.FIXTURE_ID).not.toBe(palette.FIXTURE_ID)
  expect(canvas.EVIDENCE_DIR).not.toBe(palette.EVIDENCE_DIR)
  await reserveCell(root, canvas)
  await reserveCell(root, palette)
  await expect(reserveCell(root, canvas)).rejects.toThrow()
})
test('one cell deadline bounds nested work and prevents the next operation', async () => {
  expect(CELL_DEADLINE_MS).toBe(120000)
  const deadline = cellDeadline(1)
  await expect(deadline.run(() => new Promise(resolve => setTimeout(resolve, 20)))).rejects.toThrow('CELL_DEADLINE_EXPIRED')
  let next = false
  await expect(deadline.run(async () => { next = true })).rejects.toThrow('CELL_DEADLINE_EXPIRED')
  expect(next).toBe(false)
  expect(deadline.expired).toBe(true)
})
test('deadline aborts the current wait, settles cancellation, and rejects a late result', async () => {
  const deadline = cellDeadline(5)
  let abortObserved = false, cancelSettled = false, lateValid = false
  let finish!: (value: string) => void
  const pending = new Promise<string>(resolve => { finish = resolve })
  await expect(deadline.run(async signal => {
    signal.addEventListener('abort', () => { abortObserved = true }, { once: true })
    const result = await pending
    try { deadline.assertActive(); lateValid = result === 'VALID' } catch { lateValid = false }
    return result
  }, async () => { cancelSettled = true })).rejects.toThrow('CELL_DEADLINE_EXPIRED')
  expect(abortObserved).toBe(true)
  expect(cancelSettled).toBe(true)
  finish('VALID')
  await new Promise(resolve => setTimeout(resolve, 0))
  expect(lateValid).toBe(false)
  expect(() => deadline.assertActive()).toThrow('CELL_DEADLINE_EXPIRED')
  await expect(deadline.run(async () => 'NEXT_CELL')).rejects.toThrow('CELL_DEADLINE_EXPIRED')
})
test('shared cell deadline propagates abort through an active wait before timeout cleanup', async () => {
  const evidence = ['CAPTURED']
  const deadline = cellDeadline(5)
  let waitStopped = false, attempts = 0, nextStarted = false
  await expect(deadline.run(signal => {
    attempts++
    return new Promise<string>((_, reject) => signal.addEventListener('abort', () => {
      waitStopped = true
      reject(new Error('ACTIVE_WAIT_CANCELLED'))
    }, { once: true }))
  }, async () => { evidence.push('CLEANUP_STARTED') })).rejects.toThrow('CELL_DEADLINE_EXPIRED')
  evidence.push('BLOCKED/TIMED_OUT')
  expect(waitStopped).toBe(true)
  expect(evidence).toEqual(['CAPTURED', 'CLEANUP_STARTED', 'BLOCKED/TIMED_OUT'])
  await expect(deadline.run(async () => { nextStarted = true; attempts++ })).rejects.toThrow('CELL_DEADLINE_EXPIRED')
  expect({ attempts, nextStarted }).toEqual({ attempts: 1, nextStarted: false })
})
test('owned cleanup is complete only for proven close; rejection and timeout are distinct', async () => {
  let calls = 0
  expect((await closeOwnedOnce(async () => { calls++; return { cleanShutdownProven: true } })).status).toBe('COMPLETE')
  expect((await closeOwnedOnce(async () => { calls++; return { cleanShutdownProven: false } })).status).toBe('FAILED')
  expect((await closeOwnedOnce(async () => { calls++; throw new Error('close failed') })).status).toBe('FAILED')
  expect((await closeOwnedOnce(async () => { calls++; await new Promise(resolve => setTimeout(resolve, 20)); return { cleanShutdownProven: true } }, 1)).status).toBe('TIMED_OUT')
  expect(calls).toBe(4)
})
test('reset failure preserves expected, actual and field diff', () => {
  try { assertReset(state, { ...state, pendingSave: true }) }
  catch (error) {
    expect(error).toMatchObject({ EXPECTED_STATE: state, ACTUAL_STATE: { ...state, pendingSave: true }, FIELD_DIFF: [{ field: 'pendingSave', expected: false, actual: true }] })
    return
  }
  throw new Error('Expected reset failure')
})
test('interaction evidence is on disk before rejecting cleanup and cleanup outcome is appended', async () => {
  const root = await mkdtemp(resolve('.tmp', 'ev14-durability-')), path = join(root, 'records.jsonl')
  const result = await durableLifecycle(async () => ({ delta: 42 }), async record => { await writeFile(path, JSON.stringify(record) + '\n', { flag: 'a' }) }, async () => { expect(await readFile(path, 'utf8')).toContain('42'); throw new Error('cleanup') })
  expect(result.status).toBe('BLOCKED')
  const records = (await readFile(path, 'utf8')).trim().split('\n').map(line => JSON.parse(line))
  expect(records[0]).toEqual({ kind: 'INTERACTION', status: 'CAPTURED', VALIDITY: 'UNKNOWN', value: { delta: 42 } })
  expect(records[1]).toEqual({ kind: 'CLEANUP', CLEANUP_STATUS: 'FAILED', errorType: 'Error' })
})
test('reset rejection is retained, cleanup still runs once, and no replacement executes', async () => {
  const records: unknown[] = []; let attempts = 0, cleanups = 0
  const result = await durableLifecycle(async () => { attempts++; throw new Error('RESET_BLOCKED') }, async value => { records.push(value) }, async () => { cleanups++ })
  expect(result.status).toBe('BLOCKED'); expect(attempts).toBe(1); expect(cleanups).toBe(1)
  expect(records[0]).toEqual({ kind: 'INTERACTION', status: 'BLOCKED', VALIDITY: 'BLOCKED', errorType: 'Error', reason: 'RESET_BLOCKED' })
})
test('one global deadline blocks cleanup and preserves captured evidence', async () => {
  const records: unknown[] = []
  const result = await durableLifecycle(async () => ({ marker: 'preserved' }), async value => { records.push(value) }, async () => { await new Promise(resolve => setTimeout(resolve, 30)) }, 1)
  expect(result.status).toBe('BLOCKED')
  expect(records[0]).toMatchObject({ kind: 'INTERACTION', VALIDITY: 'UNKNOWN', value: { marker: 'preserved' } })
  expect(records[1]).toMatchObject({ kind: 'CLEANUP', CLEANUP_STATUS: 'TIMED_OUT' })
})
