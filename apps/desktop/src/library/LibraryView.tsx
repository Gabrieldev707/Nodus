import { builderProposalSchema, layoutBlueprint, resolveBuilderProposal, suggestBlueprint, type Blueprint, type BuilderAnswers, type BuilderDraft, type BuilderProposal, type LibraryPath } from '@nodus/domain'
import { useEffect, useRef, useState } from 'react'
import { Blocks, Heart } from 'lucide-react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { BuilderRemoteAssist } from './BuilderRemoteControls.js'
import './library.css'

export function BlueprintPreview({ blueprint }: { blueprint: Blueprint }) {
  const positions = layoutBlueprint(blueprint)
  const width = Math.max(...[...positions.values()].map(point => point.x)) + 480
  const height = Math.max(...[...positions.values()].map(point => point.y)) + 380
  return <svg className="blueprint-preview" viewBox={`-20 -20 ${width + 40} ${height + 40}`} role="img" aria-label={`${blueprint.name}: ${blueprint.nodes.length} steps, ${blueprint.connections.length} relationships`}>
    {blueprint.connections.map(edge => { const source = positions.get(edge.source)!, target = positions.get(edge.target)!; return <path key={`${edge.source}:${edge.target}`} d={`M${source.x + 420},${source.y + 170} L${target.x},${target.y + 170}`} fill="none" stroke="currentColor" strokeWidth="12" strokeDasharray={edge.semantic === 'REFERENCE' || edge.semantic === 'EVIDENCE' ? '20 16' : undefined} /> })}
    {blueprint.nodes.map(node => { const point = positions.get(node.key)!; return <rect key={node.key} x={point.x} y={point.y} width="420" height="340" rx="28" fill="var(--surface)" stroke="currentColor" strokeWidth="10" /> })}
  </svg>
}

export function LibraryView({ projectId, onUse, onCanvas }: { projectId: string | null; onUse: (blueprint: Blueprint) => void; onCanvas: () => void }) {
  const [catalog, setCatalog] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['library']['catalog']>> | null>(null)
  const [tab, setTab] = useState('Discover'), [search, setSearch] = useState(''), [category, setCategory] = useState('All')
  const [preview, setPreview] = useState<Blueprint | null>(null), [error, setError] = useState<string | null>(null), [pending, setPending] = useState(false)
  const [editName, setEditName] = useState(''), [editDescription, setEditDescription] = useState('')
  useEffect(() => { setEditName(preview?.name ?? ''); setEditDescription(preview?.description ?? '') }, [preview])
  const refresh = async () => { if (window.nodus) setCatalog(await window.nodus.library.catalog()) }
  useEffect(() => { void refresh().catch(() => setError('Library could not be loaded. Retry to preserve your local work.')) }, [])
  const action = async (operation: () => Promise<unknown>) => { if (pending) return; setPending(true); setError(null); try { await operation(); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Library action failed') } finally { setPending(false) } }
  const blueprints = (catalog?.blueprints ?? []).filter(item => (tab !== 'Favorites' || catalog?.favorites.includes(item.id)) && (tab !== 'My Library' || !item.builtIn) && (category === 'All' || item.category === category) && `${item.name} ${item.description} ${item.tags.join(' ')}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()))
  return <section className="library-view" aria-label="Library">
    <header><div><h2>Library</h2><p>Reusable structures. Preview a Blueprint, then create an editable Path.</p></div><button type="button" onClick={onCanvas}>Return to Canvas</button></header>
    <nav aria-label="Library sections">{['Discover', 'Blueprints', 'Recipes', 'Favorites', 'My Library'].map(name => <button key={name} type="button" aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}</nav>
    <div className="library-filters"><label>Search<input aria-label="Search Library" value={search} onChange={event => setSearch(event.target.value)} /></label><label>Category<select value={category} onChange={event => setCategory(event.target.value)}><option>All</option>{[...new Set(catalog?.blueprints.map(item => item.category))].map(name => <option key={name}>{name}</option>)}</select></label></div>
    {error ? <p role="alert">{error}<button type="button" onClick={() => void action(refresh)}>Retry</button></p> : null}
    <div className="library-grid">{tab === 'Recipes' ? catalog?.recipes.filter(recipe => `${recipe.name} ${recipe.description}`.toLocaleLowerCase().includes(search.toLocaleLowerCase())).map(recipe => <article key={recipe.id} className="library-card"><strong>{recipe.name}</strong><small>{recipe.primitive.toLowerCase()} · v{recipe.version}</small><p>{recipe.description}</p><small>Inputs: {recipe.inputs.join(', ')} · Outputs: {recipe.outputs.join(', ')}</small></article>) : blueprints.map(blueprint => <article key={blueprint.id} className="library-card" data-path-color={blueprint.color}>
      <BlueprintPreview blueprint={blueprint} /><header><strong>{blueprint.name}</strong><button type="button" className="icon-button" aria-label={`${catalog?.favorites.includes(blueprint.id) ? 'Unfavorite' : 'Favorite'} ${blueprint.name}`} aria-pressed={catalog?.favorites.includes(blueprint.id)} disabled={pending} onClick={() => void action(() => window.nodus!.library.favorite(blueprint.id, !catalog?.favorites.includes(blueprint.id)))}><Heart size={16} fill={catalog?.favorites.includes(blueprint.id) ? 'currentColor' : 'none'} /></button></header>
      <p>{blueprint.description}</p><small>{blueprint.category} · {blueprint.nodes.length} steps · v{blueprint.version}</small>{blueprint.optionalCapabilities.length ? <small>Optional: {blueprint.optionalCapabilities.join(', ')} · manual Sources available</small> : null}<button type="button" onClick={() => setPreview(blueprint)}>Preview</button>
    </article>)}</div>
    {catalog && tab !== 'Recipes' && !blueprints.length ? <p>No matching Blueprints.</p> : null}
    {preview ? <NavigationDialog title={preview.name} onClose={() => setPreview(null)}><BlueprintPreview blueprint={preview} /><p>{preview.description}</p><ol>{preview.nodes.map(node => <li key={node.key}>{node.title} · {node.section}</li>)}</ol><p>Inserts local structure only. Provider connections, research and execution require separate explicit actions.</p><button type="button" disabled={!projectId || pending} onClick={() => { onUse(preview); setPreview(null) }}>Configure Path</button><button type="button" disabled={pending} onClick={() => void action(() => window.nodus!.library.duplicateDefinition(preview.id, preview.version))}>Duplicate to My Library</button>{!preview.builtIn ? <><details><summary>Edit Blueprint metadata</summary><label>Name<input maxLength={200} value={editName} onChange={event => setEditName(event.target.value)} /></label><label>Description<textarea maxLength={2000} value={editDescription} onChange={event => setEditDescription(event.target.value)} /></label><button type="button" disabled={pending || !editName.trim()} onClick={() => void action(async () => { const saved = await window.nodus!.library.saveDefinition({ ...preview, version: preview.version + 1, name: editName, description: editDescription }); setPreview(saved) })}>Save new version</button><p>Existing Paths and earlier versions retain their original definition.</p></details><button type="button" disabled={pending} onClick={() => void action(async () => { await window.nodus!.library.deleteDefinition(preview.id); setPreview(null) })}>Remove from My Library</button></> : null}{!projectId ? <p>Open a project to configure a Path.</p> : null}</NavigationDialog> : null}
  </section>
}

const defaults: BuilderAnswers = { idea: '', region: '', goal: 'BUILD', research: false, acknowledgedMissing: [] }
export function StartBuilder({ projectId, initialBlueprint, beforePreview, onApplied, onClose }: { projectId: string; initialBlueprint?: Blueprint | null; beforePreview: () => Promise<void>; onApplied: (path: LibraryPath) => Promise<void>; onClose: () => void }) {
  const [catalog, setCatalog] = useState<Blueprint[]>([]), [blueprintId, setBlueprintId] = useState(initialBlueprint?.id ?? 'web_app')
  const [answers, setAnswers] = useState<BuilderAnswers>(defaults), [draft, setDraft] = useState<BuilderDraft | null>(null)
  const [stage, setStage] = useState<'ENTRY' | 'CONFIGURE' | 'PREVIEW'>(initialBlueprint ? 'CONFIGURE' : 'ENTRY')
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null)
  const [proposal, setProposal] = useState<BuilderProposal | null>(null), [proposalText, setProposalText] = useState('')
  const applied = useRef(false)
  useEffect(() => {
    let active = true
    void Promise.all([window.nodus!.library.catalog(), window.nodus!.library.drafts(projectId)]).then(([value, drafts]) => {
      if (!active) return; setCatalog(value.blueprints)
      if (!initialBlueprint && drafts[0]) {
        const saved = drafts[0]; setAnswers(saved.answers); setBlueprintId(saved.blueprint.id); setDraft(saved); setStage('CONFIGURE')
        const addedResearch = saved.answers.research && !value.blueprints.find(item => item.id === saved.blueprint.id)?.nodes.some(node => node.key === 'manual_research')
        setProposal({ blueprintId: saved.blueprint.id, blueprintVersion: saved.blueprint.version, explanation: 'Restored local draft structure.', questions: [], nodes: saved.blueprint.nodes.filter(node => !addedResearch || node.key !== 'manual_research'), connections: saved.blueprint.connections.filter(edge => !addedResearch || edge.source !== 'manual_research' && edge.target !== 'manual_research') })
      }
    }).catch(() => { if (active) setError('Builder state could not load. Retry opening the guided setup.') })
    return () => { active = false }
  }, [initialBlueprint, projectId])
  const blueprint = catalog.find(item => item.id === blueprintId)
  const preview = async () => {
    if (!blueprint || pending) return; setPending(true); setError(null)
    try {
      await beforePreview()
      const next = await window.nodus!.library.propose({ projectId, blueprintId, blueprintVersion: proposal?.blueprintVersion ?? blueprint.version, answers, ...(draft ? { draftId: draft.id } : {}), ...(proposal ? { proposal } : {}) })
      setDraft(next); setStage('PREVIEW')
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Draft could not be prepared') }
    finally { setPending(false) }
  }
  const apply = async () => {
    if (!draft || pending || applied.current) return; applied.current = true; setPending(true); setError(null)
    try { const result = await window.nodus!.library.apply(projectId, draft.id); await onApplied(result.path); onClose() }
    catch (cause) { applied.current = false; setError(cause instanceof Error ? cause.message : 'Apply failed. Preview again if Canvas changed.') }
    finally { setPending(false) }
  }
  return <NavigationDialog title="Start Builder" onClose={() => { if (!pending) onClose() }}>
    <p>Guided setup · works offline · no model or automatic execution</p>
    {stage === 'ENTRY' ? <div className="builder-entry"><button type="button" onClick={() => setStage('CONFIGURE')}>Describe an idea</button><button type="button" onClick={() => setStage('CONFIGURE')}>Choose from Library</button><button type="button" onClick={onClose}>Blank Canvas / manual</button></div> : stage === 'CONFIGURE' ? <div className="builder-fields">
      <label>Idea<textarea aria-label="Builder idea" value={answers.idea} onChange={event => setAnswers({ ...answers, idea: event.target.value })} /></label>
      <button type="button" disabled={!answers.idea.trim() || !catalog.length} onClick={() => { setProposal(null); setBlueprintId(suggestBlueprint(answers.idea, catalog).id) }}>Suggest from Library</button>
      <label>Blueprint<select aria-label="Builder Blueprint" value={blueprintId} onChange={event => { setProposal(null); setBlueprintId(event.target.value) }}>{catalog.map(item => <option key={item.id} value={item.id}>{item.name} · v{item.version}</option>)}</select></label>
      <label>Goal<select value={answers.goal} onChange={event => setAnswers({ ...answers, goal: event.target.value as BuilderAnswers['goal'] })}>{['DISCOVER', 'BUILD', 'INVESTIGATE', 'REVIEW'].map(value => <option key={value}>{value}</option>)}</select></label>
      <label>Region<input aria-label="Builder region" value={answers.region} onChange={event => setAnswers({ ...answers, region: event.target.value })} /></label>
      <label><input type="checkbox" checked={answers.research} onChange={event => setAnswers({ ...answers, research: event.target.checked })} />Include a manual research step</label>
      {answers.research ? <p>Use Browser and explicit Sources after Apply. A live search connector is not configured; no research is started by this choice.</p> : null}
      {blueprint?.requiredCapabilities.filter(capability => capability !== 'MANUAL_SOURCES').map(capability => <label key={capability}><input type="checkbox" checked={answers.acknowledgedMissing.includes(capability)} onChange={event => setAnswers({ ...answers, acknowledgedMissing: event.target.checked ? [...answers.acknowledgedMissing, capability] : answers.acknowledgedMissing.filter(item => item !== capability) })} />Continue without {capability} · connector unavailable</label>)}
      <BuilderRemoteAssist projectId={projectId} answers={answers} disabled={pending} onProposal={value => { resolveBuilderProposal(value, catalog, ['MANUAL_SOURCES'], answers.acknowledgedMissing); setProposal(value); setBlueprintId(value.blueprintId); setError(null) }} />
      <details><summary>Optional structured proposal</summary><p>You can also explicitly paste a proposal you already obtained. Only valid Library and Recipe IDs are accepted; no prose, tools or commands can change Canvas.</p><textarea aria-label="Structured Builder proposal" value={proposalText} onChange={event => setProposalText(event.target.value)} placeholder={'{"blueprintId":"web_app","blueprintVersion":1,"explanation":"...","questions":[]}'} /><button type="button" disabled={pending || !proposalText.trim()} onClick={() => { try { const value = builderProposalSchema.parse(JSON.parse(proposalText)); resolveBuilderProposal(value, catalog, ['MANUAL_SOURCES'], answers.acknowledgedMissing); setProposal(value); setBlueprintId(value.blueprintId); setError(null) } catch (cause) { setProposal(null); setError(cause instanceof Error ? cause.message : 'Invalid proposal') } }}>Validate proposal</button></details>
      {proposal ? <section aria-label="Validated Builder proposal" role="status"><p>Validated proposal · Preview Changes before Apply</p><p>{proposal.explanation}</p>{proposal.questions.map((question, index) => <p key={index}>{question}</p>)}<button type="button" onClick={() => setProposal(null)}>Continue guided setup</button></section> : null}
      <button disabled={pending || !blueprint} type="button" onClick={() => void preview()}>Preview Changes</button>
    </div> : draft ? <><p role="status">DRAFT · {draft.blueprint.name} · {draft.blueprint.nodes.length} proposed nodes · Canvas unchanged</p><BlueprintPreview blueprint={draft.blueprint} /><p>{draft.answers.idea}</p><ol>{draft.blueprint.nodes.map(node => <li key={node.key}>{node.title} · {node.section}</li>)}</ol><button type="button" disabled={pending} onClick={() => void apply()}>Apply</button><button type="button" disabled={pending} onClick={() => setStage('CONFIGURE')}>Back</button></> : null}
    {stage !== 'ENTRY' ? <button type="button" disabled={pending} onClick={() => { void (async () => { setPending(true); try { if (draft) await window.nodus!.library.discardDraft(projectId, draft.id); setAnswers(defaults); setDraft(null); setProposal(null); setProposalText(''); setStage('ENTRY'); setError(null) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Reset failed') } finally { setPending(false) } })() }}>Reset</button> : null}<button type="button" disabled={pending} onClick={onClose}>Cancel</button>
    {error ? <p role="alert">{error}</p> : null}
  </NavigationDialog>
}

export function BuilderTrigger({ onClick }: { onClick: () => void }) { return <button className="start-builder-trigger" type="button" onClick={onClick}><Blocks size={17} />Start Builder</button> }
