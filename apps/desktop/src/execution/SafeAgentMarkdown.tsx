import { memo, useState, type ReactNode } from 'react'
import { useLocale } from '../i18n/i18n.js'
import { Button } from '../appearance/Button.js'

/** Deliberately bounded Markdown subset. All source text goes through React escaping.
 * HTML, images, embedded content and automatic external navigation are never enabled. */
export function safeAgentLink(value: string): string | null {
  if (value.length > 2048 || Array.from(value).some(char => /\s/u.test(char) || char.codePointAt(0)! < 32 || char.codePointAt(0) === 127)) return null
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : null } catch { return null }
}
function CopyLink({ label, address }: { label: string; address: string }) {
  const pt = useLocale() === 'pt-BR', [copied,setCopied] = useState(false), [failed,setFailed] = useState(false)
  return <span className="agent-link"><button type="button" title={address} aria-label={(pt ? 'Copiar endereço do link: ' : 'Copy link address: ')+label} onClick={() => { void navigator.clipboard.writeText(address).then(() => { setCopied(true); setFailed(false) },() => setFailed(true)) }}>{label}</button><small>{copied ? (pt ? ' Copiado' : ' Copied') : (pt ? ' · copiar link' : ' · copy link')}</small>{failed ? <code>{address}</code> : null}</span>
}
function inline(text: string, depth = 0): ReactNode {
  if (depth >= 4) return text
  const tokens = /(`[^`\n]+`|\[[^\]\n]{1,500}\]\([^\s)]{1,2048}\)|\*\*[^*\n]+\*\*|(?<!\w)__[^_\n]+__(?!\w)|\*[^*\n]+\*|(?<!\w)_[^_\n]+_(?!\w))/gu
  const result: ReactNode[] = []; let cursor = 0, match: RegExpExecArray | null
  while ((match = tokens.exec(text))) {
    result.push(text.slice(cursor,match.index)); const token = match[0], key = match.index
    if (token[0] === '`') result.push(<code key={key}>{token.slice(1,-1)}</code>)
    else if (token[0] === '[') { const divider = token.indexOf(']('), label = token.slice(1,divider), address = safeAgentLink(token.slice(divider+2,-1)); result.push(address ? <CopyLink key={key} label={label} address={address} /> : <span key={key}>{label} ({token.slice(divider+2,-1)})</span>) }
    else if (token.startsWith('**') || token.startsWith('__')) result.push(<strong key={key}>{inline(token.slice(2,-2),depth+1)}</strong>)
    else result.push(<em key={key}>{inline(token.slice(1,-1),depth+1)}</em>)
    cursor = match.index+token.length
  }
  result.push(text.slice(cursor)); return result
}
function CodeBlock({ text, language }: { text: string; language: string }) {
  const pt = useLocale() === 'pt-BR', [copied,setCopied] = useState(false), [failed,setFailed] = useState(false)
  return <div className="agent-code"><div><small>{language || (pt ? 'Código' : 'Code')}</small><Button variant="ghost" onClick={() => { void navigator.clipboard.writeText(text).then(() => { setCopied(true); setFailed(false) },() => setFailed(true)) }}>{copied ? (pt ? 'Copiado' : 'Copied') : (pt ? 'Copiar código' : 'Copy code')}</Button>{failed ? <small role="status">{pt ? 'Selecione o código para copiar.' : 'Select the code to copy.'}</small> : null}</div><pre tabIndex={0}><code>{text}</code></pre></div>
}
function renderBlocks(text: string): ReactNode[] {
  const lines = text.replaceAll('\r\n','\n').split('\n'), nodes: ReactNode[] = []
  for (let i = 0; i < lines.length;) {
    const line = lines[i]!, key = i, fence = /^\s{0,3}(`{3,}|~{3,})(.*)$/u.exec(line)
    if (fence) { const content: string[] = [], marker = fence[1]!; i++; while (i < lines.length && !(new RegExp('^\\s{0,3}'+marker[0]+'{'+marker.length+',}\\s*$','u')).test(lines[i]!)) content.push(lines[i++]!); if (i < lines.length) i++; const info = fence[2]!.trim(); nodes.push(<CodeBlock key={key} text={content.join('\n')} language={/^[A-Za-z0-9_+.-]{1,32}$/u.test(info) ? info : ''} />); continue }
    if (!line.trim()) { i++; continue }
    const heading = /^(#{1,6})\s+(.+)$/u.exec(line)
    if (heading) { const title = inline(heading[2]!); nodes.push(heading[1]!.length <= 2 ? <h3 key={key}>{title}</h3> : <h4 key={key}>{title}</h4>); i++; continue }
    const list = /^\s{0,3}([-+*]|\d+[.)])\s+(.+)$/u.exec(line)
    if (list) { const ordered = /^\d/u.test(list[1]!), items: ReactNode[] = []; while (i < lines.length) { const item = /^\s{0,3}([-+*]|\d+[.)])\s+(.+)$/u.exec(lines[i]!); if (!item || /^\d/u.test(item[1]!) !== ordered) break; items.push(<li key={i}>{inline(item[2]!)}</li>); i++ } nodes.push(ordered ? <ol key={key} start={Number.parseInt(list[1]!,10)}>{items}</ol> : <ul key={key}>{items}</ul>); continue }
    const paragraph = [line]; i++; while (i < lines.length && lines[i]!.trim() && !/^\s{0,3}(`{3,}|~{3,}|#{1,6}\s|[-+*]\s|\d+[.)]\s)/u.test(lines[i]!)) paragraph.push(lines[i++]!); nodes.push(<p key={key}>{inline(paragraph.join('\n'))}</p>)
  }
  return nodes
}
export const SafeAgentMarkdown = memo(function SafeAgentMarkdown({ text }: { text: string }) { return <div className="agent-markdown">{renderBlocks(text)}</div> })
