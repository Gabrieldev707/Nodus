/// <reference lib="dom" />

/** Grants are exact origins, not suffixes, globs, personal browser state, or OS capabilities. */
export function normalizeBrowserOrigin(value: string): string {
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname || url.username || url.password) {
    throw new Error('Browser URLs must use HTTP(S) without credentials')
  }
  return url.origin
}

export function isAllowedBrowserUrl(value: string, allowedOrigins: readonly string[]): boolean {
  try { return allowedOrigins.includes(normalizeBrowserOrigin(value)) }
  catch { return false }
}
