import { createRoot } from 'react-dom/client'

import '../../src/styles.css'
import '../../src/navigation/navigation.css'
import '../../src/permissions/permissions.css'
import { PermissionCenter } from '../../src/permissions/PermissionCenter.js'

export const requestContext = Object.freeze({
  projectId: '10000000-0000-4000-8000-000000000001',
  workSessionId: '20000000-0000-4000-8000-000000000002',
  nodeId: '30000000-0000-4000-8000-000000000003',
  runId: '40000000-0000-4000-8000-000000000004',
})

const pendingRequest = Object.freeze({
  id: '50000000-0000-4000-8000-000000000005',
  ...requestContext,
  sessionId: '60000000-0000-4000-8000-000000000006',
  capability: 'EXTERNAL_INTEGRATION_ACTION' as const,
  resource: 'fixture:ev12-ux-closure-001',
  action: 'Authorize controlled UX validation',
  reason: 'Confirm requesting context remains visible before authority is granted',
  intentKey: 'EV12_UX_CLOSURE_001',
  status: 'PENDING' as const,
  decisionScope: null,
  resolvedByRuleId: null,
  createdAt: '2026-09-23T00:00:00.000Z',
  resolvedAt: null,
})

Object.defineProperty(window, 'nodus', {
  configurable: true,
  value: {
    permissions: {
      snapshot: async () => ({ pending: [pendingRequest], recent: [], rules: [] }),
      resolve: async () => pendingRequest,
      saveRule: async () => { throw new Error('Not available in deterministic renderer evidence') },
      removeRule: async () => false,
    },
    notifications: { onChanged: () => () => undefined },
  },
})

document.documentElement.dataset.theme = 'graphite'
createRoot(document.getElementById('root')!).render(<PermissionCenter projectId={requestContext.projectId} onClose={() => undefined} />)
