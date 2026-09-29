import { afterEach, expect, it, vi } from 'vitest'
import { subscribePermissionRefresh } from './permission-refresh.js'

afterEach(() => vi.useRealTimers())

it('refreshes pending requests on notification change before the polling fallback and disposes both paths', () => {
  vi.useFakeTimers()
  const refresh = vi.fn()
  let changed: (() => void) | null = null
  const unsubscribe = vi.fn(() => { changed = null })
  const dispose = subscribePermissionRefresh(refresh, listener => { changed = listener; return unsubscribe })
  expect(refresh).toHaveBeenCalledTimes(1)
  changed!()
  expect(refresh).toHaveBeenCalledTimes(2)
  vi.advanceTimersByTime(400)
  expect(refresh).toHaveBeenCalledTimes(3)
  dispose()
  expect(unsubscribe).toHaveBeenCalledOnce()
  vi.advanceTimersByTime(400)
  expect(refresh).toHaveBeenCalledTimes(3)
})
