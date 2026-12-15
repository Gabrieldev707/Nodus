import { NodeTypeIcon } from '../icons.js'
import { Button } from '../appearance/Button.js'
import { t, getLocale, useLocale, enumLabel, productLabel, getAdvancedMode } from '../i18n/i18n.js'
import { builtInRecipes, recipeNodeSize, builderProposalSchema, layoutBlueprint, resolveBuilderProposal, suggestBlueprint, type Blueprint, type BuilderAnswers, type BuilderDraft, type BuilderProposal, type LibraryPath } from '@nodus/domain'
import { useEffect, useRef, useState } from 'react'
import { Bot, Blocks, Heart } from 'lucide-react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { BuilderRemoteAssist } from './BuilderRemoteControls.js'
import './library.css'
import { FlowReadiness, capabilityLabel } from './FlowReadiness.js'
import { userMessage } from '../i18n/user-message.js'

export function BlueprintPreview({ blueprint }: { blueprint: Blueprint }) {
  const positions = layoutBlueprint(blueprint)
  const size=(key:string)=>recipeNodeSize(builtInRecipes.find(recipe=>recipe.id===blueprint.nodes.find(node=>node.key===key)!.recipeId)!)
  const width=Math.max(...blueprint.nodes.map(node=>positions.get(node.key)!.x+size(node.key).width))
  const height=Math.max(...blueprint.nodes.map(node=>positions.get(node.key)!.y+size(node.key).height))
  return <svg className="blueprint-preview" viewBox={`-20 -20 ${width+40} ${height+40}`} role="img" aria-label={t('ui.value_value_steps_value_relationships_2177e4',{value0:blueprint.builtIn?productLabel(blueprint.name):blueprint.name,value1:blueprint.nodes.length,value2:blueprint.connections.length})}>
    {blueprint.connections.map(edge=>{const source=positions.get(edge.source)!,target=positions.get(edge.target)!,a=size(edge.source),b=size(edge.target);return <path key={edge.source+':'+edge.target} d={`M${source.x+a.width},${source.y+a.height/2} L${target.x},${target.y+b.height/2}`} fill="none" stroke="currentColor" strokeWidth="12" strokeDasharray={edge.semantic==='REFERENCE'||edge.semantic==='EVIDENCE'?'20 16':undefined}/>})}
    {blueprint.nodes.map(node=>{const point=positions.get(node.key)!,dimensions=size(node.key);return <g key={node.key}><rect x={point.x} y={point.y} width={dimensions.width} height={dimensions.height} rx="28" fill="var(--surface)" stroke="currentColor" strokeWidth="10"/>{node.recipeId==='execution'?<g transform={`translate(${point.x+dimensions.width/2-48} ${point.y+dimensions.height/2-48}) scale(4)`}><Bot width={24} height={24}/></g>:null}</g>})}
  </svg>
}

export function LibraryView({ projectId, onUse, onCanvas }: { projectId: string | null; onUse: (blueprint: Blueprint) => void; onCanvas: () => void }) {
  const pt=useLocale()==='pt-BR'

  const [catalog, setCatalog] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['library']['catalog']>> | null>(null)
  const [tab, setTab] = useState('Discover'), [search, setSearch] = useState(''), [category, setCategory] = useState('All')
  const [preview, setPreview] = useState<Blueprint | null>(null), [error, setError] = useState<string | null>(null), [pending, setPending] = useState(false)
  const [editName, setEditName] = useState(''), [editDescription, setEditDescription] = useState('')
  useEffect(() => { setEditName(preview?.name ?? ''); setEditDescription(preview?.description ?? '') }, [preview])
  const refresh = async () => { if (window.nodus) setCatalog(await window.nodus.library.catalog()) }
  useEffect(() => { void refresh().catch(() => setError(t("ui.library_could_not_be_loaded_retry_to_preserve_your_local_wor_2f082c"))) }, [])
  const action = async (operation: () => Promise<unknown>) => { if (pending) return; setPending(true); setError(null); try { await operation(); await refresh() } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.library_action_failed_6804f6")) } finally { setPending(false) } }
  const blueprints = (catalog?.blueprints ?? []).filter(item => (tab !== 'Favorites' || catalog?.favorites.includes(item.id)) && (tab !== 'My Library' || !item.builtIn) && (category === 'All' || item.category === category) && `${item.name} ${item.description} ${item.tags.join(' ')} ${item.builtIn ? productLabel(item.name) + ' ' + productLabel(item.description) : ''}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
  return <section className="library-view" aria-label={t("ui.library_dc20b3")}>
    <header><div><h2>{t("ui.library_dc20b3")}</h2><p>{t("ui.reusable_structures_preview_a_blueprint_then_create_an_edita_187e14")}</p></div><Button variant="ghost" actionIcon="back" type="button" onClick={onCanvas}>{t("ui.return_to_canvas_ed7c0c")}</Button></header>
    <nav aria-label={t("ui.library_sections_47f782")}>{['Discover', 'Blueprints', 'Recipes', 'Favorites', 'My Library'].map(name => <Button variant="ghost" key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{productLabel(name)}</Button>)}</nav>
    <div className="library-filters"><label>{t("ui.search_49c266")}<input placeholder={t('placeholder.LibraryView_35_0')} aria-label={t("ui.search_library_561433")} value={search} onChange={event => setSearch(event.target.value)} /></label><label>{t("ui.category_292c06")}<select value={category} onChange={event => setCategory(event.target.value)}><option value="All">{t("ui.all_a52ace")}</option>{[...new Set(catalog?.blueprints.map(item => item.category))].map(name => <option key={name} value={name}>{productLabel(name)}</option>)}</select></label></div>
    {error ? <p role="alert">{error}<Button variant="secondary" type="button" onClick={() => void action(refresh)}>{t("ui.retry_942087")}</Button></p> : null}
    <div className="library-grid">{tab === 'Recipes' ? catalog?.recipes.filter(recipe => `${productLabel(recipe.name)} ${productLabel(recipe.description)}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map(recipe => <article key={recipe.id} className="library-card"><strong>{recipe.id==='execution'?<Bot size={16}/>:<NodeTypeIcon type={recipe.primitive}/>} {recipe.id==='execution'?(pt?'Agente no Canvas':'Canvas agent'):productLabel(recipe.name)}</strong><small>{recipe.id==='execution'?(pt?'agente':'agent'):enumLabel(recipe.primitive).toLowerCase()}{getAdvancedMode() ? <> {t("ui.v_0bb917")}{recipe.version}</> : null}</small><p>{productLabel(recipe.description)}</p>{getAdvancedMode() ? <small>{t("ui.inputs_a37d19")}{' '}{recipe.inputs.join(', ')} {t("ui.outputs_ec1e74")}{' '}{recipe.outputs.join(', ')}</small> : null}</article>) : blueprints.map(blueprint => <article key={blueprint.id} className="library-card" data-path-color={blueprint.color}>
      <BlueprintPreview blueprint={blueprint} /><header><strong>{blueprint.builtIn ? productLabel(blueprint.name) : blueprint.name}</strong><Button variant="ghost" type="button" className="icon-button" aria-label={t("ui.value_value_54ef3b", { value0: catalog?.favorites.includes(blueprint.id) ? productLabel('Unfavorite') : productLabel('Favorite'), value1: blueprint.builtIn ? productLabel(blueprint.name) : blueprint.name })} aria-pressed={catalog?.favorites.includes(blueprint.id)} disabled={pending} onClick={() => void action(() => window.nodus!.library.favorite(blueprint.id, !catalog?.favorites.includes(blueprint.id)))}><Heart size={16} fill={catalog?.favorites.includes(blueprint.id) ? 'currentColor' : 'none'} /></Button></header>
      <p>{blueprint.builtIn ? productLabel(blueprint.description) : blueprint.description}</p><FlowReadiness blueprint={blueprint}/><small>{productLabel(blueprint.category)} · {getAdvancedMode() ? <>{blueprint.nodes.length} {t("ui.steps_v_1c1207")}{blueprint.version}</> : t('library.stepCount', { count: blueprint.nodes.length })}</small>{blueprint.optionalCapabilities.length ? <small>{t("ui.optional_a7390d")}{' '}{blueprint.optionalCapabilities.map(capabilityLabel).join(', ')} {t("ui.manual_sources_available_be02f0")}</small> : null}<Button variant="ghost" actionIcon="preview" type="button" onClick={() => setPreview(blueprint)}>{t("ui.preview_324b13")}</Button>
    </article>)}</div>
    {catalog && tab !== 'Recipes' && !blueprints.length ? <div className="library-empty"><p>{search || category !== 'All' ? t('library.emptyFilter') : tab === 'Favorites' ? t('library.emptyFavorites') : tab === 'My Library' ? t('library.emptyMine') : t("ui.no_matching_blueprints_0134a7")}</p><Button variant="secondary" type="button" onClick={() => { setSearch(''); setCategory('All'); setTab('Discover') }}>{t('library.exploreAll')}</Button></div> : null}
    {preview ? <NavigationDialog size="M" family="library" title={preview.builtIn ? productLabel(preview.name) : preview.name} onClose={() => setPreview(null)}><BlueprintPreview blueprint={preview} /><FlowReadiness blueprint={preview} detailed/><p>{preview.builtIn ? productLabel(preview.description) : preview.description}</p><ol>{preview.nodes.map(node => <li key={node.key}>{productLabel(node.title)} · {productLabel(node.section)}</li>)}</ol><p>{t("ui.inserts_local_structure_only_provider_connections_research_a_807891")}</p><Button variant="secondary" type="button" disabled={!projectId || pending} onClick={() => { onUse(preview); setPreview(null) }}>{t("ui.configure_path_811eef")}</Button><Button variant="secondary" type="button" disabled={pending} onClick={() => void action(() => window.nodus!.library.duplicateDefinition(preview.id, preview.version))}>{t("ui.duplicate_to_my_library_2e230e")}</Button>{!preview.builtIn ? <><details><summary>{t("ui.edit_blueprint_metadata_89b29f")}</summary><label>{t("ui.name_dcd1d5")}<input placeholder={t('placeholder.LibraryView_42_0')} maxLength={200} value={editName} onChange={event => setEditName(event.target.value)} /></label><label>{t("ui.description_526e00")}<textarea placeholder={t('placeholder.LibraryView_42_1')} maxLength={2000} value={editDescription} onChange={event => setEditDescription(event.target.value)} /></label><Button variant="primary" actionIcon="save" type="button" disabled={pending || !editName.trim()} onClick={() => void action(async () => { const saved = await window.nodus!.library.saveDefinition({ ...preview, version: preview.version + 1, name: editName, description: editDescription }); setPreview(saved) })}>{t("ui.save_new_version_20334a")}</Button><p>{t("ui.existing_paths_and_earlier_versions_retain_their_original_de_b15e92")}</p></details><Button variant="destructive" actionIcon="remove" type="button" disabled={pending} onClick={() => void action(async () => { await window.nodus!.library.deleteDefinition(preview.id); setPreview(null) })}>{t("ui.remove_from_my_library_b9eb23")}</Button></> : null}{!projectId ? <p>{t("ui.open_a_project_to_configure_a_path_4bdef1")}</p> : null}</NavigationDialog> : null}
  </section>
}

/** The goal a flow is usually run for, so the Builder does not default a bug fix to 'Build'. */
export function goalFor(blueprintId: string): BuilderAnswers['goal'] {
  if (blueprintId === 'arch_new_system') return 'BUILD'
  if (/bug|existing|intake/u.test(blueprintId)) return 'INVESTIGATE'
  if (/arch_|security|refactor|release|review/u.test(blueprintId)) return 'REVIEW'
  if (/research|market|competitor|discovery|ux/u.test(blueprintId)) return 'DISCOVER'
  return 'BUILD'
}
const defaults: BuilderAnswers = { idea: '', region: '', goal: 'BUILD', research: false, acknowledgedMissing: [] }
export function StartBuilder({ projectId, initialBlueprint, beforePreview, onApplied, onClose }: { projectId: string; initialBlueprint?: Blueprint | null; beforePreview: () => Promise<void>; onApplied: (path: LibraryPath) => Promise<void>; onClose: () => void }) {
  useLocale()

  const [catalog, setCatalog] = useState<Blueprint[]>([]), [blueprintId, setBlueprintId] = useState(initialBlueprint?.id ?? 'flow_project_intake')
  const [answers, setAnswers] = useState<BuilderAnswers>(() => initialBlueprint ? { ...defaults, goal: goalFor(initialBlueprint.id) } : defaults), [draft, setDraft] = useState<BuilderDraft | null>(null)
  const [stage, setStage] = useState<'ENTRY' | 'CONFIGURE' | 'PREVIEW'>(initialBlueprint ? 'CONFIGURE' : 'ENTRY')
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null)
  const [proposal, setProposal] = useState<BuilderProposal | null>(null), [proposalText, setProposalText] = useState('')
  const applied = useRef(false), chosen = useRef(Boolean(initialBlueprint)), goalChosen = useRef(false)
  // Suggest a flow (and a matching goal) while the idea is typed, until the person picks either one themselves.
  useEffect(() => {
    if (chosen.current || !answers.idea.trim() || !catalog.length || stage !== 'CONFIGURE') return
    const timer = setTimeout(() => {
      const suggested = suggestBlueprint(answers.idea, catalog)
      setProposal(null); setBlueprintId(suggested.id)
      if (!goalChosen.current) setAnswers(current => ({ ...current, goal: goalFor(suggested.id) }))
    }, 350)
    return () => clearTimeout(timer)
  }, [answers.idea, catalog, stage])
  useEffect(() => {
    let active = true
    void Promise.all([window.nodus!.library.catalog(), window.nodus!.library.drafts(projectId)]).then(([value, drafts]) => {
      if (!active) return; setCatalog(value.blueprints)
      if (!initialBlueprint && drafts[0]) {
        const saved = drafts[0]; setAnswers(saved.answers); setBlueprintId(saved.blueprint.id); setDraft(saved); setStage('CONFIGURE')
        const addedResearch = saved.answers.research && !value.blueprints.find(item => item.id === saved.blueprint.id)?.nodes.some(node => node.key === 'manual_research')
        setProposal({ blueprintId: saved.blueprint.id, blueprintVersion: saved.blueprint.version, explanation: 'Restored local draft structure.', questions: [], nodes: saved.blueprint.nodes.filter(node => !addedResearch || node.key !== 'manual_research'), connections: saved.blueprint.connections.filter(edge => !addedResearch || edge.source !== 'manual_research' && edge.target !== 'manual_research') })
      }
    }).catch(() => { if (active) setError(t("ui.builder_state_could_not_load_retry_opening_the_guided_setup_359f34")) })
    return () => { active = false }
  }, [initialBlueprint, projectId])
  const blueprint = catalog.find(item => item.id === blueprintId)
  const preview = async () => {
    if (!blueprint || pending) return; setPending(true); setError(null)
    try {
      await beforePreview()
      const next = await window.nodus!.library.propose({ projectId, blueprintId, blueprintVersion: proposal?.blueprintVersion ?? blueprint.version, answers: { ...answers, locale: getLocale() }, ...(draft ? { draftId: draft.id } : {}), ...(proposal ? { proposal } : {}) })
      setDraft(next); setStage('PREVIEW')
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.draft_could_not_be_prepared_925e2a")) }
    finally { setPending(false) }
  }
  const apply = async () => {
    if (!draft || pending || applied.current) return; applied.current = true; setPending(true); setError(null)
    try { const result = await window.nodus!.library.apply(projectId, draft.id); await onApplied(result.path); onClose() }
    catch (cause) { applied.current = false; setError(cause instanceof Error ? userMessage(cause) : t("ui.apply_failed_preview_again_if_canvas_changed_c52aab")) }
    finally { setPending(false) }
  }
  const reset = <Button variant="ghost" type="button" disabled={pending} onClick={() => { void (async () => { setPending(true); try { if (draft) await window.nodus!.library.discardDraft(projectId, draft.id); setAnswers(defaults); setDraft(null); setProposal(null); setProposalText(''); setStage('ENTRY'); setError(null) } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.reset_failed_089cb4")) } finally { setPending(false) } })() }}>{t("ui.reset_daee76")}</Button>
  // Docked beside the canvas so the proposed blocks stay visible while configuring; actions live in the panel footer.
  const footer = stage === 'CONFIGURE' ? <>{reset}<Button variant="primary" disabled={pending || !blueprint} type="button" onClick={() => void preview()}>{t("ui.preview_changes_7808a6")}</Button></> : stage === 'PREVIEW' && draft ? <>{reset}<Button variant="ghost" actionIcon="back" type="button" disabled={pending} onClick={() => setStage('CONFIGURE')}>{t("ui.back_76900f")}</Button><Button variant="primary" actionIcon="check" type="button" disabled={pending} onClick={() => void apply()}>{t("ui.apply_31e392")}</Button></> : undefined
  return <NavigationDialog presentation="panel" footer={footer} family="builder" title={t("ui.start_builder_0def73")} onClose={() => { if (!pending) onClose() }}>
    <p>{t("ui.guided_setup_works_offline_no_model_or_automatic_execution_674121")}</p>
    {stage === 'ENTRY' ? <div className="builder-entry"><Button variant="primary" type="button" onClick={() => setStage('CONFIGURE')}>{t("ui.describe_an_idea_cdeb41")}</Button><Button variant="secondary" type="button" onClick={() => setStage('CONFIGURE')}>{t("ui.choose_from_library_626d06")}</Button><Button variant="secondary" type="button" onClick={onClose}>{t("ui.blank_canvas_manual_79e93a")}</Button></div> : stage === 'CONFIGURE' ? <div className="builder-fields">
      <label>{t("ui.idea_b202bc")}<textarea placeholder={t('placeholder.LibraryView_87_0')} autoFocus aria-label={t("ui.builder_idea_bf36b1")} value={answers.idea} onChange={event => setAnswers({ ...answers, idea: event.target.value })} /></label>
      <Button variant="secondary" type="button" disabled={!answers.idea.trim() || !catalog.length} onClick={() => { setProposal(null); setBlueprintId(suggestBlueprint(answers.idea, catalog).id) }}>{t("ui.suggest_from_library_ae2583")}</Button>
      <label>{t("ui.blueprint_696f52")}<select aria-label={t("ui.builder_blueprint_2d4065")} value={blueprintId} onChange={event => { chosen.current = true; setProposal(null); setBlueprintId(event.target.value) }}>{catalog.map(item => <option key={item.id} value={item.id}>{item.builtIn ? productLabel(item.name) : item.name} {t("ui.v_0bb917")}{item.version}</option>)}</select></label>
      <label>{t("ui.goal_cdbf69")}<select value={answers.goal} onChange={event => { goalChosen.current = true; setAnswers({ ...answers, goal: event.target.value as BuilderAnswers['goal'] }) }}>{['DISCOVER', 'BUILD', 'INVESTIGATE', 'REVIEW'].map(value => <option key={value} value={value}>{enumLabel(value)}</option>)}</select></label>
      {['Research', 'Product'].includes(blueprint?.category ?? '') ? <label>{t("ui.region_d3a008")}<input placeholder={t('placeholder.LibraryView_91_0')} aria-label={t("ui.builder_region_c7452e")} value={answers.region} onChange={event => setAnswers({ ...answers, region: event.target.value })} /></label> : null}
      <label><input type="checkbox" checked={answers.research} onChange={event => setAnswers({ ...answers, research: event.target.checked })} />{t("ui.include_a_manual_research_step_edc8a0")}</label>
      {answers.research ? <p>{t("ui.use_browser_and_explicit_sources_after_apply_a_live_search_c_758be4")}</p> : null}
      {blueprint?.requiredCapabilities.filter(capability => capability !== 'MANUAL_SOURCES').map(capability => <label key={capability}><input type="checkbox" checked={answers.acknowledgedMissing.includes(capability)} onChange={event => setAnswers({ ...answers, acknowledgedMissing: event.target.checked ? [...answers.acknowledgedMissing, capability] : answers.acknowledgedMissing.filter(item => item !== capability) })} />{t("ui.continue_without_81f054")}{' '}{capability} {t("ui.connector_unavailable_e05b9d")}</label>)}
      {blueprint ? <FlowReadiness blueprint={blueprint} detailed/> : null}
      <BuilderRemoteAssist projectId={projectId} answers={answers} disabled={pending} onProposal={value => { resolveBuilderProposal(value, catalog, ['MANUAL_SOURCES'], answers.acknowledgedMissing); setProposal(value); setBlueprintId(value.blueprintId); setError(null) }} />
      <details><summary>{t("ui.optional_structured_proposal_38c02d")}</summary><p>{t("ui.you_can_also_explicitly_paste_a_proposal_you_already_obtaine_05b062")}</p><textarea aria-label={t("ui.structured_builder_proposal_f55d3f")} value={proposalText} onChange={event => setProposalText(event.target.value)} placeholder={t('placeholder.proposal')} /><Button variant="secondary" actionIcon="check" type="button" disabled={pending || !proposalText.trim()} onClick={() => { try { const value = builderProposalSchema.parse(JSON.parse(proposalText)); resolveBuilderProposal(value, catalog, ['MANUAL_SOURCES'], answers.acknowledgedMissing); setProposal(value); setBlueprintId(value.blueprintId); setError(null) } catch (cause) { setProposal(null); setError(cause instanceof Error ? userMessage(cause) : t("ui.invalid_proposal_f21e59")) } }}>{t("ui.validate_proposal_63beb6")}</Button></details>
      {proposal ? <section aria-label={t("ui.validated_builder_proposal_42bb26")} role="status"><p>{t("ui.validated_proposal_preview_changes_before_apply_4e3dec")}</p><p>{proposal.explanation}</p>{proposal.questions.map((question, index) => <p key={index}>{question}</p>)}<Button variant="ghost" type="button" onClick={() => setProposal(null)}>{t("ui.continue_guided_setup_364ffa")}</Button></section> : null}
    </div> : draft ? <><p role="status">{t("ui.draft_value_value_proposed_nodes_canvas_unchanged_dff971", { value0: draft.blueprint.builtIn ? productLabel(draft.blueprint.name) : draft.blueprint.name, value1: draft.blueprint.nodes.length })}</p><BlueprintPreview blueprint={draft.blueprint} /><FlowReadiness blueprint={draft.blueprint} detailed/><p>{draft.answers.idea}</p><ol>{draft.blueprint.nodes.map(node => <li key={node.key}>{productLabel(node.title)} · {productLabel(node.section)}</li>)}</ol></> : null}
    {error ? <p role="alert">{error}</p> : null}
  </NavigationDialog>
}

export function BuilderTrigger({ onClick }: { onClick: () => void }) {
  useLocale()
 return <Button variant="secondary" className="start-builder-trigger" type="button" onClick={onClick}><Blocks size={17} />{t("ui.start_builder_0def73")}</Button> }
