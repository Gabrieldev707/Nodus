import type { ComponentProps, ReactNode } from 'react'
import { ArrowLeft, Check, Copy, Download, ExternalLink, Eye, Link2, Play, Plus, RefreshCw, Save, Search, Send, Square, Trash2, Upload, type LucideIcon } from 'lucide-react'

const actionIcons: Readonly<Record<string, LucideIcon>> = { back: ArrowLeft, check: Check, copy: Copy, download: Download, external: ExternalLink, preview: Eye, connect: Link2, run: Play, add: Plus, refresh: RefreshCw, save: Save, search: Search, send: Send, stop: Square, remove: Trash2, upload: Upload }
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon' | 'destructive'
type ButtonProps = ComponentProps<'button'> & { variant?: ButtonVariant; actionIcon?: keyof typeof actionIcons; children?: ReactNode }

/** Presentation only: native button semantics, refs, disabled state and handlers pass through. */
export function Button({ variant = 'secondary', actionIcon, className = '', children, title, ...props }: ButtonProps) {
  const Icon = actionIcon ? actionIcons[actionIcon] : undefined
  return <button {...props} className={('ui-button ' + className).trim()} data-variant={variant} title={title ?? (variant === 'icon' && typeof props['aria-label'] === 'string' ? props['aria-label'] : undefined)}>{Icon ? <Icon aria-hidden="true" strokeWidth={1.7} /> : null}{children}</button>
}
