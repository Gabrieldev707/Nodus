import { reviewedPermissionAction, type PermissionCapability, type PermissionRequest, type ResolvePermissionInput } from '@nodus/domain'

interface PermissionPort {
  snapshot(projectId: string): Promise<{ readonly pending: readonly PermissionRequest[] }>
  resolve(input: ResolvePermissionInput): Promise<unknown>
}
interface ExpectedPermission { readonly projectId: string; readonly resource: string; readonly capability: PermissionCapability; readonly action: string }

export const structuredRunApproval = (projectId: string, executorId: string, previewId: string): ExpectedPermission => ({
  projectId, resource: `executor:${executorId}`, capability: executorId === 'shell' ? 'PROCESS_START' : 'EXTERNAL_INTEGRATION_ACTION',
  action: reviewedPermissionAction(`Execute structured Run with ${executorId}`, previewId),
})
export const interactiveApproval = (projectId: string, agentId: string, approvalId: string): ExpectedPermission[] => [
  { projectId, resource: `agent-terminal:${agentId}`, capability: 'PROCESS_START', action: reviewedPermissionAction('Start interactive CLI process', approvalId) },
  { projectId, resource: `agent-terminal:${agentId}`, capability: 'EXTERNAL_INTEGRATION_ACTION', action: reviewedPermissionAction('Open interactive agent CLI', approvalId) },
]

/** Grant each exact reviewed operation once, never an older or concurrent request. */
export async function withReviewedApproval<T>(port: PermissionPort, expected: readonly ExpectedPermission[], start: () => Promise<T>, pause = () => new Promise<void>(resolve => setTimeout(resolve, 150))): Promise<T> {
  let settled = false
  const running = start().finally(() => { settled = true })
  void running.catch(() => undefined)
  const remaining = [...expected]
  try {
    for (let attempt = 0; attempt < 40 && !settled && remaining.length; attempt++) {
      const pending = (await port.snapshot(expected[0]!.projectId)).pending
      for (let index = remaining.length - 1; index >= 0; index--) {
        const target = remaining[index]!
        const request = pending.find(item => item.status === 'PENDING' && item.projectId === target.projectId && item.resource === target.resource && item.capability === target.capability && item.action === target.action)
        if (!request) continue
        remaining.splice(index, 1)
        await port.resolve({ requestId: request.id, decision: 'ALLOW', persistScope: null })
      }
      if (!settled && remaining.length) await pause()
    }
  } catch {
    // A manual decision may have won the race; other prompts stay manual.
  }
  return running
}
