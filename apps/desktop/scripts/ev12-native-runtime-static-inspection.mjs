/* global process */
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { access, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

async function command(command, args) {
  try {
    const result = await execFileAsync(command, args, { encoding: 'utf8', windowsHide: true, maxBuffer: 8_000_000 })
    return { available: true, exitCode: 0, stdout: result.stdout.trim(), stderr: result.stderr.trim() }
  } catch (error) {
    return { available: error?.code !== 'ENOENT', exitCode: Number.isInteger(error?.code) ? error.code : null, stdout: error?.stdout?.trim?.() ?? '', stderr: error?.stderr?.trim?.() ?? String(error) }
  }
}

async function exists(path) {
  try { await access(path); return true } catch { return false }
}

async function sha256File(path) {
  const bytes = await readFile(path)
  return { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
}

async function findFiles(path, predicate) {
  const output = []
  for (const entry of await readdir(path, { withFileTypes: true })) {
    const target = join(path, entry.name)
    if (entry.isDirectory()) output.push(...await findFiles(target, predicate))
    else if (predicate(target)) output.push(target)
  }
  return output
}

function parseJsonOr(value, fallback) {
  try { return JSON.parse(value) } catch { return fallback }
}

export function classifyStaticInspection({ executablePresent, payloadMissing, signatureStatus }) {
  const hardFailures = []
  if (!executablePresent) hardFailures.push('ELECTRON_EXECUTABLE_MISSING')
  for (const path of payloadMissing) hardFailures.push(`ELECTRON_PAYLOAD_MISSING:${path}`)
  if (signatureStatus === 'HashMismatch') hardFailures.push('ELECTRON_SIGNATURE_HASH_MISMATCH')
  return { hardRuntimeFailureProven: hardFailures.length > 0, hardFailures, missingComponent: hardFailures.length ? hardFailures[0] : 'UNPROVEN' }
}

export async function collectStaticRuntimeInspection({ outputFile } = {}) {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const electronRoot = join(desktop, 'node_modules', 'electron', 'dist')
  const executable = join(electronRoot, 'electron.exe')
  const requiredPayload = ['electron.exe', 'chrome_100_percent.pak', 'chrome_200_percent.pak', 'icudtl.dat', 'resources.pak', 'snapshot_blob.bin', 'v8_context_snapshot.bin'].map(name => join(electronRoot, name))
  const payload = await Promise.all(requiredPayload.map(async path => ({ path: relative(root, path).replaceAll('\\', '/'), present: await exists(path), ...(await exists(path) ? await sha256File(path) : {}) })))
  const signature = await command('powershell.exe', ['-NoProfile', '-Command', `$s=Get-AuthenticodeSignature -LiteralPath '${executable.replaceAll("'", "''")}';[pscustomobject]@{Status=[string]$s.Status;StatusMessage=$s.StatusMessage;SignerSubject=$s.SignerCertificate.Subject;SignerThumbprint=$s.SignerCertificate.Thumbprint}|ConvertTo-Json -Compress`])
  const signatureValue = parseJsonOr(signature.stdout, { parseError: signature.stdout || signature.stderr })
  const diagnosticTools = await command('powershell.exe', ['-NoProfile', '-Command', `Get-Command dumpbin,objdump,Dependencies,DependenciesGui,sxstrace -ErrorAction SilentlyContinue|Select-Object Name,Source,CommandType|ConvertTo-Json -Compress`])
  const systemDependencies = []
  for (const name of ['vcruntime140.dll', 'vcruntime140_1.dll', 'msvcp140.dll', 'D3DCompiler_47.dll', 'dxgi.dll', 'd3d11.dll']) {
    const resolved = await command('where.exe', [name])
    systemDependencies.push({ dependency: name, expectedResolution: 'Windows loader search path; exact Electron import requirement not proven by available static tools', actualResolution: resolved.stdout ? resolved.stdout.split(/\r?\n/u) : [], status: resolved.exitCode === 0 ? 'AVAILABLE_ON_SEARCH_PATH' : 'NOT_RESOLVED_BY_WHERE' })
  }
  const addons = []
  for (const path of await findFiles(join(desktop, 'node_modules'), value => value.endsWith('.node'))) {
    const info = await stat(path)
    addons.push({ path: relative(root, path).replaceAll('\\', '/'), bytes: info.size, ...(await sha256File(path)) })
  }
  const eventScript = `$start=[datetime]'2026-09-13T00:00:00Z';$providers=@('Application Error','Windows Error Reporting','SideBySide');$rows=@();foreach($provider in $providers){try{$rows+=Get-WinEvent -FilterHashtable @{LogName='Application';ProviderName=$provider;StartTime=$start} -MaxEvents 500 -ErrorAction Stop}catch{}};$rows|Where-Object{$_.Message -match 'electron|0xc0000135|STATUS_DLL_NOT_FOUND|1073741515'}|Select-Object TimeCreated,ProviderName,Id,LevelDisplayName,Message|ConvertTo-Json -Depth 4 -Compress`
  const windowsEvents = await command('powershell.exe', ['-NoProfile', '-Command', eventScript])
  const parsedWindowsEvents = parseJsonOr(windowsEvents.stdout || '[]', { parseError: windowsEvents.stdout || windowsEvents.stderr })
  const windowsEventEvidence = Array.isArray(parsedWindowsEvents) ? parsedWindowsEvents : [parsedWindowsEvents]
  const classification = classifyStaticInspection({ executablePresent: await exists(executable), payloadMissing: payload.filter(item => !item.present).map(item => item.path), signatureStatus: signatureValue?.Status })
  const result = {
    createdAt: new Date().toISOString(),
    readOnly: true,
    electron: { executable, present: await exists(executable), ...(await exists(executable) ? await sha256File(executable) : {}), signature: signatureValue },
    payload,
    importInspection: { availableTools: diagnosticTools, conclusion: 'No installed static import enumerator was available; no exact missing module is inferred.' },
    dependencyAvailability: systemDependencies,
    nativeAddons: addons,
    windowsEventEvidence: { query: eventScript, result: windowsEvents, matchingEvents: windowsEventEvidence },
    ...classification,
    prohibitedActionsPerformed: [],
  }
  if (outputFile) {
    await mkdir(dirname(outputFile), { recursive: true })
    await writeFile(outputFile, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  }
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const outputFile = process.argv[2] ?? join(root, 'docs', 'evidence', 'ev12', 'native-runtime-stability', 'static-runtime-inspection.json')
  const result = await collectStaticRuntimeInspection({ outputFile })
  process.stdout.write(`${JSON.stringify({ outputFile, hardRuntimeFailureProven: result.hardRuntimeFailureProven, missingComponent: result.missingComponent, matchingWindowsEvents: result.windowsEventEvidence.matchingEvents.length })}\n`)
}
