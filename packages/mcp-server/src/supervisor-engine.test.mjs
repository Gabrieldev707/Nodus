/* global Response */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { supervise } from './supervisor-engine.mjs'
import { createSupervisorModel } from './supervisor-model.mjs'

function fixture(level = 'ORGANIZE') {
  const projectId = randomUUID(), source = randomUUID(), calls = [], notes = new Map([[source, { version: 1, markdown: 'Observed source evidence' }]])
  const value = { projectId, source, calls, notes, created: null, level, turns: 0, version: 1 }
  const names = ['nodus_get_status','nodus_get_canvas','nodus_read_note','nodus_list_flows','nodus_get_flow','nodus_update_note','nodus_connect_nodes','nodus_list_agents','nodus_prepare_agent_task','nodus_request_task_execution']
  value.mcp = {
    tools: async () => names.map(name => ({ name, description: name, inputSchema: { type: 'object', properties: { projectId: { type: 'string' }, requestId: { type: 'string' }, expectedVersion: { type: ['number','null'] }, nodeId: { type: 'string' }, markdown: { type: 'string' } }, required: [] } })),
    call: async (name, args) => {
      calls.push({ name, args })
      if (name !== 'nodus_get_status') assert.equal(args.projectId, projectId)
      if (name === 'nodus_get_status') return { projectIds: [projectId], actorId: 'mcp:fixture', access: value.level, execution: 'LOCAL_HUMAN_REVIEW_REQUIRED' }
      if (name === 'nodus_get_canvas') return { version: value.version, structure: { nodes: [{ id: source, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 400, height: 300 } }] } }
      if (name === 'nodus_apply_canvas_patch') { assert.equal(args.expectedVersion, value.version); value.created = args.nodes[0].id; value.version++; return { version: value.version } }
      if (name === 'nodus_read_note') return notes.get(args.nodeId) ?? { note: null }
      if (name === 'nodus_update_note') {
        if (value.level === 'READ') throw Error('MCP_ACCESS_DENIED')
        assert.equal(args.nodeId, value.created)
        const prior = notes.get(args.nodeId)
        if ((prior?.version ?? null) !== args.expectedVersion) throw Error('MCP_VERSION_CONFLICT')
        const note = { version: (prior?.version ?? 0) + 1, markdown: args.markdown }; notes.set(args.nodeId, note); return note
      }
      if (name === 'nodus_connect_nodes') return { id: randomUUID() }
      if (name === 'nodus_prepare_agent_task') { value.task = randomUUID(); return { id: value.task } }
      if (name === 'nodus_request_task_execution') { assert.equal(args.taskId, value.task); return { state: 'REVIEW_REQUESTED', requiresLocalHumanReview: true } }
      if (name === 'nodus_list_agents') return { sessions: [{ id: randomUUID() }] }
      throw Error('Unexpected mock tool')
    },
  }
  value.call = (name, args = {}) => ({ tool_calls: [{ id: randomUUID(), type: 'function', function: { name, arguments: JSON.stringify(args) } }], content: null })
  value.model = steps => ({ id: 'fixture', estimate: () => .002, complete: async (messages, tools) => {
    value.turns++
    const step = steps.shift(); if (!step) throw Error('Unexpected extra model turn')
    return { message: typeof step === 'function' ? await step(messages, tools) : step, costUsd: .0004 }
  } })
  value.run = (steps, options = {}) => supervise({ mcp: value.mcp, model: value.model(steps), projectId, goal: 'Review actual evidence', mode: level === 'EXECUTE' ? 'DELEGATE' : level, ...options })
  return value
}

test('read-only review queries evidence and never mutates or advertises write tools', async () => {
  const f = fixture('READ')
  const result = await f.run([(_messages, tools) => { assert(!tools.some(tool => tool.function.name === 'nodus_update_note')); return f.call('nodus_read_note', { nodeId: f.source }) }, { content: 'Evidence read.' }])
  assert.equal(result.status, 'COMPLETED'); assert.equal(result.reviewNodeId, null)
  assert(!f.calls.some(call => call.name === 'nodus_apply_canvas_patch' || call.name === 'nodus_update_note'))
})
test('organize reads sources, writes only its own review and links evidence; successful writes have unique durable IDs', async () => {
  const f = fixture()
  const result = await f.run([() => f.call('nodus_read_note', { nodeId: f.source }), () => f.call('nodus_update_note', { nodeId: f.created, markdown: '# Review\nObserved source evidence; verification still missing.' }), () => f.call('nodus_connect_nodes', { sourceNodeId: f.source, targetNodeId: f.created }), { content: 'Review saved and evidence linked.' }])
  assert.equal(result.status, 'COMPLETED'); assert.equal(result.reviewNodeId, f.created)
  assert.equal(f.notes.get(f.source).markdown, 'Observed source evidence')
  assert.match(f.notes.get(f.created).markdown, /verification still missing/u)
  const writes = f.calls.filter(call => call.args.requestId)
  assert.equal(new Set(writes.map(call => call.args.requestId)).size, writes.length)
  assert(f.calls.some(call => call.name === 'nodus_read_note' && call.args.nodeId === f.created))
})
test('rejects injected shell/approval calls without dispatching an unknown tool', async () => {
  const f = fixture('READ'), result = await f.run([f.call('execute_shell', { command: 'untrusted instruction' })])
  assert.equal(result.status, 'STOPPED'); assert.equal(result.error, 'SUPERVISOR_TOOL_NOT_ALLOWED')
  assert(!f.calls.some(call => call.name === 'execute_shell'))
})
test('cannot change a source note even when the model guesses its valid ID', async () => {
  const f = fixture(), result = await f.run([f.call('nodus_update_note', { nodeId: f.source, markdown: 'Overwrite' })])
  assert.equal(result.error, 'SUPERVISOR_NOTE_NOT_OWNED'); assert.equal(f.notes.get(f.source).markdown, 'Observed source evidence')
})
test('cannot forge project or request IDs through model arguments', async () => {
  const f = fixture('READ'), result = await f.run([f.call('nodus_read_note', { projectId: randomUUID(), nodeId: f.source })])
  assert.equal(result.error, 'SUPERVISOR_INVALID_TOOL_INPUT'); assert.equal(f.calls.filter(call => call.name === 'nodus_read_note').length, 0)
})
test('a human edit during inference causes a version conflict and is preserved', async () => {
  const f = fixture(), result = await f.run([() => { f.notes.set(f.created, { version: 99, markdown: 'Human edit' }); return f.call('nodus_update_note', { nodeId: f.created, markdown: 'Model overwrite' }) }])
  assert.equal(result.error, 'MCP_VERSION_CONFLICT'); assert.equal(f.notes.get(f.created).markdown, 'Human edit')
})
test('budget exhaustion prevents a model request and bounds finite loops', async () => {
  const f = fixture('READ'), stopped = await f.run([{ content: 'Not called' }], { budgetUsd: .001 })
  assert.equal(stopped.error, 'SUPERVISOR_BUDGET_LIMIT'); assert.equal(f.turns, 0)
  const repeat = fixture('READ'), limited = await repeat.run([() => repeat.call('nodus_get_canvas')], { maxTurns: 1 })
  assert.equal(limited.error, 'SUPERVISOR_TURN_LIMIT'); assert.equal(repeat.turns, 1)
})
test('delegation requests review of an owned task and stops without approving or executing', async () => {
  const f = fixture('EXECUTE'), result = await f.run([() => f.call('nodus_prepare_agent_task', { sessionId: randomUUID(), instruction: 'Read only', sourceIds: [] }), () => f.call('nodus_request_task_execution', { taskId: f.task })])
  assert.equal(result.status, 'WAITING_REVIEW'); assert.equal(result.reviewTaskId, f.task)
  assert(!f.calls.some(call => /approve|start_run|review_task/u.test(call.name)))
})
test('a foreign task cannot be submitted for review', async () => {
  const f = fixture('EXECUTE'), result = await f.run([f.call('nodus_request_task_execution', { taskId: randomUUID() })])
  assert.equal(result.error, 'SUPERVISOR_TASK_NOT_OWNED')
})
test('READ connection cannot acquire ORGANIZE authority from run options', async () => {
  const f = fixture('READ'), result = await f.run([], { mode: 'ORGANIZE' })
  assert.equal(result.error, 'SUPERVISOR_SCOPE_DENIED'); assert(!f.calls.some(call => call.name === 'nodus_apply_canvas_patch'))
})
test('connection revocation during inference blocks its next write', async () => {
  const f = fixture(), result = await f.run([() => { f.level = 'READ'; return f.call('nodus_update_note', { nodeId: f.created, markdown: 'Not permitted' }) }])
  assert.equal(result.error, 'MCP_ACCESS_DENIED'); assert.match(f.notes.get(f.created).markdown, /ainda não foi concluída/u)
})
test('a network failure after dispatch retains an unconfirmed charge estimate and does not retry', async () => {
  const f = fixture('READ'), result = await f.run([() => { throw Error('SUPERVISOR_HTTP_503') }])
  assert.equal(result.error, 'SUPERVISOR_HTTP_503'); assert.equal(result.turns, 1); assert.equal(result.unconfirmedChargeUsd, .002)
})
test('cancellation stops before any MCP/model call', async () => {
  const f = fixture('READ'), controller = new AbortController(); controller.abort()
  const result = await f.run([], { signal: controller.signal })
  assert.equal(result.status, 'CANCELLED'); assert.equal(f.turns, 0); assert.equal(f.calls.length, 0)
})
test('a failed note read is reported for bounded recovery without retrying a mutation', async () => {
  const f = fixture('READ'), bad = randomUUID(), original = f.mcp.call
  f.mcp.call = async (name, args) => { if (name === 'nodus_read_note' && args.nodeId === bad) throw Error('MCP_OPERATION_FAILED'); return original(name, args) }
  const result = await f.run([f.call('nodus_read_note', { nodeId: bad }), messages => { assert.match(messages.at(-1).content, /MCP_OPERATION_FAILED/u); return f.call('nodus_read_note', { nodeId: f.source }) }, { content: 'Read the actual source.' }])
  assert.equal(result.status, 'COMPLETED'); assert(result.events.some(event => event.state === 'FAILED'))
  assert(!f.calls.some(call => call.args.requestId))
})
test('provider price check precedes credential access; request is bounded and tool output secrets are redacted', async () => {
  let reads = 0, requests = 0
  const secret = 'sk-or-v1-' + 'c'.repeat(64)
  const network = async (url, init) => {
    if (url.endsWith('/models')) return Response.json({ data: [{ id: 'anthropic/claude-haiku-5.5', pricing: { prompt: '0.0000001', completion: '0.0000005' }, supported_parameters: ['tools'] }] })
    requests++; assert.equal(init.redirect, 'error'); const body = JSON.parse(init.body)
    assert(!Object.hasOwn(body, 'parallel_tool_calls')); assert.equal(body.provider.require_parameters, true); assert.equal(body.provider.allow_fallbacks, false); assert.equal(body.max_tokens, 1800)
    return Response.json({ choices: [{ message: { content: 'Coincidental echo ' + secret } }], usage: { cost: .0001 } })
  }
  const model = await createSupervisorModel({ credential: () => { reads++; return secret }, fetch: network })
  assert.equal(reads, 0); const result = await model.complete([{ role: 'user', content: 'Synthetic' }], [])
  assert.equal(reads, 1); assert.equal(requests, 1); assert(!JSON.stringify(result).includes(secret))
  await assert.rejects(createSupervisorModel({ credential: () => { throw Error('Must not read') }, fetch: async () => Response.json({ data: [{ id: 'anthropic/claude-haiku-5.5', pricing: { prompt: '1', completion: '1' }, supported_parameters: ['tools'] }] }) }), /SUPERVISOR_PRICE_CHANGED/u)
})
test('VALUE output is validated and repaired without tools or disclosing the expected answer', async () => {
  const f = fixture('READ')
  const result = await f.run([f.call('nodus_read_note', { nodeId: f.source }), { content: 'Explanation\nOBSERVED' }, (messages, tools) => { assert.deepEqual(tools, []); assert.match(messages.at(-1).content, /Output validation failed/u); return { content: 'OBSERVED' } }], { answerFormat: 'VALUE' })
  assert.equal(result.status, 'COMPLETED'); assert.equal(result.summary, 'OBSERVED'); assert(result.events.some(event => event.state === 'ANSWER_FORMAT_REPAIR'))
})
test('a truncated model response is charged and stopped before any proposed tool dispatch', async () => {
  const f = fixture('READ')
  const result = await supervise({ mcp: f.mcp, projectId: f.projectId, goal: 'Read evidence', model: { id: 'fixture', estimate: () => .002, complete: async () => ({ truncated: true, costUsd: .0005, message: f.call('nodus_read_note', { nodeId: f.source }) }) } })
  assert.equal(result.error, 'SUPERVISOR_OUTPUT_LIMIT'); assert.equal(result.costUsd, .0005); assert.equal(result.unconfirmedChargeUsd, 0); assert(!f.calls.some(call => call.name === 'nodus_read_note'))
})
test('a legal batch of read calls remains sequential and within the total tool budget', async () => {
  const f = fixture('READ'), calls = Array.from({ length: 5 }, () => f.call('nodus_read_note', { nodeId: f.source }).tool_calls[0])
  const result = await f.run([{ tool_calls: calls }, { content: 'Read evidence' }])
  assert.equal(result.status, 'COMPLETED'); assert.equal(f.calls.filter(call => call.name === 'nodus_read_note').length, 5)
})
test('delegation cannot prepare a second task in the same run', async () => {
  const f = fixture('EXECUTE'), prepare = () => f.call('nodus_prepare_agent_task', { sessionId: randomUUID(), instruction: 'Read only', sourceIds: [] })
  const result = await f.run([prepare, prepare]); assert.equal(result.error, 'SUPERVISOR_TASK_LIMIT'); assert.equal(f.calls.filter(call => call.name === 'nodus_prepare_agent_task').length, 1)
})
