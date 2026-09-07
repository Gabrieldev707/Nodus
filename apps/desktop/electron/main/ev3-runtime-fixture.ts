import { win32 } from 'node:path'
import type { CoreApplication } from '@nodus/core'
export function validateEv3RuntimeFixture(packaged: boolean, cwd: string, temp: string, nodeExe: string): void {
  const relative = win32.relative(win32.resolve(temp), win32.resolve(cwd))
  if (packaged || !relative || relative.startsWith('..') || win32.isAbsolute(relative) || !win32.basename(cwd).startsWith('nodus-ev3-') || !/^[a-z]:\\/i.test(nodeExe) || win32.basename(nodeExe).toLowerCase() !== 'node.exe') throw new Error('EV3 runtime fixture requires unpackaged local synthetic temp workspace')
}
/** Test-only startup seam, never exposed to preload and never starts without explicit flags. */
export function startEv3RuntimeFixture(core: CoreApplication, packaged: boolean, cwd: string, temp: string, nodeExe: string) {
  validateEv3RuntimeFixture(packaged, cwd, temp, nodeExe)
  const project = core.projectService.list().find(project => win32.resolve(project.workspacePath) === win32.resolve(cwd))
  if (!project) throw new Error('Synthetic EV3 fixture project missing')
  const node = core.canvasService.snapshot(project.id).nodes.find(node => node.type === 'TERMINAL')
  if (!node) throw new Error('Synthetic EV3 fixture Terminal node missing')
  return core.terminals.spawn({ projectId: project.id, nodeId: node.id, cwd }, { file: nodeExe, args: ['-e', "let n=0;const timer=setInterval(()=>console.log('NODUS_EV3_PTY_TICK '+(++n)),20);setTimeout(()=>{clearInterval(timer);process.exit(0)},90000)"] })
}
