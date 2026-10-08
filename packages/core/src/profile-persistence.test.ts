import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { describe, expect, it } from 'vitest'
import { defaultNavigationPreferences, localProfileSchema, navigationPreferencesSchema, PROFILE_AVATAR_MAX_BYTES } from '@nodus/domain'
import { createCoreApplication } from './application.js'

describe('durable app-owned local profile', () => {
  it('saves the full 2 MB image through the GraphQL navigation boundary, rejects overflow atomically and restores it', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'nodus-profile-api-')), 'nodus.sqlite')
    const avatar = 'data:image/png;base64,' + Buffer.alloc(PROFILE_AVATAR_MAX_BYTES).toString('base64')
    const profile = { name: 'API boundary', role: 'Reviewer', bio: 'Ação e persistência.', avatar }
    const first = createCoreApplication({ databasePath: file }); first.start()
    const submit = async (command: unknown) => {
      const response = await first.graphql.fetch('http://localhost/graphql', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ query: 'mutation($input: String!) { navigationCommand(inputJson: $input) }', variables: { input: JSON.stringify(command) } }),
      })
      return await response.json() as { data?: { navigationCommand: string }; errors?: unknown[] }
    }
    try {
      const saved = await submit({ type: 'PREFERENCES', patch: { profile } })
      expect(saved.errors).toBeUndefined()
      expect(JSON.parse(saved.data!.navigationCommand).preferences.profile).toEqual(profile)
      const oversized = await submit({ type: 'PREFERENCES', patch: { profile: { ...profile, avatar: 'data:image/png;base64,' + Buffer.alloc(PROFILE_AVATAR_MAX_BYTES + 1).toString('base64') } } })
      expect(oversized.errors?.length).toBeGreaterThan(0)
      const unbounded = await submit({ type: 'PREFERENCES', patch: { profile: { ...profile, avatar: 'x'.repeat(900001 + avatar.length) } } })
      expect(unbounded.errors?.length).toBeGreaterThan(0)
      expect(first.repositories.navigation.preferences().profile).toEqual(profile)
    } finally { await first.stop() }
    const reopened = createCoreApplication({ databasePath: file }); reopened.start()
    try { expect(reopened.repositories.navigation.preferences().profile).toEqual(profile) } finally { await reopened.stop() }
  })
  it('accepts the 2 MB boundary consistently through the profile and full-preference schemas', () => {
    const avatar = 'data:image/png;base64,' + Buffer.alloc(PROFILE_AVATAR_MAX_BYTES).toString('base64')
    const profile = { name: 'Boundary', avatar }
    expect(localProfileSchema.safeParse(profile).success).toBe(true)
    expect(navigationPreferencesSchema.safeParse({ ...defaultNavigationPreferences(), profile }).success).toBe(true)
    expect(localProfileSchema.safeParse({ ...profile, avatar: 'data:image/png;base64,' + Buffer.alloc(PROFILE_AVATAR_MAX_BYTES + 1).toString('base64') }).success).toBe(false)
    expect(localProfileSchema.safeParse({ ...profile, avatar: 'C:/external/avatar.png' }).success).toBe(false)
  })
  it('stores >250 KB as SQLite data, restores fields after restart and durably replaces the image', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'nodus-profile-')), 'nodus.sqlite')
    const firstImage = 'data:image/png;base64,' + Buffer.alloc(512000).toString('base64')
    const replacement = 'data:image/webp;base64,' + Buffer.alloc(800000).toString('base64')
    const profile = { name: 'Nodus controlled profile', role: 'Reviewer', bio: 'Ação e evidência local.', avatar: firstImage }
    const first = createCoreApplication({ databasePath: file }); first.start()
    try { first.workSessions.preferences({ profile }); expect(first.repositories.navigation.preferences().profile).toEqual(profile) } finally { await first.stop() }
    const second = createCoreApplication({ databasePath: file }); second.start()
    try {
      expect(second.repositories.navigation.preferences().profile).toEqual(profile)
      const stored = second.database.sqlite.prepare('SELECT value FROM navigation_state WHERE id=1').get() as { value: string }
      expect(JSON.parse(stored.value).profile.avatar).toBe(firstImage)
      second.workSessions.preferences({ profile: { ...profile, avatar: replacement } })
    } finally { await second.stop() }
    const third = createCoreApplication({ databasePath: file }); third.start()
    try { expect(third.repositories.navigation.preferences().profile).toEqual({ ...profile, avatar: replacement }) } finally { await third.stop() }
  })
})
