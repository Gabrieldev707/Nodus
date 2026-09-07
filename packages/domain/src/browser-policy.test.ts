import { describe, expect, it } from 'vitest'

import { isAllowedBrowserUrl, normalizeBrowserOrigin } from './browser-policy.js'
import { createBrowserSessionInputSchema } from './schemas.js'

describe('isolated Browser origin policy', () => {
  it('allows only an explicitly granted exact web origin including its port', () => {
    const allowed = ['http://localhost:4317', 'https://example.test']
    expect(isAllowedBrowserUrl('http://localhost:4317/context?q=1', allowed)).toBe(true)
    expect(isAllowedBrowserUrl('https://example.test/a', allowed)).toBe(true)
    for (const url of ['http://localhost:4318', 'http://127.0.0.1:4317', 'https://sub.example.test', 'https://example.test.evil.test', 'https://example.test@evil.test', 'https://user:secret@example.test']) {
      expect(isAllowedBrowserUrl(url, allowed)).toBe(false)
    }
  })

  it('rejects non-web schemes, credentials and malformed input', () => {
    for (const url of ['file:///C:/secret', 'javascript:alert(1)', 'data:text/html,hello', 'about:blank', 'not a URL', 'https://user@example.test']) {
      expect(() => normalizeBrowserOrigin(url)).toThrow()
      expect(isAllowedBrowserUrl(url, ['https://example.test'])).toBe(false)
    }
    expect(normalizeBrowserOrigin('HTTPS://EXAMPLE.TEST:443/path')).toBe('https://example.test')
  })

  it('requires the initial URL to be covered by an explicit origin grant', () => {
    const value = {
      projectId: '10000000-0000-4000-8000-000000000001',
      nodeId: '10000000-0000-4000-8000-000000000002',
      url: 'http://localhost:4317/page', allowedOrigins: ['http://localhost:4317'],
    }
    expect(createBrowserSessionInputSchema.safeParse(value).success).toBe(true)
    expect(createBrowserSessionInputSchema.safeParse({ ...value, allowedOrigins: [] }).success).toBe(false)
    expect(createBrowserSessionInputSchema.safeParse({ ...value, allowedOrigins: ['https://example.test'] }).success).toBe(false)
    expect(createBrowserSessionInputSchema.safeParse({ ...value, allowedOrigins: ['http://localhost:4317/path'] }).success).toBe(false)
    for (const origin of ['file:///private', 'https://user:secret@example.test', '*', 'bad']) {
      expect(createBrowserSessionInputSchema.safeParse({ ...value, allowedOrigins: [origin] }).success).toBe(false)
    }
  })
})
