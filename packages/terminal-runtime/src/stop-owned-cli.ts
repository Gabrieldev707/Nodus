import { execFile, type ChildProcess } from 'node:child_process'
import { promisify } from 'node:util'

const executeFile = promisify(execFile)
/** Only a still-live child handle created by this adapter; never a PID restored from SQLite. */
export async function stopOwnedCli(child: ChildProcess): Promise<void> {
  if (!child.pid || child.exitCode !== null || child.signalCode !== null) return
  if (process.platform === 'win32') {
    try {
      await executeFile('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 5000 })
      return
    } catch { /* It may have exited between the live-handle check and taskkill. */ }
  }
  if (child.exitCode === null && child.signalCode === null) child.kill()
}
