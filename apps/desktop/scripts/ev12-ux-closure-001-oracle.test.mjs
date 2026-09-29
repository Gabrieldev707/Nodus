import assert from 'node:assert/strict'
import test from 'node:test'

import { assessPermissionContextLayout } from './ev12-ux-closure-001-oracle.mjs'

const box = (x, y, width, height) => ({ x, y, width, height, right: x + width, bottom: y + height })
const validObservation = () => ({
  viewport: { width: 720, height: 900 },
  card: { visible: true, box: box(90, 120, 540, 540), clientWidth: 540, scrollWidth: 540 },
  requestingEntity: { visible: true, text: 'EV12 UX authority fixture' },
  permissionAction: { visible: true, text: 'Authorize controlled UX validation' },
  contextBlock: { visible: true, box: box(110, 280, 500, 220) },
  context: Object.fromEntries(['Project', 'Session', 'Node', 'Run'].map((label, index) => [label, { visible: true, text: `${label.toLowerCase()}-00000000-0000-4000-8000-000000000001`, box: box(110, 290 + index * 48, 500, 40) }])),
  expectedContext: Object.fromEntries(['Project', 'Session', 'Node', 'Run'].map(label => [label, `${label.toLowerCase()}-00000000-0000-4000-8000-000000000001`])),
  actions: {
    deny: { visible: true, enabled: true, box: box(350, 530, 120, 36) },
    allow: { visible: true, enabled: true, box: box(480, 530, 120, 36) },
  },
})

test('accepts a complete narrow pending-request layout with visible context and usable actions', () => {
  assert.deepEqual(assessPermissionContextLayout(validObservation()), { pass: true, failures: [] })
})

test('rejects each missing requesting-context label', () => {
  for (const label of ['Project', 'Session', 'Node', 'Run']) {
    const observation = validObservation()
    observation.context[label].visible = false
    assert.deepEqual(assessPermissionContextLayout(observation), { pass: false, failures: [`CONTEXT_${label.toUpperCase()}_NOT_VISIBLE`] })
  }
})

test('rejects hidden requesting entity, permission action, Allow, and Deny', () => {
  const observation = validObservation()
  observation.requestingEntity.visible = false
  observation.permissionAction.visible = false
  observation.actions.allow.visible = false
  observation.actions.deny.visible = false
  assert.deepEqual(assessPermissionContextLayout(observation), {
    pass: false,
    failures: ['REQUESTING_ENTITY_NOT_VISIBLE', 'PERMISSION_ACTION_NOT_VISIBLE', 'DENY_NOT_USABLE', 'ALLOW_NOT_USABLE'],
  })
})

test('rejects horizontal overflow, clipping, and context/action overlap', () => {
  const observation = validObservation()
  observation.card.scrollWidth = 600
  observation.context.Run.box = box(110, 470, 560, 40)
  observation.actions.deny.box = box(350, 490, 120, 36)
  assert.deepEqual(assessPermissionContextLayout(observation), {
    pass: false,
    failures: ['CARD_HORIZONTAL_OVERFLOW', 'CONTEXT_RUN_CLIPPED', 'CONTEXT_ACTION_OVERLAP'],
  })
})

test('rejects context from a different permission request', () => {
  const observation = validObservation()
  observation.context.Session.text = 'session-from-another-request'
  assert.deepEqual(assessPermissionContextLayout(observation), {
    pass: false,
    failures: ['CONTEXT_SESSION_WRONG_REQUEST'],
  })
})

test('rejects permission actions clipped outside their request card', () => {
  const observation = validObservation()
  observation.actions.allow.box = box(620, 530, 120, 36)
  assert.deepEqual(assessPermissionContextLayout(observation), {
    pass: false,
    failures: ['ALLOW_CLIPPED'],
  })
})
