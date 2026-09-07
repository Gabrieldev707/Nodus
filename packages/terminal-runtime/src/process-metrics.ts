import { execFile } from 'node:child_process'
import { join } from 'node:path'
import { promisify } from 'node:util'

import type { ProcessCounters, ProcessMetricsPort } from '@nodus/domain'

const execute = promisify(execFile)

/** Root PID counters only; never enumerates unrelated processes or their command lines. */
export class WindowsProcessMetrics implements ProcessMetricsPort {
  async sample(processIds: readonly number[]): Promise<readonly ProcessCounters[]> {
    if (processIds.length > 256 || processIds.some((id) => !Number.isSafeInteger(id) || id <= 0 || id > 2147483647)) {
      throw new Error('Invalid managed process id')
    }
    const ids = [...new Set(processIds)]
    if (!ids.length || process.platform !== 'win32') return []
    const executable = join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32/WindowsPowerShell/v1.0/powershell.exe')
    // The interpolated values are validated numeric PIDs, never renderer strings.
    const command = `$nodusCounters = @(Get-Process -Id ${ids.join(',')} -ErrorAction SilentlyContinue | ForEach-Object { try { [pscustomobject]@{ processId=$_.Id; identity=$_.StartTime.ToUniversalTime().Ticks.ToString(); ramBytes=$_.WorkingSet64; cpuTotalMs=$_.TotalProcessorTime.TotalMilliseconds } } catch {} }); ConvertTo-Json -InputObject $nodusCounters -Compress`
    const { stdout } = await execute(executable, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', command], {
      windowsHide: true, timeout: 10000, maxBuffer: 262144, encoding: 'utf8',
    })
    const parsed: unknown = JSON.parse(stdout.replace(/^\uFEFF/u, '').trim())
    if (!Array.isArray(parsed)) throw new Error('Invalid process counters')
    return parsed.map((value: unknown) => {
      if (!value || typeof value !== 'object') throw new Error('Invalid process counters')
      const item = value as Record<string, unknown>
      if (typeof item['processId'] !== 'number' || !ids.includes(item['processId']) ||
        typeof item['identity'] !== 'string' || !/^\d{1,20}$/u.test(item['identity']) ||
        typeof item['ramBytes'] !== 'number' || !Number.isSafeInteger(item['ramBytes']) || item['ramBytes'] < 0 ||
        typeof item['cpuTotalMs'] !== 'number' || !Number.isFinite(item['cpuTotalMs']) || item['cpuTotalMs'] < 0) throw new Error('Invalid process counters')
      return { processId: item['processId'], identity: item['identity'], ramBytes: item['ramBytes'], cpuTotalMs: item['cpuTotalMs'] }
    })
  }
}
