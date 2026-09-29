import { memo, useEffect, useMemo, useState } from 'react'
import { Frame, Maximize, Redo2, Settings2, Trash2, Undo2 } from 'lucide-react'
import type { NodeType } from '@nodus/domain'
import { NodeTypeIcon } from '../icons.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import type { Command } from '../navigation/command-registry.js'
import { useEditor, useEditorSlice } from './EditorContext.js'
import { getCanvasFlow } from './canvas-flow.js'
import { alignItems, assignFrame, createFrame, distributeItems, moveItems, removeItems, type Alignment } from './structure-commands.js'

const types: readonly NodeType[] = ['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER']
const activeStatuses = new Set(['CREATED', 'ACTIVE', 'IDLE', 'STARTING', 'RUNNING', 'SUSPENDED', 'STOPPING'])
export const CanvasTools = memo(function CanvasTools({ projectId, onCommands, flush, onToggleInspector }: { projectId: string; onCommands: (commands: Command[]) => void; flush: () => Promise<void>; onToggleInspector?: () => void }) {
  const editor = useEditor(); const mode = useEditorSlice(state => state.mode)
  const selectedIds = useEditorSlice(state => state.selectedIds); const canUndo = useEditorSlice(state => state.canUndo); const canRedo = useEditorSlice(state => state.canRedo)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [removal, setRemoval] = useState<{ ids: string[]; stoppable: boolean } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const commands = useMemo<Command[]>(() => {
    const editing = () => editor.store.getState().mode === 'EDIT'
    const selection = () => editor.store.getState().selectedIds
    const create = (type: NodeType) => {
      const element = document.querySelector('.canvas-flow-surface')?.getBoundingClientRect()
      const flow = getCanvasFlow(editor)
      const position = element && flow ? flow.screenToFlowPosition({ x: element.left + element.width / 2, y: element.top + element.height / 2 }) : { x: 120, y: 100 }
      editor.perform(structure => ({ ...structure, nodes: [...structure.nodes, { id: crypto.randomUUID(), type, position, size: { width: 320, height: 220 }, frameId: null }] }))
    }
    const remove = async () => {
      const ids = [...selection()]; if (!ids.length) return
      try {
        const runtime = await window.nodus!.canvasStructure.runtime(projectId); editor.updateRuntime(runtime)
        const active = runtime.filter(item => ids.includes(item.nodeId) && activeStatuses.has(item.status))
        if (active.length) setRemoval({ ids, stoppable: active.every(item => item.canStop) })
        else editor.perform(structure => removeItems(structure, ids))
      } catch { editor.store.setState({ error: 'Could not verify process state. Nothing was removed.' }) }
    }
    const result: Command[] = [
      { id: 'canvas.view', title: 'Canvas View mode', scope: 'Canvas', shortcut: 'v', run: () => editor.setMode('VIEW') },
      { id: 'canvas.edit', title: 'Canvas Edit mode', scope: 'Canvas', shortcut: 'e', run: () => editor.setMode('EDIT') },
      { id: 'canvas.fit', title: 'Fit Canvas', scope: 'Canvas', shortcut: 'f', run: () => getCanvasFlow(editor)?.fitView({ padding: .22, duration: 0 }) },
      { id: 'canvas.inspector', title: 'Toggle Inspector', scope: 'Canvas', shortcut: 'mod+i', run: () => onToggleInspector?.() },
      { id: 'canvas.connect', title: 'Connect nodes', scope: 'Canvas', shortcut: 'c', enabled: editing, run: () => { if (editor.store.getState().connectMode) editor.clearConnection(); else editor.store.setState({ connectMode: true, connectSource: null, connectTarget: null, connectDragging: false }) } },
      { id: 'canvas.undo', title: 'Undo Canvas change', scope: 'Canvas', shortcut: 'mod+z', enabled: () => editing() && editor.store.getState().canUndo, run: editor.undo },
      { id: 'canvas.redo', title: 'Redo Canvas change', scope: 'Canvas', shortcut: 'mod+shift+z', enabled: () => editing() && editor.store.getState().canRedo, run: editor.redo },
      { id: 'canvas.remove', title: 'Remove selected visual items', scope: 'Canvas', shortcut: 'delete', enabled: () => editing() && selection().length > 0, run: remove },
      { id: 'canvas.frame', title: 'Frame selection', scope: 'Canvas', shortcut: 'mod+g', enabled: () => editing() && !editor.structure.frames.some(frame => selection().includes(frame.id)), run: () => editor.perform(structure => createFrame(structure, selection(), crypto.randomUUID(), 'Frame')) },
      { id: 'canvas.detach', title: 'Remove selected nodes from Frame', scope: 'Canvas', enabled: () => editing() && editor.structure.nodes.some(node => selection().includes(node.id) && node.frameId), run: () => editor.perform(structure => assignFrame(structure, selection().filter(id => structure.nodes.some(node => node.id === id)), null)) },
      { id: 'settings.canvas', title: 'Canvas settings', scope: 'Canvas', description: 'Project background: Dots, Grid, Plain, intensity, minimap and snapping', run: () => setSettingsOpen(true) },
      ...types.map(type => ({ id: `canvas.create.${type}`, title: `Add ${type.toLowerCase()} node`, scope: 'Canvas' as const, enabled: editing, run: () => create(type) })),
      ...(['left', 'center', 'right', 'top', 'middle', 'bottom'] as Alignment[]).map(alignment => ({ id: `canvas.align.${alignment}`, title: `Align ${alignment}`, scope: 'Canvas' as const, enabled: () => editing() && selection().length >= 2, run: () => editor.perform(structure => alignItems(structure, selection(), alignment)) })),
      ...(['horizontal', 'vertical'] as const).map(axis => ({ id: `canvas.distribute.${axis}`, title: `Distribute ${axis}`, scope: 'Canvas' as const, enabled: () => editing() && selection().length >= 3, run: () => editor.perform(structure => distributeItems(structure, selection(), axis)) })),
      ...(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const).flatMap(key => [1, 10].map(step => ({ id: `canvas.nudge.${key}.${step}`, title: `Nudge ${key.slice(5).toLowerCase()} ${step}`, scope: 'Canvas' as const, shortcut: `${step === 10 ? 'shift+' : ''}${key.toLowerCase()}`, enabled: () => editing() && selection().length > 0, run: () => editor.perform(structure => moveItems(structure, selection(), { x: key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0, y: key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0 })) }))),
    ]
    return result
  }, [editor, projectId, onToggleInspector])
  useEffect(() => { onCommands(commands); return () => onCommands([]) }, [commands, onCommands])
  const run = (id: string) => { const command = commands.find(item => item.id === id); if (command && command.enabled?.() !== false) void Promise.resolve(command.run()).catch(cause => editor.store.setState({ error: cause instanceof Error ? cause.message : 'Canvas command failed' })) }
  useEffect(() => { editor.runCommand = id => { const command = commands.find(item => item.id === id); if (command && command.enabled?.() !== false) void Promise.resolve(command.run()).catch(cause => editor.store.setState({ error: cause instanceof Error ? cause.message : 'Canvas command failed' })) }; return () => { editor.runCommand = () => undefined } }, [editor, commands])
  const stopAndRemove = async () => {
    if (!removal) return; setDeleting(true)
    try {
      await flush()
      const runtime = await window.nodus!.canvasStructure.runtime(projectId)
      const ids = [...new Set(runtime.filter(item => removal.ids.includes(item.nodeId) && activeStatuses.has(item.status)).map(item => item.nodeId))]
      for (const nodeId of ids) await window.nodus!.canvasStructure.stopNode({ projectId, nodeId })
      editor.perform(structure => removeItems(structure, removal.ids)); setRemoval(null)
    } catch { editor.store.setState({ error: 'Stop/remove did not complete. Visual items remain; some processes may already be stopped. Inspect runtime before retrying.' }) }
    finally { setDeleting(false) }
  }
  return <>
    <div className="canvas-connection-tools"><button type="button" disabled={mode !== 'EDIT'} onClick={() => run('canvas.connect')}>Connect</button><button type="button" onClick={() => run('canvas.inspector')}>Inspector</button></div>
    <div className="canvas-mode-tools"><div className="segmented-control" aria-label="Canvas mode"><button type="button" aria-pressed={mode === 'VIEW'} title="Work with content · V" onClick={() => run('canvas.view')}>View</button><button type="button" aria-pressed={mode === 'EDIT'} title="Organize structure · E" onClick={() => run('canvas.edit')}>Edit</button></div><button className="icon-button" type="button" aria-label="Fit Canvas" title="Fit Canvas · F" onClick={() => run('canvas.fit')}><Maximize /></button><button className="icon-button" type="button" aria-label="Canvas settings" onClick={() => run('settings.canvas')}><Settings2 /></button></div>
    <div className="canvas-toolbar" aria-label="Add node">{types.map(type => <button key={type} type="button" disabled={mode !== 'EDIT'} title={`Add ${type.toLowerCase()} node${mode !== 'EDIT' ? ' · Switch to Edit' : ''}`} aria-label={`Add ${type.toLowerCase()} node`} onClick={() => run(`canvas.create.${type}`)}><NodeTypeIcon type={type} /><span>{type.charAt(0) + type.slice(1).toLowerCase()}</span></button>)}</div>
    {mode === 'EDIT' ? <div className="canvas-structure-tools" aria-label="Structure tools"><button className="icon-button" type="button" aria-label="Undo Canvas change" title="Undo Canvas change · Ctrl/Cmd+Z" disabled={!canUndo} onClick={() => run('canvas.undo')}><Undo2 /></button><button className="icon-button" type="button" aria-label="Redo Canvas change" title="Redo Canvas change · Ctrl/Cmd+Shift+Z" disabled={!canRedo} onClick={() => run('canvas.redo')}><Redo2 /></button><button className="icon-button" type="button" aria-label="Frame selection" disabled={editor.structure.frames.some(frame => selectedIds.includes(frame.id))} title="Frame selection · Ctrl/Cmd+G" onClick={() => run('canvas.frame')}><Frame /></button>{selectedIds.length ? <><span>{selectedIds.length} selected</span><SelectionTools run={run} /><button className="icon-button" type="button" aria-label="Remove selected visual items" title="Remove visual items · Delete" onClick={() => run('canvas.remove')}><Trash2 /></button></> : null}
    </div> : null}
    {settingsOpen ? <CanvasSettings onClose={() => setSettingsOpen(false)} /> : null}
    {removal ? <NavigationDialog title="Remove nodes with active processes" onClose={() => { if (!deleting) setRemoval(null) }}><p>Removing visual items does not stop their processes. Undo restores only visual presence.</p><button type="button" disabled={deleting} onClick={() => { editor.perform(structure => removeItems(structure, removal.ids)); setRemoval(null) }}>Keep process running</button><button type="button" disabled={deleting || !removal.stoppable} onClick={() => void stopAndRemove()}>Stop process and remove</button>{!removal.stoppable ? <p>At least one process cannot be safely stopped by this runtime. Keep it running or cancel.</p> : null}<button type="button" disabled={deleting} onClick={() => setRemoval(null)}>Cancel</button></NavigationDialog> : null}
  </>
})
function SelectionTools({ run }: { run: (id: string) => void }) {
  const editor = useEditor(); const ids = useEditorSlice(state => state.selectedIds)
  useEditorSlice(state => state.structureRevision)
  const frames = editor.structure.frames
  return <><select aria-label="Align or distribute selection" value="" onChange={event => run(event.target.value)}><option value="" disabled>Align</option>{['left', 'center', 'right', 'top', 'middle', 'bottom'].map(value => <option key={value} value={`canvas.align.${value}`} disabled={ids.length < 2}>{value}</option>)}<option value="canvas.distribute.horizontal" disabled={ids.length < 3}>Distribute horizontal</option><option value="canvas.distribute.vertical" disabled={ids.length < 3}>Distribute vertical</option></select><select aria-label="Frame membership" value="" onChange={event => editor.perform(structure => assignFrame(structure, ids.filter(id => structure.nodes.some(node => node.id === id)), event.target.value || null))}><option value="" disabled>Move to Frame</option><option value="">Outside Frames</option>{frames.map(frame => <option key={frame.id} value={frame.id}>{frame.title}</option>)}</select></>
}
function CanvasSettings({ onClose }: { onClose: () => void }) {
  const editor = useEditor(); const preferences = useEditorSlice(state => state.preferences)
  return <NavigationDialog title="Canvas settings" onClose={onClose}><p>Project override, saved with this Canvas. Appearance themes and density remain global.</p><fieldset className="appearance-field"><legend>Background</legend><div className="segmented-control">{(['DOTS', 'GRID', 'PLAIN'] as const).map(background => <button key={background} type="button" aria-pressed={preferences.background === background} onClick={() => editor.configure({ background })}>{background.charAt(0) + background.slice(1).toLowerCase()}</button>)}</div></fieldset><label>Background intensity<input aria-label="Background intensity" type="range" min="0" max="1" step="0.05" value={preferences.intensity} onChange={event => editor.configure({ intensity: Number(event.target.value) })} /></label><label className="canvas-toggle"><input type="checkbox" checked={preferences.minimap} onChange={event => editor.configure({ minimap: event.target.checked })} />Show minimap</label><label className="canvas-toggle"><input type="checkbox" checked={preferences.snap} onChange={event => editor.configure({ snap: event.target.checked })} />Snap to guides</label><p>Wheel pans; Ctrl/Cmd+wheel pinches to zoom. Space or middle button pans in Edit. Shift selects multiple items.</p></NavigationDialog>
}
