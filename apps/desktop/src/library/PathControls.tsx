import { pathDisplayTitle, pathSectionDisplayTitle } from '../i18n/built-in-titles.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale, enumLabel, getLocale } from '../i18n/i18n.js'
import type { LibraryPath } from '@nodus/domain'
import { useEffect, useState, useRef } from 'react'
import { useEditor, useEditorSlice } from '../canvas/EditorContext.js'
import { getCanvasFlow } from '../canvas/canvas-flow.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { userMessage } from '../i18n/user-message.js'
import { FlowRunBar } from './FlowRunBar.js'
/** Paths with the same title are told apart by the goal the user gave, or by when they were created. */
function pathOptionLabel(path: LibraryPath, all: readonly LibraryPath[]): string {
  const title = pathDisplayTitle(path)
  if (all.filter(other => pathDisplayTitle(other) === title).length < 2) return title
  const goal = path.objective?.trim()
  return `${title} · ${goal ? (goal.length > 40 ? goal.slice(0, 40) + '…' : goal) : new Date(path.createdAt).toLocaleString(getLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
}

export function PathControls({ projectId, flush }: { projectId: string; flush: () => Promise<void> }) {
  useLocale()

  const editor = useEditor(), [paths, setPaths] = useState<LibraryPath[]>([]), [selected, setSelected] = useState(''), [inspector, setInspector] = useState(false)
  const [createdPathId, setCreatedPathId] = useState('')
  const [focused, setFocused] = useState(false), [error, setError] = useState<string | null>(null), [pending, setPending] = useState(false)
  const visibleIds = useEditorSlice(state => state.nodes.map(node => node.id).join(','))
  const visible = new Set(visibleIds.split(',')), shownPaths = paths.filter(path => path.nodeIds.some(id => visible.has(id)))
  const path = shownPaths.find(path => path.id === selected) ?? shownPaths[0]
  const refresh = async (preferredId?: string) => { try { const value = await window.nodus!.library.paths(projectId); setPaths(value); setSelected(prior => preferredId && value.some(path => path.id === preferredId) ? preferredId : value.some(path => path.id === prior) ? prior : value[0]?.id ?? '') } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.paths_could_not_be_loaded_b1c1bc")) } }
  useEffect(() => { void refresh(); const update = (event: Event) => { const detail = (event as CustomEvent<{ projectId?: string; createdPathId?: string }>).detail; if (detail?.projectId && detail.projectId !== projectId) return; if (detail?.createdPathId) { setCreatedPathId(detail.createdPathId); setFocused(false) } void refresh(detail?.createdPathId) }; window.addEventListener('nodus:canvas-persisted', update); return () => { editor.store.setState({ focusedPathIds: [] }); window.removeEventListener('nodus:canvas-persisted', update) } }, [projectId, editor])
  useEffect(() => { editor.store.setState({ focusedPathIds: focused && path ? path.nodeIds : [] }) }, [focused, path, editor])
  const action = async (operation: () => Promise<unknown>) => { if (pending) return; setPending(true); setError(null); try { await flush(); await operation(); window.dispatchEvent(new CustomEvent('nodus:canvas-persisted')); await refresh() } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.path_action_failed_94ce2d")) } finally { setPending(false) } }
  // A freshly applied Path may land off-screen; frame it once so the first thing the user sees is the flow.
  const framedPath = useRef('')
  useEffect(() => {
    if (!createdPathId || path?.id !== createdPathId || framedPath.current === createdPathId || !path.nodeIds.every(id => visible.has(id))) return
    framedPath.current = createdPathId
    const frame = requestAnimationFrame(() => void getCanvasFlow(editor)?.fitView({ nodes: path.nodeIds.map(id => ({ id })), padding: .25, duration: 0 }))
    return () => cancelAnimationFrame(frame)
  }, [createdPathId, path, visibleIds, editor])
  if (!shownPaths.length) return error ? <div className="path-controls"><p role="alert">{error}</p><Button variant="secondary" type="button" onClick={() => void refresh()}>{t("ui.retry_paths_65f4e1")}</Button></div> : null
  return <div className="path-controls"><select aria-label={t("ui.canvas_path_81b325")} value={path?.id ?? ''} onChange={event => { setSelected(event.target.value); setCreatedPathId(''); setFocused(false) }}>{shownPaths.map(path => <option key={path.id} value={path.id}>{pathOptionLabel(path, shownPaths)}</option>)}</select><Button variant="ghost" type="button" aria-pressed={focused} onClick={() => { setFocused(!focused); if (!focused && path) void getCanvasFlow(editor)?.fitView({ nodes: path.nodeIds.map(id => ({ id })), padding: .25 }) }}>{focused ? t("ui.exit_path_focus_4afb94") : t("ui.focus_path_90e0be")}</Button><Button variant="secondary" type="button" onClick={() => setInspector(true)}>{t("ui.path_details_e53b39")}</Button>
    {createdPathId === path?.id ? <p className="path-next-step" role="status">{t('uc.builderNext')}<Button variant="ghost" type="button" aria-label={t('uc.dismissPathGuidance')} onClick={() => setCreatedPathId('')}>{t('ui.dismiss_48845b')}</Button></p> : null}
    {inspector && path ? <NavigationDialog size="M" family="path" title={t("ui.path_62fa5a")} onClose={() => setInspector(false)}><div className="path-inspector"><label>{t("ui.name_dcd1d5")}<input placeholder={t('placeholder.PathControls_25_0')} value={path.name} onChange={event => setPaths(paths.map(item => item.id === path.id ? { ...item, name: event.target.value } : item))} /></label><label>{t("ui.identity_color_921d4b")}<select value={path.color} onChange={event => setPaths(paths.map(item => item.id === path.id ? { ...item, color: event.target.value as LibraryPath['color'] } : item))}>{['BLUE', 'GREEN', 'AMBER', 'PURPLE', 'NEUTRAL'].map(color => <option key={color} value={color}>{enumLabel(color)}</option>)}</select></label><label>{t("ui.status_920e41")}<select value={path.status} onChange={event => setPaths(paths.map(item => item.id === path.id ? { ...item, status: event.target.value as LibraryPath['status'] } : item))}>{['ACTIVE', 'COMPLETE', 'PAUSED'].map(status => <option key={status} value={status}>{enumLabel(status)}</option>)}</select></label><small>{t("ui.origin_value_value_value_nodes_value_relationships_34c0e7", { value0: path.originBlueprintId, value1: path.originBlueprintVersion, value2: path.nodeIds.length, value3: path.connectionIds.length })}</small>{path.sections.map(section => <small key={section.name}>{pathSectionDisplayTitle(path, section.name)}: {section.nodeIds.length} {t("ui.nodes_45978e")}</small>)}<p>{t("ui.relationships_do_not_trigger_execution_canvas_edits_do_not_c_be4fec")}</p><Button variant="primary" actionIcon="save" type="button" disabled={pending || !path.name.trim()} onClick={() => void action(() => window.nodus!.library.editPath({ projectId, pathId: path.id, name: path.name, color: path.color, status: path.status }))}>{t("ui.save_path_details_c43bf4")}</Button><Button variant="secondary" actionIcon="save" type="button" disabled={pending} onClick={() => void action(() => window.nodus!.library.savePath(projectId, path.id, path.name))}>{t("ui.save_as_blueprint_cf53da")}</Button><Button variant="secondary" type="button" disabled={pending} onClick={() => void action(async () => { const blueprint = await window.nodus!.library.savePath(projectId, path.id, `${path.name} copy`.slice(0, 200)); await window.nodus!.library.propose({ projectId, blueprintId: blueprint.id, blueprintVersion: blueprint.version, answers: { idea: '', region: '', goal: 'BUILD', research: false, acknowledgedMissing: [] } }); setInspector(false); window.dispatchEvent(new CustomEvent('nodus:start-builder')) })}>{t("ui.duplicate_as_draft_430821")}</Button>{error ? <p role="alert">{error}</p> : null}</div></NavigationDialog> : null}
    {path ? <FlowRunBar key={path.id} projectId={projectId} pathId={path.id} /> : null}
  </div>
}
