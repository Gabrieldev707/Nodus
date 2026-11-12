import type { RunExecutionEvent } from './execution-adapter.js'

/** Parses only documented structured assistant message events, never terminal prose/tool/reasoning output. */
export class OfficialOutputReader {
  private buffer = ''
  private readonly ids = new Set<string>()
  constructor(private readonly vendor: 'codex' | 'claude') {}
  read(data: string, sessionId: string, occurredAt: string): RunExecutionEvent[] {
    this.buffer += data
    const lines = this.buffer.split('\n')
    this.buffer = lines.pop() ?? ''
    if (this.buffer.length > 2_000_000) this.buffer = ''
    const events: RunExecutionEvent[] = []
    for (const line of lines) {
      if (line.length > 2_000_000) continue
      let raw: unknown
      try { raw = JSON.parse(line) } catch { continue }
      if (!raw || typeof raw !== 'object') continue
      const value = raw as Record<string, unknown>
      if(this.vendor==='claude'&&value['type']==='system'&&value['subtype']==='init'&&typeof value['session_id']==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(value['session_id']))events.push({type:'VENDOR_SESSION',sessionId,vendor:'claude',vendorSessionId:value['session_id'],occurredAt})
      let messageId: unknown, text: unknown
      if (this.vendor === 'codex' && value['type'] === 'item.completed') {
        const item = value['item'] as Record<string, unknown> | undefined
        if (item?.['type'] === 'agent_message') { messageId = item['id']; text = item['text'] }
      } else if (this.vendor === 'claude' && value['type'] === 'assistant') {
        const message = value['message'] as Record<string, unknown> | undefined
        if (Array.isArray(message?.['content'])) { messageId = message['id']; text = message['content'].filter(item => item && typeof item === 'object' && item.type === 'text' && typeof item.text === 'string').map(item => item.text).join('\n') }
      }
      if (typeof messageId === 'string' && messageId.length > 0 && messageId.length <= 512 && typeof text === 'string' && text.length > 0 && !this.ids.has(messageId) && this.ids.size < 10000) {
        this.ids.add(messageId); events.push({ type: 'AGENT_MESSAGE', sessionId, vendor: this.vendor, messageId, text, occurredAt })
      }
      // A print-mode run cannot ask for approval; the final result lists what the CLI refused, so a blocked Run is not reported as plain success.
      if (this.vendor === 'claude' && value['type'] === 'result' && Array.isArray(value['permission_denials']) && value['permission_denials'].length) {
        const tools = value['permission_denials'].flatMap(item => item && typeof item === 'object' && typeof item.tool_name === 'string' ? [item.tool_name.slice(0, 64)] : []).slice(0, 100)
        events.push({ type: 'PERMISSION_DENIED', sessionId, vendor: 'claude', tools, occurredAt })
      }
      if (this.vendor === 'codex' && value['type'] === 'turn.completed' && value['usage'] && typeof value['usage'] === 'object') {
        const allowed = ['input_tokens', 'cached_input_tokens', 'cache_write_tokens', 'output_tokens', 'reasoning_output_tokens']
        const usage = Object.fromEntries(Object.entries(value['usage']).filter(([key, count]) => allowed.includes(key) && typeof count === 'number' && Number.isSafeInteger(count) && count >= 0)) as Record<string, number>
        if (Object.keys(usage).length) events.push({ type: 'CLI_USAGE', sessionId, vendor: this.vendor, source: 'CODEX_TURN_COMPLETED', tokens: usage, occurredAt })
      }
    }
    return events
  }
}
