import { createHash } from 'node:crypto'
import { closeSync, constants, fstatSync, lstatSync, openSync, readSync, realpathSync } from 'node:fs'
import { isAbsolute, relative, resolve, sep } from 'node:path'

/** A bounded, per-observation digest. Unreadable, linked or oversized inputs remain unknown. */
export function flowFileEvidence(workspacePath: string, paths: readonly string[]): string | null {
  if (paths.length > 100) return null
  const hash = createHash('sha256')
  let bytes = 0
  try {
    const root = realpathSync(workspacePath)
    for (const path of [...paths].sort()) {
      if (!path || isAbsolute(path) || path.includes('\\') || path.includes(':') || path.split('/').some(part => !part || part === '.' || part === '..')) return null
      let target = root
      for (const part of path.split('/')) {
        target = resolve(target, part)
        if (lstatSync(target).isSymbolicLink()) return null
      }
      const canonical = realpathSync(target), location = relative(root, canonical)
      if (!location || location === '..' || location.startsWith(`..${sep}`) || isAbsolute(location)) return null
      const fd = openSync(canonical, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
      try {
        const before = fstatSync(fd)
        if (!before.isFile() || before.size > 4 * 1024 * 1024 || bytes + before.size > 8 * 1024 * 1024) return null
        const buffer = Buffer.alloc(before.size + 1)
        let length = 0, read = 0
        do { read = readSync(fd, buffer, length, buffer.length - length, null); length += read } while (read && length < buffer.length)
        const after = fstatSync(fd)
        if (length !== before.size || before.size !== after.size || before.mtimeMs !== after.mtimeMs || before.ctimeMs !== after.ctimeMs || canonical !== realpathSync(target)) return null
        bytes += length
        hash.update(path).update('\0').update(createHash('sha256').update(buffer.subarray(0, length)).digest('hex')).update('\0')
      } finally { closeSync(fd) }
    }
    return hash.digest('hex')
  } catch { return null }
}
