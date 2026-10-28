import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Button } from '../appearance/Button.js'
import { splitSheetActions } from './NavigationDialogs.js'

const labels = (nodes: readonly unknown[]) => nodes.map(node => renderToStaticMarkup(node as never).replace(/<[^>]+>/gu, ''))

describe('sheet footer actions', () => {
  it('moves trailing actions to the footer with the confirming action last', () => {
    const { body, actions } = splitSheetActions([<p key="text">Remove?</p>, <Button key="remove" variant="destructive">Remove</Button>, <Button key="cancel" variant="ghost">Cancel</Button>, <p key="error" role="alert">Failed</p>])
    expect(labels(actions)).toEqual(['Cancel', 'Remove'])
    expect(labels(body)).toEqual(['Remove?', 'Failed'])
  })

  it('keeps menus, toggles and mid-content buttons in the body', () => {
    expect(splitSheetActions([<Button key="focus" variant="secondary">Focus</Button>, <Button key="inspect" variant="ghost">Inspect</Button>]).actions).toEqual([])
    expect(splitSheetActions([<p key="mode">Mode</p>, <Button key="expanded" variant="primary" aria-pressed>Expanded</Button>]).actions).toEqual([])
    expect(splitSheetActions([<Button key="save" variant="primary">Save</Button>, <details key="details">Details</details>]).actions).toEqual([])
  })
})
