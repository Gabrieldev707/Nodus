import {renderToStaticMarkup} from 'react-dom/server'
import {afterEach, describe, expect, it} from 'vitest'
import {ConnectionsView} from './ConnectionsView.js'
import {GitHubView} from './GitHubView.js'
import {setLocalePreference, setAdvancedMode} from '../i18n/i18n.js'

afterEach(() => setLocalePreference('system'))
describe('truthful external connector availability', () => {
  it.each(['en','pt-BR'] as const)('distinguishes absent connectors from usable local Sources in %s', async locale => {
    await setLocalePreference(locale)
    const html=renderToStaticMarkup(<ConnectionsView onCanvas={()=>undefined} onPermissions={()=>undefined} onGitHub={()=>undefined} />)
    // Modo simples: o que ainda não existe não aparece como opção.
    expect(html).toContain('GitHub')
    for (const absent of ['Google Drive', 'Google Calendar', 'Gmail']) expect(html).not.toContain(absent)
    expect(html).not.toContain(locale==='en'?'Product connector not implemented':'Conector do produto não implementado')
    // Modo avançado: a lista do que ainda não existe fica visível, com a explicação honesta.
    setAdvancedMode(true)
    const advanced=renderToStaticMarkup(<ConnectionsView onCanvas={()=>undefined} onPermissions={()=>undefined} onGitHub={()=>undefined} />)
    setAdvancedMode(false)
    for (const absent of ['Google Drive', 'Google Calendar', 'Gmail']) expect(advanced).toContain(absent)
    expect(advanced).toContain(locale==='en'?'Product connector not implemented':'Conector do produto não implementado')
    expect(advanced).toContain(locale==='en'?'Use explicit Sources':'Usar fontes explícitas')
    expect(html).not.toContain(locale==='en'?'OAuth client and scoped connector are not configured':'Cliente OAuth e conector com escopo não configurados')
    const github=renderToStaticMarkup(<GitHubView project={null} onCanvas={()=>undefined} onConnections={()=>undefined} />)
    expect(github).toContain(locale==='en'?'Read GitHub context for your project':'Leia o contexto do GitHub para seu projeto')
    expect(github).toContain(locale==='en'?'official GitHub CLI':'GitHub CLI oficial')
    expect(github).not.toContain(locale==='en'?'Connected as':'Conectado como')
  })
})
