export function expectedPermissionContext(request) {
  return { Project: request.projectId, Session: request.workSessionId, Node: request.nodeId, Run: request.runId }
}

export function sanitizeNativeLaunchLog(launchLog, fixture) {
  if (!launchLog) return null
  const replaceFixture = value => typeof value === 'string' ? value.replaceAll(fixture, '<TEMP_FIXTURE>') : value
  const spec = launchLog.spec
  if (!spec) return { ...launchLog }
  const { env, ...safeSpec } = spec
  return {
    ...launchLog,
    spec: {
      ...safeSpec,
      cwd: replaceFixture(spec.cwd),
      args: spec.args?.map(replaceFixture),
      environment: { keys: Object.keys(env ?? {}).sort(), valuesPersisted: false },
    },
  }
}
