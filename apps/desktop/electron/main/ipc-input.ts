/** No-argument capabilities must never reinterpret renderer-supplied data. */
export function requireNoIpcInput(input: unknown): void {
  if (input !== undefined) throw new Error('IPC input is not accepted for this operation')
}
