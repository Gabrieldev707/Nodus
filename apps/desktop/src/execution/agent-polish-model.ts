import type { ExecutionContract, ExecutionWorkspaceEntry } from '@nodus/domain'

export const nearTimelineBottom = (value: { scrollTop: number; scrollHeight: number; clientHeight: number }) => value.scrollHeight-value.clientHeight-value.scrollTop <= 64
export const nextTimelineTop = (saved: number | null, following: boolean, height: number, viewport: number) => following ? Math.max(0,height-viewport) : Math.min(Math.max(0,saved ?? 0),Math.max(0,height-viewport))
export const taskEnter = (event: { key: string; shiftKey: boolean; isComposing: boolean; keyCode: number }) => event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229
export function completedTransitions(before: ReadonlyMap<string,string>, entries: readonly ExecutionWorkspaceEntry[]): string[] {
  return entries.filter(v => v.kind === 'AGENT' && ['RUNNING','PREPARING'].includes(before.get(v.id) ?? '') && ['COMPLETED','FAILED','INTERRUPTED'].includes(v.status)).map(v => v.id)
}
export function permissionCopy(permissions: ExecutionContract['permissions'], pt: boolean) {
  return [
    [pt ? 'Acesso a arquivos' : 'File access', permissions.effectiveSandbox === 'read-only' ? (pt ? 'Somente leitura.' : 'Read only.') : permissions.effectiveSandbox === 'workspace-write' ? (pt ? 'Pode editar arquivos na pasta do projeto; outras pastas ficam restritas pela CLI.' : 'Can edit files in the project folder; other folders remain restricted by the CLI.') : (pt ? 'Controlado pela CLI do agente.' : 'Controlled by the agent CLI.')],
    [pt ? 'Comandos' : 'Commands', permissions.approvalPolicy === 'ask' ? (pt ? 'A CLI pode pedir sua autorização para ações restritas.' : 'The CLI may ask your approval for restricted actions.') : permissions.approvalPolicy === 'deny' ? (pt ? 'A CLI não pode pedir elevação para ações restritas; ações permitidas ainda podem executar.' : 'The CLI cannot request elevation for restricted actions; permitted actions can still execute.') : (pt ? 'Segue as escolhas salvas na CLI.' : 'Follows the choices saved in the CLI.')],
    [pt ? 'Acesso à rede' : 'Network access', pt ? 'Controlado pela CLI. Esta revisão não concede acesso adicional à rede.' : 'Controlled by the CLI. This review grants no additional network access.'],
    [pt ? 'Antes de executar' : 'Before running', pt ? 'A autorização do Nodus continua obrigatória. Uma decisão única vale apenas para esta tarefa.' : 'Nodus authorization remains required. A one-time decision applies only to this task.'],
  ] as const
}
