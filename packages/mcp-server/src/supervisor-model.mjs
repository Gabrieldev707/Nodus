/* global AbortSignal */
const endpoint = 'https://openrouter.ai/api/v1/chat/completions'
const prices = {
  'anthropic/claude-haiku-5.5': { prompt: .2, completion: 1 },
  'nvidia/nemotron-3.5-super-vl:free': { prompt: 0, completion: 0 },
}

async function jsonResponse(response) {
  if (!response.ok) throw Error(`SUPERVISOR_HTTP_${response.status}`)
  if (!response.body) throw Error('SUPERVISOR_EMPTY_RESPONSE')
  const chunks = [], reader = response.body.getReader(); let size = 0
  try { for (;;) { const item = await reader.read(); if (item.done) break; size += item.value.length; if (size > 4_000_000) { await reader.cancel(); throw Error('SUPERVISOR_RESPONSE_TOO_LARGE') }; chunks.push(item.value) } }
  finally { reader.releaseLock() }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

/** No model fallback and no credential access until the public catalog passes the price check. */
export async function createSupervisorModel({ model = 'anthropic/claude-haiku-5.5', credential, fetch: network = fetch, signal }) {
  if (!Object.hasOwn(prices, model)) throw Error('SUPERVISOR_MODEL_NOT_ALLOWED')
  const cap = prices[model]
  const catalog = await jsonResponse(await network('https://openrouter.ai/api/v1/models', { redirect: 'error', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20000)]) : AbortSignal.timeout(20000) }))
  const entry = catalog.data?.find(entry => entry.id === model)
  if (!entry?.supported_parameters?.includes('tools')) throw Error('SUPERVISOR_MODEL_TOOLS_UNAVAILABLE')
  for (const key of ['prompt', 'completion']) {
    const raw = entry.pricing?.[key], price = (typeof raw === 'string' && raw.trim() || typeof raw === 'number') ? Number(raw) : NaN
    if (!Number.isFinite(price) || price < 0 || price * 1_000_000 > cap[key]) throw Error('SUPERVISOR_PRICE_CHANGED')
  }
  if (!cap.prompt && Object.values(entry.pricing).some(value => !Number.isFinite(Number(value)) || Number(value) !== 0)) throw Error('SUPERVISOR_PRICE_CHANGED')
  const body = (messages, tools) => JSON.stringify({ model, messages, ...(tools.length ? { tools, tool_choice: 'auto' } : {}), ...(entry.supported_parameters.includes('parallel_tool_calls') ? { parallel_tool_calls: false } : {}), stream: false, max_tokens: 1800, reasoning: { enabled: false, exclude: true }, provider: { allow_fallbacks: false, require_parameters: true, max_price: { ...cap, request: 0, image: 0 } } })
  return {
    id: model,
    estimate(messages, tools) {
      const bytes = Buffer.byteLength(body(messages, tools), 'utf8')
      if (bytes > 40000) throw Error('SUPERVISOR_CONTEXT_TOO_LARGE')
      const value = ((bytes + 2048) * cap.prompt + 1800 * cap.completion) / 1_000_000
      if (value > .01) throw Error('SUPERVISOR_REQUEST_ESTIMATE_TOO_HIGH')
      return value
    },
    async complete(messages, tools, runSignal) {
      const secret = credential()
      if (typeof secret !== 'string' || !/^sk-or-v1-[a-f0-9]{64}$/u.test(secret)) throw Error('SUPERVISOR_CREDENTIAL_UNAVAILABLE')
      const stop = runSignal ? AbortSignal.any([runSignal, AbortSignal.timeout(45000)]) : AbortSignal.timeout(45000)
      const response = await jsonResponse(await network(endpoint, { method: 'POST', redirect: 'error', signal: stop, headers: { authorization: `Bearer ${secret}`, 'content-type': 'application/json' }, body: body(messages, tools) }))
      // Redact a coincidentally echoed secret before it reaches either MCP or the local run record.
      const message = JSON.parse(JSON.stringify(response.choices?.[0]?.message ?? {}).replaceAll(secret, '[REDACTED]'))
      return { message, truncated: response.choices?.[0]?.finish_reason === 'length', costUsd: response.usage?.cost, usage: { promptTokens: response.usage?.prompt_tokens ?? null, completionTokens: response.usage?.completion_tokens ?? null } }
    },
  }
}
