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
  return <Icon aria-hidden="true" size={size} strokeWidth={1.7} />
}

export { Activity, ChevronsLeft, ChevronsRight, CircleGauge, FolderGit2, GitBranch, Moon, Settings, Sun }
