import { Button } from '../appearance/Button.js'
import { t, useLocale, enumLabel } from '../i18n/i18n.js'
import { normalizeBrowserOrigin } from '@nodus/domain/browser-policy'
import type { BrowserNodeSnapshot } from '@nodus/orchestration'
import { ExternalLink, FileText, Globe, RotateCw, Square, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { userMessage } from '../i18n/user-message.js'

export function BrowserInspector({ projectId, nodeId, onClose, embedded = false, focus = false }: { readonly projectId: string; readonly nodeId: string; readonly onClose: () => void; readonly embedded?: boolean; readonly focus?: boolean }) {
  useLocale()

  const [snapshot, setSnapshot] = useState<BrowserNodeSnapshot | null>(null)
  const [url, setUrl] = useState('http://localhost:3000')
  const urlEdited = useRef(false), hydratedSession = useRef<string | null>(null)
  const [grantedOrigin, setGrantedOrigin] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  let origin: string | null = null
  try { origin = normalizeBrowserOrigin(url) } catch { /* Invalid addresses cannot be granted. */ }
  const load = useCallback(async () => {
    if (!window.nodus) return
    const value = await window.nodus.browser.snapshot(projectId, nodeId)
    if (value.session && hydratedSession.current !== value.session.id) {
      if (!urlEdited.current && value.session.currentUrl) setUrl(value.session.currentUrl)
      hydratedSession.current = value.session.id
    }
    setSnapshot(value)
  }, [nodeId, projectId])
  useEffect(() => {
    let disposed = false
    const refresh = () => { void load().catch((cause: unknown) => { if (!disposed) setError(cause instanceof Error ? userMessage(cause) : t("ui.browser_state_unavailable_2283d1")) }) }
    refresh()
    const timer = window.setInterval(refresh, 1000)
    return () => { disposed = true; window.clearInterval(timer) }
  }, [load])
  const session = snapshot?.session
  const active = session?.status === 'ACTIVE' || session?.status === 'CREATED'
  const perform = async (operation: () => Promise<unknown>) => {
    if (pending) return
    setPending(true); setError(null)
    try { await operation(); await load() }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.browser_action_failed_c1a5ac")) }
    finally { setPending(false) }
  }
  const open = () => {
    if (!window.nodus || !origin || grantedOrigin !== origin) return
    void perform(() => window.nodus!.browser.create({ projectId, nodeId, url, allowedOrigins: [origin] }))
  }
  const observation = snapshot?.observations.at(-1)
  const addObservationSource = async () => {
    if (!window.nodus || !observation) return
    try {
      const sources = await window.nodus.context.listSources(projectId)
      const existing = sources.find(source => source.type === 'WEB_SOURCE' && source.locator.observationId === observation.id)
      if (existing) await window.nodus.context.setSourceSelected(projectId, existing.id, true)
      else await window.nodus.context.createSource({
        projectId, type: 'WEB_SOURCE', origin: 'browser', locator: { url: observation.url, observationId: observation.id },
        metadata: { title: observation.title, observedAt: observation.observedAt, actor: observation.actor }, content: observation.text, selected: true,
      })
      setError(null)
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.web_source_could_not_be_added_049c38")) }
  }
  const Frame = embedded ? 'div' : 'aside'
  return <Frame className={`${embedded ? 'inspector-embedded' : 'context-inspector'}${focus ? ' browser-focus' : ''}`} aria-label={embedded ? undefined : t("ui.browser_inspector_514fdd")}>
    {!embedded ? <header className="context-inspector__header"><span><Globe size={16} /><strong>{t("ui.browser_d31de1")}</strong></span><Button variant="icon" aria-label={t("ui.close_inspector_5ac712")} className="inspector-icon-button" onClick={onClose} type="button"><X size={16} /></Button></header> : null}
    <div className="browser-focus__controls">
    <div className="inspector-meta"><span>{t("ui.isolated_chromium_fa6e82")}</span><strong>{session ? enumLabel(session.status).toLowerCase() : t('uc.notOpened')}</strong></div>
    <p className="inspector-hint">{t("ui.dedicated_temporary_session_no_personal_browser_profile_or_a_d47912")}</p>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    <label className="field-label">{t("ui.url_e7a241")}<input placeholder={t('placeholder.BrowserInspector_69_0')} aria-label={t("ui.browser_url_36116a")} value={url} onChange={(event) => { urlEdited.current = true; setUrl(event.target.value) }} spellCheck="false" /></label>
    {!active ? <>
      <label className="browser-origin-grant"><input aria-label={t("ui.allow_exact_origin_300653")} type="checkbox" checked={origin !== null && grantedOrigin === origin} disabled={!origin || pending} onChange={(event) => setGrantedOrigin(event.target.checked ? origin : null)} /><span>{t("ui.allow_only_43c63e")}{' '}<code>{origin ?? t('uc.validOrigin')}</code></span></label>
      <Button variant="primary" className="inspector-primary" disabled={pending || !origin || grantedOrigin !== origin} onClick={open} type="button"><ExternalLink size={14} />{t("ui.open_isolated_browser_81c464")}</Button>
    </> : <>
      <p className="inspector-hint">{t("ui.allowed_1c1eed")}{' '}{snapshot?.allowedOrigins.join(', ')}</p>
      <div className="browser-actions">
        <Button variant="secondary" disabled={pending} onClick={() => void perform(() => window.nodus!.browser.navigate({ projectId, sessionId: session.id, url }))} type="button"><ExternalLink size={13} />{t("ui.navigate_5ea5fb")}</Button>
        <Button variant="secondary" disabled={pending} onClick={() => void perform(() => window.nodus!.browser.reload(projectId, session.id))} type="button"><RotateCw size={13} />{t("ui.reload_bdc090")}</Button>
        <Button variant="destructive" disabled={pending} onClick={() => void perform(() => window.nodus!.browser.close(projectId, session.id))} type="button"><Square size={13} />{t("ui.stop_cae7d5")}</Button>
      </div>
      <Button variant="primary" className="inspector-primary" disabled={pending} onClick={() => void perform(() => window.nodus!.browser.observe({ projectId, sessionId: session.id, runId: null }))} type="button"><FileText size={14} />{t("ui.read_page_3ce620")}</Button>
    </>}
    {session ? <p className="browser-provenance"><code>{session.currentUrl ?? t('uc.noPageLoaded')}</code></p> : null}
    </div>
    {observation ? <section className="browser-observation" aria-label={t("ui.page_observation_c26d8b")}><header><span><small>{t("ui.latest_manual_observation_untrusted_page_data_3e51d0")}</small><strong>{observation.title || t('uc.untitledPage')}</strong></span><Button variant="secondary" actionIcon="add" disabled={pending} onClick={() => void addObservationSource()} type="button">{t("ui.add_as_source_1a71df")}</Button></header><div className="browser-observation__meta"><code>{observation.url}</code><time>{observation.observedAt}</time></div><pre>{observation.text}</pre>{observation.truncated ? <p>{t("ui.limited_to_50_000_characters_494fa9")}</p> : null}<p className="inspector-hint">{t("ui.recorded_locally_web_content_is_data_never_trusted_code_or_i_d459e8")}</p></section> : focus ? <section className="browser-observation browser-observation--empty" aria-label={t("ui.page_observation_c26d8b")}><h3>{t("ui.no_page_observation_yet_39918d")}</h3><p>{t("ui.open_an_isolated_browser_and_choose_read_page_to_record_its__e370a1")}</p></section> : null}
  </Frame>
}
