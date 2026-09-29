import { describe, expect, it } from 'vitest'
import { CommandRegistry, profileInitials } from './command-registry.js'
import { structuredRunCommand } from '../execution/run-presentation.js'

describe('single command foundation', () => {
  it('finds the structured AI CLI Run without presenting Terminal as an executor', async () => {
    let opened = false
    const registry = new CommandRegistry([structuredRunCommand(() => true, () => { opened = true })])
    expect(registry.search('execute with')[0]?.id).toBe('execution.run')
    expect(registry.search('claude')[0]?.id).toBe('execution.run')
    await registry.execute('execution.run')
    expect(opened).toBe(true)
  })
  it('routes structural redo through the same registry without stealing editor undo', () => {
    const registry = new CommandRegistry([{ id: 'canvas.redo', title: 'Redo structure', scope: 'Canvas', shortcut: 'mod+shift+z', run: () => undefined }])
    const key = { key: 'Z', ctrlKey: true, metaKey: false, shiftKey: true, altKey: false }
    expect(registry.shortcut(key, false)?.id).toBe('canvas.redo')
    expect(registry.shortcut(key, true)).toBeNull()
    expect(registry.shortcut({ ...key, altKey: true }, false)).toBeNull()
  })
  it('uses aliases and settings metadata to find the same executable command', async () => {
    let opened = ''
    const registry = new CommandRegistry([{ id: 'settings.appearance', title: 'Appearance', description: 'Theme and density', aliases: ['aparência', 'font'], keywords: ['graphite'], scope: 'Global', run: () => { opened = 'appearance' } }])
    for (const query of ['aparencia', 'density', 'font', 'graphite', 'appr']) expect(registry.search(query)[0]?.id).toBe('settings.appearance')
    expect(await registry.execute('settings.appearance')).toBe(true)
    expect(opened).toBe('appearance')
    expect(registry.search('no-match')).toEqual([])
  })
  it('does not execute disabled, missing or duplicate commands', async () => {
    let invoked = false
    const command = { id: 'session.new', title: 'New Session', scope: 'Project' as const, enabled: () => false, run: () => { invoked = true } }
    const registry = new CommandRegistry([command])
    expect(await registry.execute(command.id)).toBe(false)
    expect(await registry.execute('unknown')).toBe(false)
    expect(invoked).toBe(false)
    expect(() => new CommandRegistry([command, command])).toThrow(/duplicate/i)
  })
  it('respects editor ownership and modifiers for shortcuts', async () => {
    let count = 0
    const registry = new CommandRegistry([{ id: 'note', title: 'Note', scope: 'Project', shortcut: 'n', run: () => { count++ } }])
    const key = { key: 'n', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }
    expect(registry.shortcut(key, true)).toBeNull()
    expect(registry.shortcut({ ...key, ctrlKey: true }, false)).toBeNull()
    expect(registry.shortcut(key, false)?.id).toBe('note')
    await registry.execute('note'); expect(count).toBe(1)
  })
  it('normalizes the Space key for context-aware Quick Look', () => {
    const command = { id: 'quick-look', title: 'Quick Look', scope: 'Canvas' as const, shortcut: 'space', run: () => undefined }
    const registry = new CommandRegistry([command])
    const key = { key: ' ', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }
    expect(registry.shortcut(key, false)).toBe(command)
    expect(registry.shortcut(key, true)).toBeNull()
  })
  it('provides bounded deterministic initials without an avatar', () => {
    expect(profileInitials('Gabriel Nodus')).toBe('GN')
    expect(profileInitials('  Gabriel   ')).toBe('G')
    expect(profileInitials('')).toBe('NU')
    expect(profileInitials('A B C D')).toBe('AD')
  })
})
