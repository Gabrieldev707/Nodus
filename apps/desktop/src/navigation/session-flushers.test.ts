import { expect, it } from 'vitest'
import { SessionFlushers } from './session-flushers.js'
it('drains registered Canvas persistence before session transition and propagates storage failure', async () => {
  const flushers = new SessionFlushers(); const calls: string[] = []
  const detach = flushers.register(async () => { calls.push('canvas'); throw new Error('disk') })
  await expect(flushers.drain()).rejects.toThrow('disk'); expect(calls).toEqual(['canvas'])
  detach(); await flushers.drain(); expect(calls).toEqual(['canvas'])
})
