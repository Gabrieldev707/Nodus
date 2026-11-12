export interface Command {
  id: string; title: string; scope: 'Global' | 'Project' | 'Session' | 'Canvas'; description?: string; aliases?: string[]; keywords?: string[];
  shortcut?: string; allowInInput?: boolean; enabled?: () => boolean; run: () => void | Promise<unknown>;
}
const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const subsequence = (needle: string, haystack: string) => { let index = 0; for (const char of haystack) if (char === needle[index]) index++; return index === needle.length }
export class CommandRegistry {
  readonly commands: readonly Command[]
  constructor(commands: Command[]) {
    if (new Set(commands.map(command => command.id)).size !== commands.length) throw new Error('Duplicate command id')
    this.commands = commands
  }
  search(query: string): Command[] {
    const needle = normalize(query)
    return this.commands.map((command, index) => {
      const title = normalize(command.title)
      const text = normalize([command.title, command.description, ...(command.aliases ?? []), ...(command.keywords ?? [])].join(' '))
      const score = !needle ? 1 : title === needle ? 100 : title.startsWith(needle) ? 80 : text.includes(needle) ? 50 : needle.split(/\s+/).every(word => subsequence(word, text)) ? 10 : 0
      return { command, score, index }
    }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.index - b.index).slice(0, 100).map(item => item.command)
  }
  async execute(id: string): Promise<boolean> {
    const command = this.commands.find(item => item.id === id)
    if (!command || command.enabled?.() === false) return false
    await command.run(); return true
  }
  shortcut(event: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey'>, editable: boolean): Command | null {
    if (event.altKey) return null
    const pressed = event.key === ' ' ? 'space' : event.key.toLowerCase()
    const key = `${event.ctrlKey || event.metaKey ? 'mod+' : ''}${event.shiftKey ? 'shift+' : ''}${pressed}`
    return this.commands.find(command => command.shortcut === key && (!editable || command.allowInInput) && command.enabled?.() !== false) ?? null
  }
}
export function profileInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return parts.length ? `${Array.from(parts[0]!)[0] ?? ''}${parts.length > 1 ? Array.from(parts.at(-1)!)[0] ?? '' : ''}`.toUpperCase() : 'NU'
}

const keyNames: Readonly<Record<string, string>> = { arrowleft: '←', arrowright: '→', arrowup: '↑', arrowdown: '↓', escape: 'Esc', delete: 'Del', backspace: '⌫', enter: 'Enter', ',': ',' }
/** Human form of the internal shortcut notation, e.g. mod+shift+z -> Ctrl+Shift+Z (⌘ on macOS). */
export function formatShortcut(shortcut: string, mac = typeof navigator !== 'undefined' && /Mac/u.test(navigator.platform)): string {
  return shortcut.split('+').map(part => part === 'mod' ? (mac ? '⌘' : 'Ctrl') : part === 'shift' ? 'Shift' : part === 'alt' ? (mac ? '⌥' : 'Alt') : keyNames[part] ?? (part.length === 1 ? part.toUpperCase() : part)).join(mac ? '' : '+')
}
