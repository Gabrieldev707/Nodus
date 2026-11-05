import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport, getDefaultEnvironment } from '@modelcontextprotocol/sdk/client/stdio.js'
import { readFile, realpath } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

/** Connect only to this packaged Nodus adapter; configuration is a reference, never a shell command. */
export async function connectNodus(configuration, { signal } = {}) {
  const root = dirname(fileURLToPath(import.meta.url)), server = configuration?.mcpServers?.nodus
  if (!server || typeof server.command !== 'string' || !Array.isArray(server.args) || server.args.length !== 5 || !server.args.every(value => typeof value === 'string') || server.args[1] !== '--home' || server.args[3] !== '--connection' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(server.args[4])) throw Error('SUPERVISOR_INVALID_MCP_CONFIGURATION')
  const equal = (a, b) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b
  const runtime = await realpath(join(root, 'node.exe')), helper = await realpath(join(root, 'server.mjs'))
  if (!equal(await realpath(resolve(server.command)), runtime) || !equal(await realpath(resolve(server.args[0])), helper)) throw Error('SUPERVISOR_UNEXPECTED_MCP_COMMAND')
  const provenance = JSON.parse(await readFile(join(root, 'PROVENANCE.json'), 'utf8'))
  for (const [file, key] of [[runtime, 'nodeSha256'], [helper, 'helperSha256'], [join(root, 'supervisor.mjs'), 'supervisorSha256']]) if (createHash('sha256').update(await readFile(file)).digest('hex') !== provenance[key]) throw Error('SUPERVISOR_MCP_BUILD_CHANGED')
  const transport = new StdioClientTransport({ command: runtime, args: server.args, env: getDefaultEnvironment(), stderr: 'pipe', maxBufferSize: 1_048_576 })
  transport.stderr?.resume()
  const client = new Client({ name: 'nodus-haiku-supervisor', version: '0.1.0' }, { capabilities: {} })
  try { await client.connect(transport, { signal, timeout: 30000 }) } catch { await transport.close().catch(() => undefined); throw Error('SUPERVISOR_MCP_CONNECT_FAILED') }
  return {
    async tools(stop) { return (await client.listTools({}, { signal: stop, timeout: 30000 })).tools },
    async call(name, args, stop) {
      const result = await client.callTool({ name, arguments: args }, undefined, { signal: stop, timeout: 30000 })
      if (result.isError) { const text = result.content?.find(item => item.type === 'text')?.text ?? ''; throw Error(/^MCP_[A-Z_]+/u.exec(text)?.[0] ?? 'SUPERVISOR_MCP_REQUEST_FAILED') }
      const text = result.content?.find(item => item.type === 'text')?.text
      if (typeof text !== 'string') throw Error('SUPERVISOR_INVALID_MCP_RESPONSE')
      return JSON.parse(text)
    },
    close: () => client.close(),
  }
}
