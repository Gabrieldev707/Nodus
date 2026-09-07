import { describe, expect, it, vi } from 'vitest'
import { CanvasAutosave } from './canvas-autosave.js'
describe('EV3 autosave boundary', () => {
  it('serializes latest structure, drains during explicit flush and never overwrites edits with old acknowledgements', async () => {
    let release!: () => void
    const calls: number[] = []
    const save = new CanvasAutosave(async revision => { calls.push(revision); if (revision === 1) await new Promise<void>(resolve => { release = resolve }) }, 500)
    save.changed(); const flush = save.flush(); await Promise.resolve()
    save.changed(); save.changed(); release(); await flush
    expect(calls).toEqual([1, 3]); expect(save.dirty).toBe(false)
    save.dispose()
  })
  it('retains unsaved revision after persistence failure and retries explicitly', async () => {
    const persist = vi.fn().mockRejectedValueOnce(new Error('disk')).mockResolvedValue(undefined)
    const save = new CanvasAutosave(persist, 500)
    save.changed(); await expect(save.flush()).rejects.toThrow('disk'); expect(save.dirty).toBe(true)
    await save.flush(); expect(save.dirty).toBe(false); expect(persist).toHaveBeenCalledTimes(2)
    save.dispose()
  })
})
