import type { AdapterCapabilities, RunExecutionInput } from './execution-adapter.js'
import { access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { locateProviderShim, ProviderCliAdapter, type ProviderCliAdapterOptions } from './provider-cli-adapter.js'

async function resolveClaudeLaunch() {
  if (process.platform !== 'win32') return { file: 'claude', argsPrefix: [] }
  try {
    const located = await promisify(execFile)('where.exe', ['claude.exe'], { encoding: 'utf8', windowsHide: true, timeout: 5_000 })
    const native = located.stdout.split(/\r?\n/u).find(Boolean)
    if (native) return { file: native, argsPrefix: [] }
  } catch { /* Legacy npm distribution remains a fallback. */ }
  const shim = await locateProviderShim('claude')
  const executable = join(dirname(shim), 'node_modules', '@anthropic-ai', 'claude-code', 'bin', 'claude.exe')
  await access(executable)
  return { file: executable, argsPrefix: [] }
}

export class ClaudeAdapter extends ProviderCliAdapter {
  constructor(options: ProviderCliAdapterOptions = {}) { super('claude', { ...options, resolveLaunch: options.resolveLaunch ?? resolveClaudeLaunch }) }
  getCapabilities(): AdapterCapabilities { return { adapterId: this.id, label: 'Claude Code', adapterVersion: '1', models: [], reasoningOptions: ['low', 'medium', 'high', 'xhigh', 'max'], sandboxModes: ['read-only', 'workspace-write'], permissionModes: [], supportsResume: true, supportsInteractiveInput: false, supportsModelSelection: true } }
  protected args(input: RunExecutionInput, prompt: string) {
    if(input.resumeSessionId&&!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(input.resumeSessionId))throw Error('Official Claude resume requires an observed UUID')
    const config = input.config
    if (config?.permissionMode) throw new Error('Claude approvals are CLI managed in this contract')
    if (config?.sandboxMode && !this.getCapabilities().sandboxModes.includes(config.sandboxMode)) throw new Error(`Unsupported Claude sandbox: ${config.sandboxMode}`)
    if (config?.reasoningMode && !this.getCapabilities().reasoningOptions.includes(config.reasoningMode)) throw new Error(`Unsupported Claude reasoning mode: ${config.reasoningMode}`)
    // A print-mode run cannot ask for approval, so the reviewed sandbox is applied up front:
    // workspace-write accepts file edits in the project; shell commands still need the CLI's own approval.
    const sandbox = config?.sandboxMode ?? input.effectiveSandbox
    // --add-dir is variadic, so it is followed by another option rather than by the prompt; it lets Claude read the Nodus context file.
    const permissions = sandbox === 'read-only'
      ? ['--permission-mode', 'plan', '--safe-mode', '--strict-mcp-config', '--tools', 'Read,Glob,Grep']
      : sandbox === 'workspace-write' ? ['--permission-mode', 'acceptEdits'] : []
    return ['--print', '--add-dir', dirname(input.contextPath), '--output-format', 'stream-json', '--verbose', ...permissions, ...(input.resumeSessionId?['--resume',input.resumeSessionId]:[]), ...(config?.model ? ['--model', config.model] : []), ...(config?.reasoningMode ? ['--effort', config.reasoningMode] : []), prompt]
  }
}
