import { expect, it } from 'vitest'
import { SessionMutations, sessionBoundVisual } from './session-mutations.js'

it('drains canonical mutations before switching and ignores callbacks from an old Session', async () => {
  const mutations = new SessionMutations()
  const finish = mutations.begin()
  let drained = false
  const wait = mutations.drain().then(() => { drained = true })
  await Promise.resolve(); expect(drained).toBe(false)
  finish(); await wait; expect(drained).toBe(true)
  let id = 'a'; let value = { note: 'a' }
  const bound = sessionBoundVisual('a', () => id, () => value, next => { value = { ...value, ...next } })
  id = 'b'; bound.change({ note: 'late a' })
  expect(bound.getVisual()).toBeNull(); expect(value.note).toBe('a')
})
