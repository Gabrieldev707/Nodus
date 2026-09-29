export function subscribePermissionRefresh(refresh: () => void, subscribe: (listener: () => void) => () => void): () => void {
  const unsubscribe = subscribe(refresh)
  refresh()
  const timer = setInterval(refresh, 400)
  return () => { unsubscribe(); clearInterval(timer) }
}
