import type { AdapterCapabilities, RunExecutionInput } from './execution-adapter.js'
import { access } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { locateProviderShim, ProviderCliAdapter, type ProviderCliAdapterOptions } from './provider-cli-adapter.js'

async function resolveGeminiLaunch() {
  if (process.platform !== 'win32') return { file: 'gemini', argsPrefix: [] }
  const shim = await locateProviderShim('gemini')
  const executable = join(dirname(shim), 'node.exe')
  const entrypoint = join(dirname(shim), 'node_modules', '@google', 'gemini-cli', 'bundle', 'gemini.js')
  await Promise.all([access(executable), access(entrypoint)])
  return { file: executable, argsPrefix: [entrypoint] }
}

export class GeminiAdapter extends ProviderCliAdapter {
  constructor(options: ProviderCliAdapterOptions = {}) { super('gemini', { ...options, resolveLaunch: options.resolveLaunch ?? resolveGeminiLaunch }) }
  getCapabilities(): AdapterCapabilities { return { adapterId: this.id, label: 'Gemini CLI', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: ['sandbox'], permissionModes: ['default', 'auto_edit', 'plan'], supportsResume: false, supportsInteractiveInput: false, supportsModelSelection: true } }
  protected args(input: RunExecutionInput, prompt: string) {
    const config = input.config
    if (config?.reasoningMode) throw new Error('Gemini adapter does not expose reasoning selection in this contract')
    if (config?.sandboxMode && config.sandboxMode !== 'sandbox') throw new Error(`Unsupported Gemini sandbox: ${config.sandboxMode}`)
    if (config?.permissionMode && !this.getCapabilities().permissionModes.includes(config.permissionMode)) throw new Error(`Unsupported Gemini permission mode: ${config.permissionMode}`)
    return ['--prompt', prompt, '--output-format', 'stream-json', ...(config?.model ? ['--model', config.model] : []), ...(config?.sandboxMode ? ['--sandbox'] : []), ...(config?.permissionMode ? ['--approval-mode', config.permissionMode] : [])]
  }
}
