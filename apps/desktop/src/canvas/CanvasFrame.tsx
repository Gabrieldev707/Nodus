import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { memo, useState } from 'react'
import { NodeResizer, type NodeProps } from '@xyflow/react'
import { useEditor, useEditorSlice } from './EditorContext.js'
import type { FrameFlowNode } from './editor-store.js'

export const CanvasFrame = memo(function CanvasFrame({ id, data, selected }: NodeProps<FrameFlowNode>) {
  useLocale()

  const editor = useEditor(); const editing = useEditorSlice(state => state.mode === 'EDIT')
  const [renaming, setRenaming] = useState(false); const [draft, setDraft] = useState(data.title)
  const save = () => { if (draft.trim()) editor.perform(structure => ({ ...structure, frames: structure.frames.map(frame => frame.id === id ? { ...frame, title: draft.trim() } : frame) })); setRenaming(false) }
  return <section className={`canvas-frame${selected ? ' is-selected' : ''}`} aria-label={t("ui.frame_value_321095", { value0: data.title })}>
    <NodeResizer color="var(--border-strong)" isVisible={selected && editing} minWidth={320} minHeight={220} onResizeStart={editor.beginGesture} onResizeEnd={editor.finishGesture} />
    <div className="canvas-frame__title" onDoubleClick={() => { if (editing) { setDraft(data.title); setRenaming(true) } }}>
      {renaming && editing ? <input placeholder={t('placeholder.CanvasFrame_17_0')} className="nodrag nopan" autoFocus aria-label={t("ui.frame_name_2d8698")} maxLength={200} value={draft} onChange={event => setDraft(event.target.value)} onBlur={save} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); save() } if (event.key === 'Escape') { event.stopPropagation(); setRenaming(false) } }} /> : <><span>{data.title}</span>{selected && editing ? <Button variant="secondary" className="nodrag" type="button" aria-label={t("ui.rename_frame_value_49820d", { value0: data.title })} onClick={() => { setDraft(data.title); setRenaming(true) }}>{t("ui.rename_3064d7")}</Button> : null}</>}
    </div>
  </section>
})
