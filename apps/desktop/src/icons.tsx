import {
  Activity, ChevronsLeft, ChevronsRight, CircleGauge, FolderGit2, FolderTree,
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

export function ExecutorGlyph({ executor, size = 20 }: { readonly executor: 'codex' | 'claude' | 'api'; readonly size?: 16 | 20 | 24 }) {
  return <span aria-hidden="true" className={`executor-glyph executor-glyph--${size}`} data-product={executor}>{executor === 'codex' ? 'C' : executor === 'claude' ? 'A' : '{ }'}</span>
}

export { Activity, ChevronsLeft, ChevronsRight, CircleGauge, FolderGit2, GitBranch, Moon, Settings, Sun }
