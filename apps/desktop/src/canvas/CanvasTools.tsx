import { CanvasAgentPicker, createCanvasAgent, lastCanvasAgent } from './CanvasAgentPicker.js'
import { createCanvasBlock } from './create-canvas-block.js'
import { BuilderTrigger } from '../library/LibraryView.js'
import './canvas-content.css'
import { Button } from '../appearance/Button.js'
import { t, useLocale, enumLabel, plural } from '../i18n/i18n.js'
import { memo, useEffect, useMemo, useState } from 'react'
import { Bot, ChevronDown, Frame, Maximize, Redo2, Settings2, Trash2, Undo2 } from 'lucide-react'
import type { NodeType } from '@nodus/domain'
import { NodeTypeIcon } from '../icons.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import type { Command } from '../navigation/command-registry.js'
import { useEditor, useEditorSlice } from './EditorContext.js'
import { getCanvasFlow } from './canvas-flow.js'
import { clearOfOverlays } from './overlay-padding.js'
import type { CanvasEditor } from './editor-store.js'
import { alignItems, assignFrame, createFrame, distributeItems, moveItems, removeItems, type Alignment } from './structure-commands.js'
import { userMessage } from '../i18n/user-message.js'
import { CanvasTrashDialog } from './CanvasTrashDialog.js'
import { projectCanvas } from './canvas-model.js'

export function connectionCancelCommand(editor: CanvasEditor): Command {
  return { id: 'canvas.cancel-connect', title: `${t('ui.cancel_19766e')} · ${t('ui.connect_1a2303')}`, scope: 'Canvas', shortcut: 'escape',
    enabled: () => { const state = editor.store.getState(); return state.mode === 'EDIT' && (state.connectMode || state.connectDragging) },
    run: () => editor.clearConnection() }
}
const types: readonly NodeType[] = ['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER']
const activeStatuses = new Set(['CREATED', 'ACTIVE', 'IDLE', 'STARTING', 'RUNNING', 'SUSPENDED', 'STOPPING'])
export const CanvasTools = memo(function CanvasTools({ projectId, onCommands, flush, onToggleInspector }: { projectId: string; onCommands: (commands: Command[]) => void; flush: () => Promise<void>; onToggleInspector?: () => void }) {
  const locale = useLocale()

  const editor = useEditor(); const mode = useEditorSlice(state => state.mode)
  const selectedIds = useEditorSlice(state => state.selectedIds); const canUndo = useEditorSlice(state => state.canUndo); const canRedo = useEditorSlice(state => state.canRedo)
  const [agentPicker,setAgentPicker]=useState(false)
  const [agentNodeId,setAgentNodeId]=useState<string|null>(null)
  useEffect(()=>{const configure=(event:Event)=>{const detail=(event as CustomEvent<{projectId:string;nodeId:string}>).detail;const state=editor.store.getState();const node=state.nodes.find(n=>n.id===detail?.nodeId);if(detail?.projectId!==projectId||state.mode!=='EDIT'||node?.type!=='nodus'||node.data.nodeType!=='TERMINAL'||node.data.configuration['canvasAgentSetup']!==true)return;setAgentNodeId(detail.nodeId);setAgentPicker(true)};window.addEventListener('nodus:configure-canvas-agent',configure);return()=>window.removeEventListener('nodus:configure-canvas-agent',configure)},[editor,projectId])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [trashOpen, setTrashOpen] = useState(false)
  const [removal, setRemoval] = useState<{ ids: string[]; stoppable: boolean } | null>(null)
  const [deleting, setDeleting] = useState(false)
  const commands = useMemo<Command[]>(() => {
    const editing = () => editor.store.getState().mode === 'EDIT'
    const selection = () => editor.store.getState().selectedIds
    const create = (type: NodeType) => { createCanvasBlock(editor,type);void flush().then(()=>window.dispatchEvent(new CustomEvent('nodus:canvas-persisted'))).catch(cause=>editor.store.setState({error:cause instanceof Error ? userMessage(cause) :'Canvas save failed'})) }
    const remove = async () => {
      const ids = [...selection()]; if (!ids.length) return
      try {
        const runtime = await window.nodus!.canvasStructure.runtime(projectId); editor.updateRuntime(runtime)
        const active = runtime.filter(item => ids.includes(item.nodeId) && activeStatuses.has(item.status))
        if (active.length) setRemoval({ ids, stoppable: active.every(item => item.canStop) })
        else editor.perform(structure => removeItems(structure, ids))
      } catch { editor.store.setState({ error: t("ui.could_not_verify_process_state_nothing_was_removed_203920") }) }
    }
    const result: Command[] = [
      connectionCancelCommand(editor),
      { id: 'canvas.trash', title: t('trash.title'), scope: 'Canvas', run: () => setTrashOpen(true) },
      { id: 'canvas.view', title: t("ui.canvas_view_mode_ecb9b4"), scope: 'Canvas', shortcut: 'v', run: () => editor.setMode('VIEW') },
      { id: 'canvas.edit', title: t("ui.canvas_edit_mode_446710"), scope: 'Canvas', shortcut: 'e', run: () => editor.setMode('EDIT') },
      { id: 'canvas.fit', title: t("ui.fit_canvas_09f433"), scope: 'Canvas', shortcut: 'f', run: () => getCanvasFlow(editor)?.fitView({ padding: clearOfOverlays(), duration: 0 }) },
      { id: 'canvas.inspector', title: t("ui.toggle_inspector_1d5221"), scope: 'Canvas', shortcut: 'mod+i', run: () => onToggleInspector?.() },
      { id: 'canvas.connect', title: t("ui.connect_nodes_5096a9"), scope: 'Canvas', shortcut: 'c', enabled: editing, run: () => { if (editor.store.getState().connectMode) editor.clearConnection(); else editor.store.setState({ connectMode: true, connectSource: null, connectTarget: null, connectDragging: false }) } },
      { id: 'canvas.undo', title: t("ui.undo_canvas_change_97faee"), scope: 'Canvas', shortcut: 'mod+z', enabled: () => editing() && editor.store.getState().canUndo, run: editor.undo },
      { id: 'canvas.redo', title: t("ui.redo_canvas_change_e54286"), scope: 'Canvas', shortcut: 'mod+shift+z', enabled: () => editing() && editor.store.getState().canRedo, run: editor.redo },
      { id: 'canvas.remove', title: t("ui.remove_selected_visual_items_c13a90"), scope: 'Canvas', shortcut: 'delete', enabled: () => editing() && selection().length > 0, run: remove },
      { id: 'canvas.frame', title: t("ui.frame_selection_4e304a"), scope: 'Canvas', shortcut: 'mod+g', enabled: () => editing() && !editor.structure.frames.some(frame => selection().includes(frame.id)), run: () => editor.perform(structure => createFrame(structure, selection(), crypto.randomUUID(), 'Frame')) },
      { id: 'canvas.detach', title: t("ui.remove_selected_nodes_from_frame_0e39c7"), scope: 'Canvas', enabled: () => editing() && editor.structure.nodes.some(node => selection().includes(node.id) && node.frameId), run: () => editor.perform(structure => assignFrame(structure, selection().filter(id => structure.nodes.some(node => node.id === id)), null)) },
      { id: 'settings.canvas', title: t("ui.canvas_settings_780586"), scope: 'Canvas', description: t("ui.project_background_dots_grid_plain_intensity_minimap_and_sna_66ee03"), run: () => setSettingsOpen(true) },
      ...types.map(type => ({ id: `canvas.create.${type}`, title: t("ui.add_value_node_f07ec6", { value0: enumLabel(type) }), scope: 'Canvas' as const, enabled: editing, run: () => create(type) })),
      ...(['left', 'center', 'right', 'top', 'middle', 'bottom'] as Alignment[]).map(alignment => ({ id: `canvas.align.${alignment}`, title: t("ui.align_value_4015b3", { value0: enumLabel(alignment) }), scope: 'Canvas' as const, enabled: () => editing() && selection().length >= 2, run: () => editor.perform(structure => alignItems(structure, selection(), alignment)) })),
      ...(['horizontal', 'vertical'] as const).map(axis => ({ id: `canvas.distribute.${axis}`, title: t("ui.distribute_value_519cc4", { value0: enumLabel(axis) }), scope: 'Canvas' as const, enabled: () => editing() && selection().length >= 3, run: () => editor.perform(structure => distributeItems(structure, selection(), axis)) })),
      ...(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'] as const).flatMap(key => [1, 10].map(step => ({ id: `canvas.nudge.${key}.${step}`, title: t("ui.nudge_value_value_a8d1aa", { value0: enumLabel(key.slice(5).toLowerCase()), value1: step }), scope: 'Canvas' as const, shortcut: `${step === 10 ? 'shift+' : ''}${key.toLowerCase()}`, enabled: () => editing() && selection().length > 0, run: () => editor.perform(structure => moveItems(structure, selection(), { x: key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0, y: key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0 })) }))),
    ]
    return result
  }, [editor, projectId, onToggleInspector, locale])
  useEffect(() => { onCommands(commands); return () => onCommands([]) }, [commands, onCommands])
  const run = (id: string) => { const command = commands.find(item => item.id === id); if (command && command.enabled?.() !== false) void Promise.resolve(command.run()).catch(cause => editor.store.setState({ error: cause instanceof Error ? userMessage(cause) : t("ui.canvas_command_failed_2eea43") })) }
  useEffect(() => { editor.runCommand = id => { const command = commands.find(item => item.id === id); if (command && command.enabled?.() !== false) void Promise.resolve(command.run()).catch(cause => editor.store.setState({ error: cause instanceof Error ? userMessage(cause) : t("ui.canvas_command_failed_2eea43") })) }; return () => { editor.runCommand = () => undefined } }, [editor, commands])
  const stopAndRemove = async () => {
    if (!removal) return; setDeleting(true)
    try {
      await flush()
      const runtime = await window.nodus!.canvasStructure.runtime(projectId)
      const ids = [...new Set(runtime.filter(item => removal.ids.includes(item.nodeId) && activeStatuses.has(item.status)).map(item => item.nodeId))]
      for (const nodeId of ids) await window.nodus!.canvasStructure.stopNode({ projectId, nodeId })
      editor.perform(structure => removeItems(structure, removal.ids)); setRemoval(null)
    } catch { editor.store.setState({ error: t("ui.stop_remove_did_not_complete_visual_items_remain_some_proces_b998ba") }) }
    finally { setDeleting(false) }
  }
  return <>
    <div className="canvas-connection-tools"><Button variant="secondary" type="button" disabled={mode !== 'EDIT'} onClick={() => run('canvas.connect')}>{t("ui.connect_1a2303")}</Button><Button variant="secondary" type="button" onClick={() => run('canvas.inspector')}>{t("ui.inspector_da188e")}</Button><Button variant="secondary" type="button" onClick={() => setTrashOpen(true)}><Trash2 size={14}/>{t('trash.title')}</Button></div>
    <div className="canvas-mode-tools"><div className="segmented-control" aria-label={t("ui.canvas_mode_b87278")}><Button variant="ghost" actionIcon="preview" type="button" aria-pressed={mode === 'VIEW'} title={t("ui.work_with_content_v_3edfdf")} onClick={() => run('canvas.view')}>{t("ui.view_dcc839")}</Button><Button variant="ghost" type="button" aria-pressed={mode === 'EDIT'} title={t("ui.organize_structure_e_86f6db")} onClick={() => run('canvas.edit')}>{t("ui.edit_464c4f")}</Button></div><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.fit_canvas_09f433")} title={t("ui.fit_canvas_f_118c5f")} onClick={() => run('canvas.fit')}><Maximize /></Button><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.canvas_settings_780586")} onClick={() => run('settings.canvas')}><Settings2 /></Button></div>
    <div className="canvas-toolbar" aria-label={t("ui.add_node_1ba444")}><Button variant="secondary" type="button" aria-label={locale==='pt-BR'?'Criar agente no Canvas':'Create agent on Canvas'} onClick={()=>{if(mode!=='EDIT')editor.setMode('EDIT');setAgentNodeId(null);const last=lastCanvasAgent();if(!last){setAgentPicker(true);return}
      // One click repeats the last agent choice; the chevron opens the full choice.
      void createCanvasAgent(editor,projectId,flush,last).catch(()=>setAgentPicker(true))}}><Bot/><span>{locale==='pt-BR'?'Agente':'Agent'}</span></Button><Button variant="secondary" type="button" className="canvas-toolbar__more" aria-label={locale==='pt-BR'?'Escolher o tipo de agente':'Choose the agent type'} title={locale==='pt-BR'?'Escolher o tipo de agente':'Choose the agent type'} onClick={()=>{if(mode!=='EDIT')editor.setMode('EDIT');setAgentNodeId(null);setAgentPicker(true)}}><ChevronDown/></Button>{types.map(type => <Button variant="secondary" key={type} type="button" title={t("ui.add_value_node_f07ec6", { value0: enumLabel(type) })} aria-label={t("ui.add_value_node_f07ec6", { value0: enumLabel(type) })} onClick={() => { /* Adding a block is an edit: switch to Edit instead of leaving the dock disabled in View. */ if (mode !== 'EDIT') editor.setMode('EDIT'); run(`canvas.create.${type}`) }}><NodeTypeIcon type={type} /><span>{enumLabel(type)}</span></Button>)}<BuilderTrigger onClick={()=>window.dispatchEvent(new CustomEvent('nodus:start-builder'))}/></div>
    {mode === 'EDIT' ? <div className="canvas-structure-tools" aria-label={t("ui.structure_tools_325496")}><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.undo_canvas_change_97faee")} title={t("ui.undo_canvas_change_ctrl_cmd_z_11f993")} disabled={!canUndo} onClick={() => run('canvas.undo')}><Undo2 /></Button><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.redo_canvas_change_e54286")} title={t("ui.redo_canvas_change_ctrl_cmd_shift_z_d45fde")} disabled={!canRedo} onClick={() => run('canvas.redo')}><Redo2 /></Button><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.frame_selection_4e304a")} disabled={editor.structure.frames.some(frame => selectedIds.includes(frame.id))} title={t("ui.frame_selection_ctrl_cmd_g_03f6b7")} onClick={() => run('canvas.frame')}><Frame /></Button>{selectedIds.length ? <><span>{plural('counts.selected', selectedIds.length)}</span><SelectionTools run={run} /><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.remove_selected_visual_items_c13a90")} title={t("ui.remove_visual_items_delete_18d231")} onClick={() => run('canvas.remove')}><Trash2 /></Button></> : null}
    </div> : null}
    {agentPicker?<CanvasAgentPicker existingNodeId={agentNodeId} projectId={projectId} flush={flush} onClose={()=>setAgentPicker(false)}/>:null}
    {settingsOpen ? <CanvasSettings onClose={() => setSettingsOpen(false)} /> : null}
    {trashOpen ? <CanvasTrashDialog projectId={projectId} beforeChange={flush} onClose={() => setTrashOpen(false)} onChanged={async change => {
      const [document, snapshot] = await Promise.all([window.nodus!.canvasStructure.snapshot(projectId), window.nodus!.canvas.snapshot(projectId)])
      if (change.purged) editor.forgetPurgedNode(change.nodeId)
      const mapped = projectCanvas(snapshot); editor.adoptPersisted(document, mapped.nodes, mapped.edges)
      if (!change.purged) {
        editor.changes(editor.store.getState().nodes.map(node => ({ id: node.id, type: 'select' as const, selected: node.id === change.nodeId })))
        await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
        await getCanvasFlow(editor)?.fitView({ nodes: [{ id: change.nodeId }], padding: .35, maxZoom: 1, duration: 0 })
      }
    }} /> : null}
    {removal ? <NavigationDialog critical size="M" family="settings" title={t("ui.remove_nodes_with_active_processes_6ff6e6")} onClose={() => { if (!deleting) setRemoval(null) }}><p>{t("ui.removing_visual_items_does_not_stop_their_processes_undo_res_efe972")}</p><Button variant="secondary" type="button" disabled={deleting} onClick={() => { editor.perform(structure => removeItems(structure, removal.ids)); setRemoval(null) }}>{t("ui.keep_process_running_ebe1f7")}</Button><Button variant="destructive" type="button" disabled={deleting || !removal.stoppable} onClick={() => void stopAndRemove()}>{t("ui.stop_process_and_remove_79a429")}</Button>{!removal.stoppable ? <p>{t("ui.at_least_one_process_cannot_be_safely_stopped_by_this_runtim_10c847")}</p> : null}<Button variant="ghost" type="button" disabled={deleting} onClick={() => setRemoval(null)}>{t("ui.cancel_19766e")}</Button></NavigationDialog> : null}
  </>
})
function SelectionTools({ run }: { run: (id: string) => void }) {
  useLocale()

  const editor = useEditor(); const ids = useEditorSlice(state => state.selectedIds)
  useEditorSlice(state => state.structureRevision)
  const frames = editor.structure.frames
  return <><select aria-label={t("ui.align_or_distribute_selection_1bb989")} value="" onChange={event => run(event.target.value)}><option value="" disabled>{t("ui.align_b1b1b4")}</option>{['left', 'center', 'right', 'top', 'middle', 'bottom'].map(value => <option key={value} value={`canvas.align.${value}`} disabled={ids.length < 2}>{enumLabel(value)}</option>)}<option value="canvas.distribute.horizontal" disabled={ids.length < 3}>{t("ui.distribute_horizontal_d9d22a")}</option><option value="canvas.distribute.vertical" disabled={ids.length < 3}>{t("ui.distribute_vertical_612b67")}</option></select><select aria-label={t("ui.frame_membership_18e85d")} value="" onChange={event => editor.perform(structure => assignFrame(structure, ids.filter(id => structure.nodes.some(node => node.id === id)), event.target.value || null))}><option value="" disabled>{t("ui.move_to_frame_6b5def")}</option><option value="">{t("ui.outside_frames_cdf187")}</option>{frames.map(frame => <option key={frame.id} value={frame.id}>{frame.title}</option>)}</select></>
}
function CanvasSettings({ onClose }: { onClose: () => void }) {
  useLocale()

  const editor = useEditor(); const preferences = useEditorSlice(state => state.preferences)
  return <NavigationDialog size="M" family="settings" title={t("ui.canvas_settings_780586")} onClose={onClose}><p>{t("ui.project_override_saved_with_this_canvas_appearance_themes_an_ec33ca")}</p><fieldset className="appearance-field"><legend>{t("ui.background_ea2b8a")}</legend><div className="segmented-control">{(['DOTS', 'GRID', 'PLAIN'] as const).map(background => <Button variant="ghost" key={background} type="button" aria-pressed={preferences.background === background} onClick={() => editor.configure({ background })}>{enumLabel(background)}</Button>)}</div></fieldset><label>{t("ui.background_intensity_5e7d9b")}<input aria-label={t("ui.background_intensity_5e7d9b")} type="range" min="0" max="1" step="0.05" value={preferences.intensity} onChange={event => editor.configure({ intensity: Number(event.target.value) })} /></label><label className="canvas-toggle"><input type="checkbox" checked={preferences.minimap} onChange={event => editor.configure({ minimap: event.target.checked })} />{t("ui.show_minimap_073549")}</label><label className="canvas-toggle"><input type="checkbox" checked={preferences.snap} onChange={event => editor.configure({ snap: event.target.checked })} />{t("ui.snap_to_guides_656ddd")}</label><p>{t("polish.canvasGestures")}</p></NavigationDialog>
}
