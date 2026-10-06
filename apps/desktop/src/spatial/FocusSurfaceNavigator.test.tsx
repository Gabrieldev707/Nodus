import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { emptySessionVisual } from '@nodus/domain'
import { FocusSurfaceNavigator } from './FocusSurfaceNavigator.js'
import { SessionContext } from '../navigation/SessionContext.js'
import type { NodusFlowNode } from '../canvas/canvas-model.js'

const node = (id: string, type: 'TERMINAL' | 'CONVERSATION', title: string, providerId = ''): NodusFlowNode => ({ id, type:'nodus', position:{x:0,y:0}, data:{projectId:'project',title,nodeType:type,configuration:{providerId},operationalStatus:'IDLE',detail:''} })
const actions = {onSwitch:()=>undefined,onCreate:()=>undefined,pending:false}
describe('Focus surface identity', () => {
 it('numbers anonymous terminals without inferring a live process before snapshot', () => {
  const nodes=[node('a','TERMINAL','Terminal'),node('b','TERMINAL','Terminal')]
  const html=renderToStaticMarkup(<FocusSurfaceNavigator node={nodes[1]!} nodes={nodes} {...actions} />)
  expect(html).toContain('Terminal 1'); expect(html).toContain('Terminal 2')
  expect(html).not.toContain('ACTIVE'); expect(html).not.toContain('pid ')
  expect((html.match(/aria-current="page"/g)??[]).length).toBe(1)
 })
 it('distinguishes repeated conversation titles and keeps draft provider identity separate', () => {
  const nodes=[node('a','CONVERSATION','Discuss','chatgpt'),node('b','CONVERSATION','Discuss','gemini')]
  const visual=emptySessionVisual(); visual.conversationDrafts.b={providerId:'claude',selection:'Chosen <excerpt> — ação',instruction:'Review',destinationId:''}
  const context={getVisual:()=>visual,change:()=>undefined,beginMutation:()=>()=>undefined,registerFlush:()=>()=>undefined}
  const html=renderToStaticMarkup(<SessionContext.Provider value={context}><FocusSurfaceNavigator node={nodes[1]!} nodes={nodes} {...actions} /></SessionContext.Provider>)
  expect(html).toContain('Discuss · 1'); expect(html).toContain('Discuss · 2')
  expect(html).toContain('chatgpt'); expect(html).toContain('claude'); expect(html).not.toContain('gemini')
  expect(html).toContain('Chosen &lt;excerpt&gt; — ação')
 })
 it('keeps unrelated node types out of the switcher and disables creation while saving', () => {
  const selected=node('a','CONVERSATION','Conversation')
  const html=renderToStaticMarkup(<FocusSurfaceNavigator node={selected} nodes={[selected,node('b','TERMINAL','Terminal')]} {...actions} pending />)
  expect(html).not.toContain('Terminal'); expect(html).toContain('disabled=""')
 })
})
