import {renderToStaticMarkup} from 'react-dom/server'
import {afterEach, describe, expect, it} from 'vitest'
import {ConnectionsView} from './ConnectionsView.js'
import {GitHubView} from './GitHubView.js'
import {setLocalePreference} from '../i18n/i18n.js'

afterEach(() => setLocalePreference('system'))
describe('truthful external connector availability', () => {
  it.each(['en','pt-BR'] as const)('distinguishes absent connectors from usable local Sources in %s', async locale => {
    await setLocalePreference(locale)
    const html=renderToStaticMarkup(<ConnectionsView onCanvas={()=>undefined} onPermissions={()=>undefined} />)
    expect(html).toContain('Google Drive')
    expect(html).toContain('Google Calendar')
    expect(html).toContain('Gmail')
    expect(html).toContain('GitHub')
    expect(html).toContain(locale==='en'?'Product connector not implemented':'Conector do produto não implementado')
    expect(html).toContain(locale==='en'?'Use explicit Sources':'Usar fontes explícitas')
    expect(html).not.toContain(locale==='en'?'OAuth client and scoped connector are not configured':'Cliente OAuth e conector com escopo não configurados')
    const github=renderToStaticMarkup(<GitHubView project={null} onCanvas={()=>undefined} onConnections={()=>undefined} />)
    expect(github).toContain(locale==='en'?'Browser sign-in cannot enable it':'O login no navegador não o habilita')
  })
})