import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ExecutorGlyph, NodeTypeIcon } from '../icons.js'

describe('shared icon presentation', () => {
  it('renders official provider assets and a neutral system glyph at supported sizes', () => {
    const codex = renderToStaticMarkup(<ExecutorGlyph executor="codex" size={20} />)
    const claude = renderToStaticMarkup(<ExecutorGlyph executor="claude" size={24} />)
    const api = renderToStaticMarkup(<ExecutorGlyph executor="api" size={16} />)

    expect(codex).toContain('class="executor-glyph executor-glyph--20"')
    expect(codex).toContain('data-product="codex"')
    expect(codex).toContain('aria-hidden="true"')
    expect(codex).toContain('src="./brand/openai-monoblossom.svg"')
    expect(codex).toContain('data-brand-source="openai"')
    expect(claude).toContain('src="./brand/claude-mark.svg"')
    expect(claude).toContain('data-brand-source="claude"')
    expect(api).toContain('data-brand-source="nodus"')
    expect(api).toContain('class="lucide lucide-braces"')
    expect(api).not.toContain('src=')
  })

  it('keeps reusable node icons decorative while the button owns the accessible name', () => {
    const markup = renderToStaticMarkup(<button aria-label="Add note node"><NodeTypeIcon type="NOTE" size={16} /></button>)
    expect(markup).toContain('aria-label="Add note node"')
    expect(markup).toContain('aria-hidden="true"')
    expect(markup).toContain('class="lucide lucide-sticky-note ui-icon ui-icon--16"')
  })
})
