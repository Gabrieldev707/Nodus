const requiredContextLabels = ['Project', 'Session', 'Node', 'Run']

const overlaps = (left, right) => Boolean(left && right && left.x < right.right && left.right > right.x && left.y < right.bottom && left.bottom > right.y)
const inside = (outer, inner) => Boolean(outer && inner && inner.x >= outer.x - 1 && inner.right <= outer.right + 1 && inner.y >= outer.y - 1 && inner.bottom <= outer.bottom + 1)

export function assessPermissionContextLayout(observation) {
  const failures = []
  if (!observation.requestingEntity?.visible || !observation.requestingEntity.text?.trim()) failures.push('REQUESTING_ENTITY_NOT_VISIBLE')
  if (!observation.permissionAction?.visible || !observation.permissionAction.text?.trim()) failures.push('PERMISSION_ACTION_NOT_VISIBLE')

  for (const label of requiredContextLabels) {
    const row = observation.context?.[label]
    if (!row?.visible || !row.text?.trim()) failures.push(`CONTEXT_${label.toUpperCase()}_NOT_VISIBLE`)
    else if (observation.expectedContext?.[label] !== undefined && row.text !== observation.expectedContext[label]) failures.push(`CONTEXT_${label.toUpperCase()}_WRONG_REQUEST`)
  }

  if (!observation.actions?.deny?.visible || !observation.actions.deny.enabled) failures.push('DENY_NOT_USABLE')
  if (!observation.actions?.allow?.visible || !observation.actions.allow.enabled) failures.push('ALLOW_NOT_USABLE')
  if (observation.actions?.deny?.visible && !inside(observation.card?.box, observation.actions.deny.box)) failures.push('DENY_CLIPPED')
  if (observation.actions?.allow?.visible && !inside(observation.card?.box, observation.actions.allow.box)) failures.push('ALLOW_CLIPPED')
  if (observation.card?.scrollWidth > observation.card?.clientWidth + 1) failures.push('CARD_HORIZONTAL_OVERFLOW')

  for (const label of requiredContextLabels) {
    const row = observation.context?.[label]
    if (row?.visible && !inside(observation.card?.box, row.box)) failures.push(`CONTEXT_${label.toUpperCase()}_CLIPPED`)
  }

  if (overlaps(observation.contextBlock?.box, observation.actions?.deny?.box) || overlaps(observation.contextBlock?.box, observation.actions?.allow?.box)) failures.push('CONTEXT_ACTION_OVERLAP')
  return { pass: failures.length === 0, failures }
}
