import { t } from '../i18n/i18n.js'
import type { Handoff, Note } from '@nodus/domain'
import type { ExecuteWithSource } from './ExecuteWithDialog.js'

export function noteExecutionEntry(note: Note, editorMarkdown: string): ExecuteWithSource | null {
  if (editorMarkdown !== note.markdown) return null
  return { source: { kind: 'NOTE', id: note.id }, instruction: t('execution.savedNoteInstruction'), label: t("ui.saved_note_105546") }
}

export function handoffExecutionEntry(handoff: Handoff): ExecuteWithSource | null {
  if (handoff.status !== 'READY') return null
  return { source: { kind: 'HANDOFF', id: handoff.id }, instruction: handoff.instruction, label: t("ui.confirmed_handoff_335881") }
}
