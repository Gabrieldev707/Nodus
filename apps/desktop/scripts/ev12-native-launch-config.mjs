import { join } from 'node:path'

export function createEv12LaunchConfiguration({ desktop, fixture, environment }) {
  return {
    executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'),
    args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`],
    cwd: fixture,
    env: environment,
    timeout: 60_000,
  }
}
