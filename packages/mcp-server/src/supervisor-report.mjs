import { writeFile, rename } from 'node:fs/promises'
import { setTimeout as delay } from 'node:timers/promises'

/** Retry only an atomic local rename held by a Windows reader, never a remote operation. */
export async function writeSupervisorReport(target, value) {
  const temporary = target + '.tmp'
  await writeFile(temporary, JSON.stringify(value, null, 2), { mode: 0o600 })
  for (let attempt = 0; ; attempt++) {
    try { await rename(temporary, target); return } catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt >= 3) throw Error('SUPERVISOR_REPORT_WRITE_FAILED', { cause: error })
      await delay(50 * 2 ** attempt)
    }
  }
}
