import { PROFILE_AVATAR_MAX_BYTES } from '@nodus/domain'

export type AvatarFailure = 'LIMIT' | 'READ' | 'DECODE'
export class AvatarError extends Error { constructor(readonly code: AvatarFailure) { super(code) } }

/** App-owned data URI: never retain a picker path or replace a valid image before decoding. */
export async function readProfileAvatar(file: File, ports = { reader: () => new FileReader(), image: () => new Image() }): Promise<string> {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > PROFILE_AVATAR_MAX_BYTES) throw new AvatarError('LIMIT')
  const source = await new Promise<string>((resolve, reject) => {
    const reader = ports.reader()
    reader.onload = () => typeof reader.result === 'string' && reader.result.startsWith(`data:${file.type};base64,`) ? resolve(reader.result) : reject(new AvatarError('READ'))
    reader.onerror = reader.onabort = () => reject(new AvatarError('READ'))
    try { reader.readAsDataURL(file) } catch { reject(new AvatarError('READ')) }
  })
  await new Promise<void>((resolve, reject) => {
    const image = ports.image()
    image.onload = () => { image.onload = image.onerror = null; if (image.naturalWidth > 0 && image.naturalHeight > 0) resolve(); else reject(new AvatarError('DECODE')) }
    image.onerror = () => { image.onload = image.onerror = null; reject(new AvatarError('DECODE')) }
    image.src = source
  })
  return source
}
