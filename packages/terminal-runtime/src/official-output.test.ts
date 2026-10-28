import { describe, expect, it } from 'vitest'
import { OfficialOutputReader } from './official-output.js'
describe('official narrative extraction', () => {
  it('handles fragmented records, excludes tools/reasoning, deduplicates completed assistant items and validates usage', () => {
    const reader = new OfficialOutputReader('codex')
    expect(reader.read('not JSON\n{"type":"item.comp', 's', 'now')).toEqual([])
    const events = reader.read('leted","item":{"id":"a","type":"agent_message","text":"Actual answer"}}\n' +
      '{"type":"item.completed","item":{"id":"a","type":"agent_message","text":"duplicate"}}\n' +
      '{"type":"item.completed","item":{"id":"tool","type":"command_execution","text":"not narrative"}}\n' +
      '{"type":"turn.completed","usage":{"input_tokens":10,"cached_input_tokens":2,"output_tokens":3,"reasoning_output_tokens":-1,"unknown":100}}\n', 's', 'now')
    expect(events).toEqual([
      { type: 'AGENT_MESSAGE', sessionId: 's', vendor: 'codex', messageId: 'a', text: 'Actual answer', occurredAt: 'now' },
      { type: 'CLI_USAGE', sessionId: 's', vendor: 'codex', source: 'CODEX_TURN_COMPLETED', tokens: { input_tokens: 10, cached_input_tokens: 2, output_tokens: 3 }, occurredAt: 'now' },
    ])
  })
  it('accepts Claude assistant text content only, excludes thinking/tool/result summaries', () => {
    const reader = new OfficialOutputReader('claude')
    const values = reader.read(JSON.stringify({ type: 'assistant', message: { id: 'm1', content: [{ type: 'text', text: 'Narrative' }, { type: 'thinking', thinking: 'private reasoning' }, { type: 'tool_use', name: 'shell' }] } }) + '\n' + JSON.stringify({ type: 'result', result: 'Do not infer a second response' }) + '\n', 's', 'now')
    expect(values).toHaveLength(1); expect(values[0]).toMatchObject({ text: 'Narrative', vendor: 'claude' })
  })

  it('accepts Claude session identity only from a valid official system init record', () => {
    const reader = new OfficialOutputReader('claude'), id = '10000000-0000-4000-8000-000000000021'
    const records = [{type:'system',subtype:'init',session_id:id},{type:'assistant',session_id:id},{type:'system',subtype:'status',session_id:id},{type:'system',subtype:'init',session_id:'not-a-uuid'}]
    expect(reader.read(records.map(record=>JSON.stringify(record)).join('\n')+'\n','s','now')).toEqual([{type:'VENDOR_SESSION',sessionId:'s',vendor:'claude',vendorSessionId:id,occurredAt:'now'}])
  })
})
