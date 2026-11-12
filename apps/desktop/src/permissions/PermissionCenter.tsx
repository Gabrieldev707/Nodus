import { Button } from '../appearance/Button.js'
import { t, useLocale, enumLabel, productLabel } from '../i18n/i18n.js'
import { useCallback, useEffect, useState } from 'react'
import { permissionCapabilities, permissionCapabilityLabels, type PermissionCapability, type PermissionDecision, type PermissionRequest, type PermissionRule, type PermissionScope } from '@nodus/domain'
import { ShieldCheck, Trash2 } from 'lucide-react'

import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { subscribePermissionRefresh } from './permission-refresh.js'
import { userMessage } from '../i18n/user-message.js'

type Snapshot = { readonly pending: PermissionRequest[]; readonly recent: PermissionRequest[]; readonly rules: PermissionRule[] }

function contextRows(request: PermissionRequest) {
  return [['Project', request.projectId], ['Session', request.workSessionId], ['Node', request.nodeId], ['Run', request.runId]] as const
}

export function PermissionRequests({ projectId, compact = false, highlightId = null, onChanged, quiet = false, resource, nodeId, terminalSessionId }: { projectId: string | null; compact?: boolean; highlightId?: string | null | undefined; onChanged?: () => void; quiet?:boolean; resource?:string; nodeId?:string; terminalSessionId?:string }) {
  useLocale()

  const pt=useLocale()==='pt-BR'
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState<string | null>(null)
  const refresh = useCallback(async () => { if (!window.nodus) return; try { setSnapshot(await window.nodus.permissions.snapshot(projectId)); setError(null) } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.permissions_unavailable_bf8f12")) } }, [projectId])
  useEffect(() => window.nodus ? subscribePermissionRefresh(() => { void refresh() }, window.nodus.notifications.onChanged) : undefined, [refresh])
  const resolve = async (request: PermissionRequest, decision: 'ALLOW' | 'DENY', scope: PermissionScope | null) => {
    setBusy(request.id); try { await window.nodus?.permissions.resolve({ requestId: request.id, decision, persistScope: scope }); await refresh(); onChanged?.() } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.decision_failed_fdcbbb")) } finally { setBusy(null) }
  }
  const requests=snapshot?.pending.filter(request=>(resource===undefined||request.resource===resource)&&(nodeId===undefined||request.nodeId===nodeId)&&(terminalSessionId===undefined||request.sessionId===terminalSessionId))??[]
  if(quiet&&!requests.length&&!error)return null
  return <section className={'permission-requests' + (compact ? ' permission-requests--compact' : '')} aria-label={t("ui.pending_permission_requests_433074")}>
    {error ? <p role="alert" className="permission-error">{error}</p> : null}
    {!requests.length ? <p className="permission-empty">{t("ui.no_pending_requests_4c963f")}</p> : null}
    {requests.map(request => <article key={request.id} className="permission-card" data-highlighted={request.id === highlightId}>
      <header><ShieldCheck /><span><small>{productLabel(permissionCapabilityLabels[request.capability])}</small><strong>{describe(request, pt).title}</strong></span><em>{pt?'Aguardando você':'Awaiting you'}</em></header>
      {describe(request, pt).known ? <p>{describe(request, pt).body}</p> : <><code>{request.resource}</code><p>{request.reason}</p></>}
      <details className="permission-context"><summary>{t("ui.request_context_b9c115")}</summary><code>{request.capability}</code><code>{request.resource}</code><dl>{contextRows(request).filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{productLabel(label)}</dt><dd><code>{value}</code></dd></div>)}</dl></details>
      <p className="permission-duration">{t("hp.permissionOnce")}</p><div className="permission-primary-actions"><Button variant="secondary" disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'DENY', null)}>{t("ui.deny_once_45b82e")}</Button><Button variant="primary" actionIcon="check" className="permission-allow" disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'ALLOW', null)}>{t("ui.allow_once_168511")}</Button></div>
      <details><summary>{t("ui.remember_decision_0cc4ee")}</summary><div className="permission-scope-actions">
        {([['RUN', request.runId], ['NODE', request.nodeId], ['SESSION', request.workSessionId], ['PROJECT', request.projectId]] as const).filter(([, id]) => id).map(([scope]) => <div key={scope}><span>{enumLabel(scope).toLowerCase()}</span><Button variant="secondary" disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'DENY', scope)}>{t("ui.deny_05a2d7")}</Button><Button variant="secondary" disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'ALLOW', scope)}>{t("ui.allow_e213c1")}</Button></div>)}
      </div></details>
    </article>)}
  </section>
}

const executorNames: Readonly<Record<string, string>> = { codex: 'Codex', claude: 'Claude Code' }
const providerNames: Readonly<Record<string, string>> = { CHATGPT: 'ChatGPT', OPENAI: 'OpenAI', ANTHROPIC: 'Claude', GEMINI: 'Gemini' }
/** Plain-language title and body for the requests people meet in normal use; anything else shows the core's own text. */
function describe(request: { readonly resource: string; readonly action: string; readonly reason: string }, pt: boolean): { readonly title: string; readonly body: string; readonly known: boolean } {
  if (request.resource.startsWith('agent-terminal:')) return { known: true, title: pt ? 'Abrir terminal do agente' : 'Open agent terminal', body: pt ? 'Permitir que a CLI do agente seja iniciada na pasta deste projeto. As ações seguintes usam as permissões da própria CLI.' : 'Allow the agent CLI to start in this project folder. Subsequent actions use the CLI’s own permissions.' }
  if (request.resource.startsWith('executor:')) { const name = executorNames[request.resource.slice(9)] ?? request.resource.slice(9); return { known: true, title: pt ? `Executar ${name}` : `Run ${name}`, body: pt ? `Rodar ${name} uma vez com a tarefa e o contexto que você revisou, sem terminal, na pasta deste projeto.` : `Run ${name} once with the task and context you reviewed, without a terminal, in this project folder.` } }
  const api = /^conversation-api:([A-Z]+):/u.exec(request.resource)
  if (api) {
    const name = providerNames[api[1]!] ?? api[1]!, counts = /(\d+) recent messages, (\d+) selected references and (\d+) text attachments/u.exec(request.reason)
    const what = counts ? (pt ? `a mensagem atual, ${counts[1]} mensagem(ns) recente(s), ${counts[2]} referência(s) e ${counts[3]} anexo(s) de texto` : `the current message, ${counts[1]} recent message(s), ${counts[2]} reference(s) and ${counts[3]} text attachment(s)`) : (pt ? 'a mensagem atual' : 'the current message')
    const billing = api[1] === 'CHATGPT' ? (pt ? 'O uso conta no seu plano do ChatGPT.' : 'Usage counts against your ChatGPT plan.') : (pt ? 'A cobrança é da API do provedor, separada de assinaturas.' : 'Billing is the provider API’s, separate from subscriptions.')
    return { known: true, title: pt ? `Enviar mensagem ao ${name}` : `Send a message to ${name}`, body: `${pt ? 'Enviar' : 'Send'} ${what}. ${billing}` }
  }
  return { known: false, title: request.action, body: request.reason }
}

export function PermissionCenter({ projectId, projectName, highlightId, onClose }: { projectName?: string | null; projectId: string | null; highlightId?: string | null; onClose: () => void }) {
  useLocale()

  const [snapshot, setSnapshot] = useState<Snapshot | null>(null); const [capability, setCapability] = useState<PermissionCapability>('NETWORK_ACCESS'); const [decision, setDecision] = useState<PermissionDecision>('ASK'); const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => { if (!window.nodus) return; try { setSnapshot(await window.nodus.permissions.snapshot(projectId)); setError(null) } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.permissions_unavailable_bf8f12")) } }, [projectId])
  useEffect(() => { void refresh() }, [refresh])
  return <NavigationDialog size="M" family="permission" title={t("ui.permission_center_30c38b")} onClose={onClose}>
    <p className="permission-trust-intro">{t("hp.permissionTrust")}</p>
    <p><strong>{projectName ?? t("hp.allProjects")}</strong>{" · "}{t("hp.permissionOnce")}</p>
    <details className="technical-details"><summary>{t("ui.details_45989d")}</summary><p>{t("ui.core_owned_decisions_more_specific_rules_override_broader_ru_e0102a")}</p></details>
    <PermissionRequests projectId={projectId} highlightId={highlightId} onChanged={() => void refresh()} />
    <details className="permission-section"><summary>{t("ui.policy_configuration_ec9cd0")}</summary><div className="permission-policy-form"><label>{t("ui.capability_5faf58")}<select value={capability} onChange={event => setCapability(event.target.value as PermissionCapability)}>{permissionCapabilities.map(value => <option key={value} value={value}>{productLabel(permissionCapabilityLabels[value])}</option>)}</select></label><label>{t("ui.global_decision_3c47e1")}<select value={decision} onChange={event => setDecision(event.target.value as PermissionDecision)}><option value="ALLOW">{t("ui.allow_25a277")}</option><option value="ASK">{t("ui.ask_6d6125")}</option><option value="DENY">{t("ui.deny_36aa37")}</option></select></label><Button variant="secondary" actionIcon="save" type="button" onClick={() => void window.nodus?.permissions.saveRule({ capability, decision, scope: 'GLOBAL', scopeId: null }).then(refresh).catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.rule_could_not_be_saved_6b60c3")))}>{t("ui.save_global_rule_f84515")}</Button></div>
      <ul className="permission-rule-list">{snapshot?.rules.map(rule => <li key={rule.id}><span><strong>{productLabel(permissionCapabilityLabels[rule.capability])}</strong><small>{enumLabel(rule.scope)}{rule.scopeId ? ' · ' + rule.scopeId : ''}</small></span><em data-decision={rule.decision}>{enumLabel(rule.decision)}</em><Button variant="icon" type="button" aria-label={t("ui.remove_594895") + rule.capability + t("ui.rule_889fd4")} onClick={() => void window.nodus?.permissions.removeRule(rule.id).then(refresh)}><Trash2 /></Button></li>)}</ul>{!snapshot?.rules.length ? <p>{t("ui.no_explicit_rules_documented_safe_defaults_apply_557641")}</p> : null}
    </details>
    <details className="permission-section"><summary>{t("ui.recent_decisions_c5a7bc")}</summary><ul className="permission-history">{snapshot?.recent.filter(request => request.status !== 'PENDING').map(request => <li key={request.id}><span><strong>{request.action}</strong><code>{request.capability}</code></span><em>{enumLabel(request.status)}</em><small>{request.decisionScope ?? 'ONCE'} · {new Date(request.resolvedAt ?? request.createdAt).toLocaleString()}</small></li>)}</ul>{!snapshot?.recent.some(request => request.status !== 'PENDING') ? <p>{t("ui.no_decisions_recorded_yet_bd117d")}</p> : null}</details>
    {error ? <p role="alert" className="permission-error">{error}</p> : null}
  </NavigationDialog>
}
