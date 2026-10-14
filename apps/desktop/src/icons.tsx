import {
  Activity, Braces, ChevronsLeft, ChevronsRight, CircleGauge, FolderGit2, FolderTree,
  GitBranch, Globe2, MessageSquare, Moon, Network, Settings, StickyNote, Sun,
  TerminalSquare, type LucideIcon,
} from 'lucide-react'
import type { NodeType } from '@nodus/domain'

const nodeIcons: Readonly<Record<NodeType, LucideIcon>> = {
  CONVERSATION: MessageSquare, TERMINAL: TerminalSquare, NOTE: StickyNote,
  DIAGRAM: Network, FILES: FolderTree, BROWSER: Globe2,
}

export function NodeTypeIcon({ type, size = 16 }: { readonly type: NodeType; readonly size?: number }) {
  const Icon = nodeIcons[type]
  return <Icon aria-hidden="true" className={`ui-icon ui-icon--${size}`} size={size} strokeWidth={1.7} />
}

export function ExecutorGlyph({ executor, size = 20 }: { readonly executor: 'codex' | 'claude' | 'shell' | 'api'; readonly size?: 16 | 20 | 24 }) {
  const asset = executor === 'codex'
    ? <OpenAIMark />
    : executor === 'claude'
      ? <img width={20} height={20} alt="" draggable={false} src="./brand/claude-mark.svg" />
      : executor === 'shell' ? <TerminalSquare strokeWidth={1.7} /> : <Braces strokeWidth={1.7} />
  return <span aria-hidden="true" className={`executor-glyph executor-glyph--${size}`} data-brand-source={executor === 'api' || executor === 'shell' ? 'nodus' : executor === 'codex' ? 'openai' : 'claude'} data-product={executor}>{asset}</span>
}

function OpenAIMark() {
  return <><img width={20} height={20} className="brand-mark-dark" alt="" draggable={false} src="./brand/openai-monoblossom.svg" /><img width={20} height={20} className="brand-mark-light" alt="" draggable={false} src="./brand/openai-monoblossom-light.svg" /></>
}

export function ProviderGlyph({ provider }: { readonly provider: 'chatgpt' | 'claude' | 'gemini' }) {
  const asset = provider === 'chatgpt' ? 'openai-monoblossom.svg' : provider === 'claude' ? 'claude-mark.svg' : 'gemini-sparkle.png'
  return <span aria-hidden="true" className={`provider-glyph provider-glyph--${provider}`}>{provider === 'chatgpt' ? <OpenAIMark /> : provider==='gemini'?<><img width={20} height={20} className="brand-mark-dark" alt="" draggable={false} src="./brand/gemini-mark.svg"/><img width={20} height={20} className="brand-mark-light" alt="" draggable={false} src="./brand/gemini-mark-light.svg"/></>:<img width={20} height={20} alt="" draggable={false} src={`./brand/${asset}`} />}</span>
}

export { Activity, ChevronsLeft, ChevronsRight, CircleGauge, FolderGit2, GitBranch, Moon, Settings, Sun }
