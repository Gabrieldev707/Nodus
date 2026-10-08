import { describe, expect, it } from 'vitest'
import { readProfileAvatar } from './profile-avatar.js'
function ports(mode: 'OK' | 'READ' | 'DECODE') {
  const reader = { result: 'data:image/png;base64,aW1hZ2U=', onload: null as (() => void) | null, onerror: null as (() => void) | null, readAsDataURL() { queueMicrotask(() => mode === 'READ' ? this.onerror?.() : this.onload?.()) } }
  const image = { naturalWidth: 96, naturalHeight: 96, onload: null as (() => void) | null, onerror: null as (() => void) | null, set src(_value: string) { queueMicrotask(() => mode === 'DECODE' ? this.onerror?.() : this.onload?.()) } }
  return { reader: () => reader as unknown as FileReader, image: () => image as unknown as HTMLImageElement }
}
describe('profile image replacement guard', () => {
  it('returns an owned data URI only after successful read and decode', async () => { expect(await readProfileAvatar(new File(['image'], 'image.png', { type: 'image/png' }), ports('OK'))).toBe('data:image/png;base64,aW1hZ2U=') })
  it('rejects disallowed types and oversized inputs before reading', async () => {
    await expect(readProfileAvatar(new File(['x'], 'x.svg', { type: 'image/svg+xml' }), ports('OK'))).rejects.toMatchObject({ code: 'LIMIT' })
    await expect(readProfileAvatar(new File([new Uint8Array(2 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' }), ports('OK'))).rejects.toMatchObject({ code: 'LIMIT' })
  })
  it('accepts files above the former 250 KB limit and at the new 2 MB boundary', async () => {
    for (const size of [512000, 2 * 1024 * 1024]) expect(await readProfileAvatar(new File([new Uint8Array(size)], 'large.png', { type: 'image/png' }), ports('OK'))).toBe('data:image/png;base64,aW1hZ2U=')
  })
  it('distinguishes unreadable files from non-images rather than returning a broken preview', async () => {
    const file = new File(['invalid'], 'image.png', { type: 'image/png' })
    await expect(readProfileAvatar(file, ports('READ'))).rejects.toMatchObject({ code: 'READ' })
    await expect(readProfileAvatar(file, ports('DECODE'))).rejects.toMatchObject({ code: 'DECODE' })
  })
})
