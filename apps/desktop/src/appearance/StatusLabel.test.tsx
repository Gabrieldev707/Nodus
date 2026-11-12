import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StatusLabel } from './StatusLabel.js'

describe('StatusLabel', () => {
  it.each([
    ['ACTIVE', 'running'],
    ['STARTING', 'waiting'],
    ['STOPPING', 'waiting'],
    ['CREATED', 'waiting'],
    ['ORPHANED', 'failed'],
    ['FAILED', 'failed'],
  ])('retains the Canvas operational tone for %s', (value, tone) => {
    const markup = renderToStaticMarkup(<StatusLabel value={value} />)
    expect(markup).toContain(`data-tone="${tone}"`)
    expect(markup).toContain(value === 'ORPHANED' ? 'ended when the app closed' : value.toLowerCase())
    expect(markup).toContain('ui-status__mark')
  })
})
