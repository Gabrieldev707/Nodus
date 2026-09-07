import type { Project } from '@nodus/domain'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import type { Command } from '../navigation/command-registry.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { projectCanvas } from './canvas-model.js'
import { CanvasEditor } from './editor-store.js'
import { CanvasAutosave } from './canvas-autosave.js'
import { EditorContext, useEditor, useEditorSlice } from './EditorContext.js'
import { CanvasSurface } from './CanvasSurface.js'
import { CanvasTools } from './CanvasTools.js'
import { ContextInspector } from '../context/ContextInspector.js'
import { BrowserInspector } from '../context/BrowserInspector.js'
import './canvas.css'

function Inspector({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const editor = useEditor(); const id = useEditorSlice(state => state.inspectorId)
  const node = editor.structure.nodes.find(node => node.id === id)
  if (!node || !['FILES', 'NOTE', 'DIAGRAM', 'BROWSER'].includes(node.type)) return null
  return node.type === 'BROWSER' ? <BrowserInspector key={node.id} nodeId={node.id} projectId={projectId} onClose={onClose} /> : <ContextInspector key={node.id} node={{ id: node.id, type: node.type }} projectId={projectId} onClose={onClose} />
}
function SaveStatus({ flush }: { flush: () => Promise<void> }) {
  const dirty = useEditorSlice(state => state.dirty); const saving = useEditorSlice(state => state.saving); const error = useEditorSlice(state => state.error)
  return <>{error ? <div className="canvas-error" role="alert">{error}<button type="button" onClick={() => void flush().catch(() => undefined)}>Retry save</button></div> : null}<span className="canvas-save-status" role="status">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : 'Saved locally'}</span></>
}
export const CanvasWorkspace = memo(function CanvasWorkspace({ project, onCommands }: { readonly project: Project; readonly onCommands: (commands: Command[]) => void }) {
  const continuity = useSessionContext()
  const [initialVisual] = useState(() => continuity?.getVisual())
  const [editor, setEditor] = useState<CanvasEditor | null>(null)
  const [error, setError] = useState<string | null>(null)
  const saver = useRef<CanvasAutosave | null>(null)
  const inspectRequest = useRef(0)
  useEffect(() => () => { inspectRequest.current++ }, [])
  useEffect(() => {
    let disposed = false
    if (!window.nodus?.canvasStructure) { setError('Reopen Nodus to load Canvas Interaction. Save active work first.'); return }
    void Promise.all([window.nodus.canvasStructure.snapshot(project.id), window.nodus.canvas.snapshot(project.id)]).then(([document, snapshot]) => {
      if (disposed) return
      const mapped = projectCanvas(snapshot)
      const next = new CanvasEditor(document, mapped.nodes, mapped.edges, [...(initialVisual?.selectedNodeIds ?? (initialVisual?.selectedNodeId ? [initialVisual.selectedNodeId] : [])), ...(initialVisual?.selectedFrameIds ?? [])])
      next.selectInspector(initialVisual?.selectedNodeId ?? null); setEditor(next)
    }).catch((cause: unknown) => { if (!disposed) setError(cause instanceof Error ? cause.message : 'Canvas unavailable') })
    return () => { disposed = true }
  }, [project.id, initialVisual])
  useEffect(() => {
    if (!editor) return
    const autosave = new CanvasAutosave(async () => {
      const captured = editor.structure; const revision = editor.store.getState().structureRevision
      editor.store.setState({ saving: true })
      try {
        const document = await window.nodus!.canvasStructure.commit({ projectId: project.id, expectedVersion: editor.version, structure: captured })
        editor.version = document.version
        editor.store.setState({ dirty: revision !== editor.store.getState().structureRevision, error: null })
      } catch (cause) { editor.store.setState({ error: cause instanceof Error ? 'Canvas save failed: ' + cause.message + '. Local changes are retained.' : 'Canvas save failed. Local changes are retained.' }); throw cause }
      finally { editor.store.setState({ saving: false }) }
    })
    saver.current = autosave; editor.onChanged = () => autosave.changed()
    editor.onSelection = ids => continuity?.change({ selectedNodeIds: ids.filter(id => editor.structure.nodes.some(node => node.id === id)), selectedFrameIds: ids.filter(id => editor.structure.frames.some(frame => frame.id === id)) })
    const detach = continuity?.registerFlush(() => { editor.finishGesture(); return autosave.flush() })
    let disposed = false; let pending = false
    const poll = () => {
      if (pending) return; pending = true
      void window.nodus!.canvasStructure.runtime(project.id).then(items => { if (!disposed) editor.updateRuntime(items) }).catch(() => { if (!disposed) editor.store.setState({ error: 'Runtime status is unavailable. No process has been restarted.' }) }).finally(() => { pending = false })
    }
    poll(); const timer = setInterval(poll, 1000)
    return () => { disposed = true; clearInterval(timer); detach?.(); autosave.dispose(); editor.onChanged = () => undefined; editor.onSelection = () => undefined }
  }, [editor, project.id, continuity])
  const flush = useCallback(async () => { editor?.finishGesture(); await saver.current?.flush() }, [editor])
  const closeInspector = useCallback(() => { inspectRequest.current++; editor?.selectInspector(null); continuity?.change({ selectedNodeId: null }) }, [editor, continuity])
  const onViewport = useCallback((viewport: { x: number; y: number; zoom: number }) => continuity?.change({ viewport }), [continuity])
  const onInspect = useCallback((id: string | null) => {
    const request = ++inspectRequest.current
    if (!id) { editor?.selectInspector(null); continuity?.change({ selectedNodeId: null }); return }
    void flush().then(() => {
      if (request !== inspectRequest.current || !editor?.structure.nodes.some(node => node.id === id)) return
      editor.selectInspector(id); continuity?.change({ selectedNodeId: id })
    }).catch(() => { /* SaveStatus retains the failure and local creation; click again after retry. */ })
  }, [editor, continuity, flush])
  if (!editor) return <section className="canvas-workspace" aria-label={project.name + ' Canvas'}><p className="canvas-empty" role="status">{error ?? 'Loading Canvas…'}</p></section>
  return <EditorContext.Provider value={editor}>
    <section className="canvas-workspace" aria-label={project.name + ' Canvas'} tabIndex={0}>
      <CanvasSurface projectId={project.id} initialViewport={initialVisual?.viewport ?? null} onViewport={onViewport} onInspect={onInspect} flush={flush} />
      <CanvasTools projectId={project.id} onCommands={onCommands} flush={flush} />
      <SaveStatus flush={flush} />
      <Inspector projectId={project.id} onClose={closeInspector} />
    </section>
  </EditorContext.Provider>
})
