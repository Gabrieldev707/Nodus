import fs from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import console from 'node:console'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..')
const out = process.env.EV15G_INVENTORY_OUTPUT
if (!out) throw new Error('Explicit owned EV15G_INVENTORY_OUTPUT required')
const ts = createRequire(repo + '/package.json')('typescript')
const walk = async dir => (await Promise.all((await fs.readdir(dir, { withFileTypes: true })).map(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]))).flat()
const en = JSON.parse(await fs.readFile(repo + '/apps/desktop/src/i18n/en.json', 'utf8'))
const pt = JSON.parse(await fs.readFile(repo + '/apps/desktop/src/i18n/pt-BR.json', 'utf8'))
const controls = [], overlays = [], messages = [], used = new Set(), untranslatedOptions = []
const files = (await walk(repo + '/apps/desktop/src')).filter(f => /\.(tsx|ts)$/.test(f) && !/\.test\./.test(f) && !f.endsWith('env.d.ts')).sort()
for (const file of files) {
  const code = await fs.readFile(file, 'utf8'), source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, file.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
  const relative = path.relative(repo, file).replaceAll('\\', '/')
  const location = n => ({ file: relative, line: source.getLineAndCharacterOfPosition(n.getStart(source)).line + 1 })
  function textOf(n) { return n.getText(source).replace(/\s+/g, ' ').slice(0, 900) }
  function classification(text, n) {
    if (/data-render-count|console\.(?:log|debug)|render counter/.test(text)) return 'DEBUG_ONLY'
    let parent = n.parent
    for (let depth = 0; parent && depth < 5; depth++, parent = parent.parent) {
      if (ts.isJsxElement(parent) && ['pre', 'code'].includes(parent.openingElement.tagName.getText(source))) return 'ADVANCED_DETAIL'
    }
    return /\b(?:JSON|IPC|SHA256|schema|SQL|stdout|stderr|API key|tokens|NETWORK_ACCESS|RUN_EXECUTOR|NODUS_|serialization|provenance|lineage)\b|\{value\d+\}/i.test(text) ? 'ADVANCED_DETAIL' : 'USER_FACING'
  }
  function visit(n) {
    if (ts.isCallExpression(n) && n.expression.getText(source) === 't' && n.arguments[0] && ts.isStringLiteral(n.arguments[0])) {
      const key = n.arguments[0].text; used.add(key)
      messages.push({ ...location(n), origin: 'catalogue', key, en: en[key] ?? null, ptBR: pt[key] ?? null, classification: classification(en[key] ?? key, n) })
    }
    if (ts.isJsxText(n) && n.text.trim()) messages.push({ ...location(n), origin: 'literal', text: n.text.trim().replace(/\s+/g, ' '), classification: classification(n.text, n) })
    if (ts.isJsxAttribute(n) && ['title', 'aria-label', 'placeholder', 'alt', 'label'].includes(n.name.getText(source)) && n.initializer && ts.isStringLiteral(n.initializer)) messages.push({ ...location(n), origin: 'literal-attribute', text: n.initializer.text, classification: classification(n.initializer.text, n) })
    if (ts.isJsxOpeningElement(n) || ts.isJsxSelfClosingElement(n)) {
      const tag = n.tagName.getText(source), attrs = Object.fromEntries(n.attributes.properties.filter(ts.isJsxAttribute).map(a => [a.name.getText(source), a.initializer ? textOf(a.initializer) : true]))
      const role = String(attrs.role ?? '').replaceAll('"', '').replaceAll("'", '')
      const parent = ts.isJsxElement(n.parent) ? n.parent : n
      const body = textOf(parent), calls = [...body.matchAll(/\bt\("([^"]+)"/g)].map(m => m[1]), labels = calls.map(k => en[k]).filter(Boolean)
      const entry = { id: relative + ':' + location(n).line + ':' + controls.length, ...location(n), tag, role: role || null, attributes: attrs, catalogueKeys: calls, englishLabels: labels, sourceCount: 1, dynamicMultiplicity: /\.map\(/.test(parent.parent?.getText(source) ?? ''), runtimeStates: 'UNOBSERVED_BY_STATIC_SCAN', classification: 'USER_FACING' }
      if (['button', 'select', 'input', 'textarea', 'summary'].includes(tag) || ['button', 'tab', 'menuitem', 'combobox', 'checkbox'].includes(role)) {
        const cl = String(attrs.className ?? ''), copy = labels.join(' ') + ' ' + body
        entry.controlType = tag === 'select' ? 'dropdown' : tag === 'summary' ? 'details-trigger' : ['input', 'textarea'].includes(tag) ? 'input' : role === 'tab' ? 'tab' : /filter/i.test(cl) ? 'filter' : /chip/.test(cl) ? 'chip' : /danger|destructive|delete/.test(cl) || /Delete|Remove rule|Revoke/.test(copy) ? 'destructive' : /primary/.test(cl) ? 'primary' : /secondary/.test(cl) ? 'secondary' : /ghost/.test(cl) ? 'ghost' : attrs['aria-label'] && !labels.length ? 'icon' : 'button-unclassified-style'
        entry.stateContracts = { disabled: attrs.disabled ?? null, pressed: attrs['aria-pressed'] ?? null, expanded: attrs['aria-expanded'] ?? null, pending: /pending|loading|busy/i.test(body), hoverFocus: 'CSS_AND_NATIVE_VERIFICATION_REQUIRED' }
        controls.push(entry)
      }
      if (tag === 'dialog' || ['dialog', 'menu', 'menuitem', 'tablist'].includes(role) || /Dialog|Menu|Drawer|Inspector|QuickLook|Popover/.test(tag) || /dialog|popover|menu|drawer|inspector/.test(String(attrs.className ?? ''))) overlays.push({ ...entry, category: role === 'dialog' || tag === 'dialog' || /Dialog/.test(tag) ? 'dialog' : /Menu|menu/.test(tag + role) ? 'menu-pattern' : /Inspector|inspector/.test(tag + String(attrs.className)) ? 'inspector' : /Drawer|drawer/.test(tag) ? 'drawer' : 'popover-or-overlay-pattern', dismissal: 'SOURCE_AND_NATIVE_AUDIT; static inventory is not proof of Escape/focus behavior' })
      if (tag === 'option' && calls.length && !Object.hasOwn(attrs, 'value')) untranslatedOptions.push(location(n))
    }
    ts.forEachChild(n, visit)
  }
  visit(source)
}
const count = (items, key) => items.reduce((a, e) => ({ ...a, [e[key]]: (a[e[key]] ?? 0) + 1 }), {})
const missing = [...used].filter(k => !Object.hasOwn(en, k) || !Object.hasOwn(pt, k))
const result = { rendererFiles: files.length, catalogueKeys: Object.keys(en).length, ptBRKeys: Object.keys(pt).length, directKeysReferenced: used.size, missing, controls: controls.length, controlTypes: count(controls, 'controlType'), overlaySourcePatterns: overlays.length, overlayTypes: count(overlays, 'category'), messages: messages.length, contentClasses: count(messages, 'classification'), residualLiteralOccurrences: messages.filter(m => m.origin.startsWith('literal')).length, localizedOptionsWithoutCanonicalValue: untranslatedOptions, scope: 'Source occurrences/archetypes, not rendered instances, exhaustive state coverage, or a screenshot baseline', excluded: ['user content', 'provider/model identity', 'file/project/path/Git/command identity', 'runtime diagnostics generated outside renderer'] }
await fs.mkdir(out, { recursive: true })
for (const [name, data] of Object.entries({ 'CONTROLS.json': controls, 'BUTTONS.json': controls.filter(c => ['button', 'summary'].includes(c.tag) || ['button', 'tab', 'menuitem'].includes(c.role)), 'OVERLAYS.json': overlays, 'CONTENT_CLASSIFICATION.json': messages, 'I18N_COVERAGE.json': result })) await fs.writeFile(path.join(out, name), JSON.stringify(data, null, 2) + '\n')
if (missing.length || untranslatedOptions.length) throw new Error('Missing translation or implicit translated option identity')
console.log(JSON.stringify(result, null, 2))
