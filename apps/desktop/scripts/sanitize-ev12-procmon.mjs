/* global process */
import { createReadStream } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { basename } from 'node:path'
import { createInterface } from 'node:readline'

const [input, output] = process.argv.slice(2)
if (!input || !output) throw new Error('Usage: node sanitize-ev12-procmon.mjs <trace.csv> <sanitized.json>')

function parseCsvRow(line) {
  const values = []
  let value = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const character = line[index]
    if (character === '"') {
      if (quoted && line[index + 1] === '"') { value += '"'; index += 1 }
      else quoted = !quoted
    } else if (character === ',' && !quoted) {
      values.push(value); value = ''
    } else value += character
  }
  values.push(value)
  return values
}

const replacements = [
  [process.env['LOCALAPPDATA'], '%LOCALAPPDATA%'],
  [process.env['APPDATA'], '%APPDATA%'],
  [process.env['USERPROFILE'], '%USERPROFILE%'],
  [process.env['TEMP'], '%TEMP%'],
  [process.env['TMP'], '%TMP%'],
].filter(([value]) => value).sort(([left], [right]) => right.length - left.length)

function sanitize(value) {
  let sanitized = value
  for (const [privatePath, replacement] of replacements) {
    sanitized = sanitized.replaceAll(privatePath, replacement)
  }
  return sanitized
}

function isRelevant(row) {
  const operation = row.Operation ?? ''
  const result = row.Result ?? ''
  const path = row.Path ?? ''
  return ['Process Start', 'Process Exit', 'Load Image'].includes(operation)
    || (result !== 'SUCCESS' && /\.(?:dll|exe|json|pak|dat)$/iu.test(path))
}

const relevant = []
const loadedByPid = new Map()
const missingByName = new Map()
let sourceRows = 0
let electronRows = 0
let relevantRows = 0
let headers

const lines = createInterface({ input: createReadStream(input, { encoding: 'utf8' }), crlfDelay: Infinity })
for await (const rawLine of lines) {
  if (!rawLine) continue
  if (!headers) {
    headers = parseCsvRow(rawLine.replace(/^\uFEFF/u, ''))
    continue
  }
  sourceRows += 1
  const values = parseCsvRow(rawLine)
  const row = Object.fromEntries(headers.map((header, index) => [header, values[index] ?? '']))
  if (row['Process Name']?.toLowerCase() !== 'electron.exe') continue
  electronRows += 1
  if (!isRelevant(row)) continue
  relevantRows += 1

  const sanitizedRow = Object.fromEntries(Object.entries(row).map(([key, value]) => [key, sanitize(value)]))
  relevant.push(sanitizedRow)

  const pid = row.PID ?? ''
  const name = basename(row.Path ?? '').toLowerCase()
  if (row.Operation === 'Load Image' && row.Result === 'SUCCESS' && name) {
    const loaded = loadedByPid.get(pid) ?? new Set()
    loaded.add(name)
    loadedByPid.set(pid, loaded)
  }

  if (!['NAME NOT FOUND', 'PATH NOT FOUND'].includes(row.Result) || !/\.dll$/iu.test(row.Path ?? '')) continue
  const candidate = missingByName.get(name) ?? { name, attempts: 0, paths: new Set(), pids: new Set(), byPid: new Map() }
  candidate.attempts += 1
  candidate.paths.add(sanitize(row.Path))
  candidate.pids.add(pid)
  const pidEntry = candidate.byPid.get(pid) ?? { attempts: 0, paths: new Set() }
  pidEntry.attempts += 1
  pidEntry.paths.add(sanitize(row.Path))
  candidate.byPid.set(pid, pidEntry)
  missingByName.set(name, candidate)
}

function serializeCandidate(candidate) {
  return {
    name: candidate.name,
    attempts: candidate.attempts,
    pids: [...candidate.pids].sort(),
    paths: [...candidate.paths].sort(),
  }
}

const missingDllCandidates = [...missingByName.values()].map(serializeCandidate)
  .sort((left, right) => right.attempts - left.attempts || left.name.localeCompare(right.name))
const unresolvedDllCandidates = []
for (const candidate of missingByName.values()) {
  const unresolved = { name: candidate.name, attempts: 0, pids: [], paths: new Set() }
  for (const [pid, pidEntry] of candidate.byPid) {
    if (loadedByPid.get(pid)?.has(candidate.name)) continue
    unresolved.attempts += pidEntry.attempts
    unresolved.pids.push(pid)
    for (const path of pidEntry.paths) unresolved.paths.add(path)
  }
  if (unresolved.attempts > 0) {
    unresolvedDllCandidates.push({ ...unresolved, pids: unresolved.pids.sort(), paths: [...unresolved.paths].sort() })
  }
}
unresolvedDllCandidates.sort((left, right) => right.attempts - left.attempts || left.name.localeCompare(right.name))

const result = {
  status: 'SANITIZED_ELECTRON_ONLY',
  sourceRows,
  electronRows,
  relevantRows,
  missingDllCandidates,
  unresolvedDllCandidates,
  events: relevant,
}
await writeFile(output, `${JSON.stringify(result, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ output, sourceRows, electronRows, relevantRows, missingDllCandidates, unresolvedDllCandidates }, null, 2)}\n`)
