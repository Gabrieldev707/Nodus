/* global console, URL */
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

import { EV12_FIXTURE_VERSION, canonicalFixtureBytes, canonicalMaterializationSha256, createCanonicalFixture } from './ev12-performance-fixture.mjs'

const artifactUrl = new URL('../fixtures/ev12-performance-v1.json', import.meta.url)
const manifestUrl = new URL('../fixtures/ev12-performance-v1.sha256.json', import.meta.url)
const artifact = canonicalFixtureBytes(createCanonicalFixture())
const sha256 = createHash('sha256').update(artifact).digest('hex')
await mkdir(dirname(fileURLToPath(artifactUrl)), { recursive: true })
await writeFile(artifactUrl, artifact)
await writeFile(manifestUrl, `${JSON.stringify({
  fixtureVersion: EV12_FIXTURE_VERSION,
  algorithm: 'sha256',
  sha256,
  materializations: {
    clean: canonicalMaterializationSha256(sha256, 'clean'),
    recovery: canonicalMaterializationSha256(sha256, 'recovery'),
  },
}, null, 2)}\n`, 'utf8')
console.log(JSON.stringify({ fixtureVersion: EV12_FIXTURE_VERSION, sha256, bytes: artifact.length }))
