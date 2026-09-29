/* global process */
import { readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const evidenceDirectory = process.argv[2]
if (!evidenceDirectory) throw new Error('Usage: node normalize-ev12-gpu-intermittency.mjs <evidence-directory>')

const directory = resolve(evidenceDirectory)
const inputPath = join(directory, 'result.json')
const outputPath = join(directory, 'result-normalized.json')
const result = JSON.parse((await readFile(inputPath, 'utf8')).replace(/^\uFEFF/u, ''))

let previousEnd = null
for (const launch of result.launches) {
  const start = Date.parse(launch.startedAt)
  const end = Date.parse(launch.endedAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    throw new Error(`Invalid timestamps for launch ${launch.launch}`)
  }
  launch.durationMs = end - start
  launch.elapsedSincePriorRunMs = previousEnd === null ? null : start - previousEnd
  previousEnd = end
}

result.normalization = {
  source: 'result.json',
  fields: ['launches[].durationMs', 'launches[].elapsedSincePriorRunMs'],
  reason: 'Original Windows PowerShell instrumentation mixed local and UTC DateTime kinds during subtraction; ISO timestamps were preserved correctly.',
  productResultsChanged: false,
}

await writeFile(outputPath, `${JSON.stringify(result, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ outputPath, launches: result.launches.length })}\n`)
