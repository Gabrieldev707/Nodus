import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nodeDisplayTitle, pathDisplayTitle, pathSectionDisplayTitle } from './built-in-titles.js'
import { setLocalePreference } from './i18n.js'
const port={localePreference:async()=> 'en' as const,saveLocalePreference:async()=>{}}
const node={title:'Gather references',nodeType:'BROWSER',configuration:{pathId:'local-path',recipeId:'research',recipeVersion:1}}
const path={originBlueprintId:'product_discovery',originBlueprintVersion:1,name:'Product Discovery'}
beforeEach(async()=>{await setLocalePreference('pt-BR',port)})
afterEach(async()=>{await setLocalePreference('en',port)})
describe('built-in title presentation ownership',()=>{
 it('localizes new flow steps only with matching immutable step provenance',async()=>{
   const flowNode={title:'Select context explicitly',nodeType:'FILES',configuration:{pathId:'local-path',recipeId:'files',recipeVersion:1,originBlueprintId:'flow_conversation_execution',originBlueprintVersion:1,blueprintNodeKey:'step_1'}}
   expect(nodeDisplayTitle(flowNode)).toBe('Selecionar contexto explicitamente')
   expect(nodeDisplayTitle({...flowNode,title:'My own context'})).toBe('My own context')
   expect(nodeDisplayTitle({...flowNode,configuration:{...flowNode.configuration,originBlueprintId:'user_copy'}})).toBe(flowNode.title)
   await setLocalePreference('en',port);expect(nodeDisplayTitle(flowNode)).toBe(flowNode.title)
 })
 it('localizes unchanged built-in recipe titles without modifying persisted configuration',()=>{const original=structuredClone(node);expect(nodeDisplayTitle(node)).toBe('Coletar referências');expect(node).toEqual(original)})
 it('preserves renamed and manual node titles even if they resemble known product labels',()=>{expect(nodeDisplayTitle({...node,title:'Review evidence'})).toBe('Review evidence');expect(nodeDisplayTitle({...node,configuration:{}})).toBe('Gather references');expect(nodeDisplayTitle({...node,configuration:{...node.configuration,recipeVersion:2}})).toBe('Gather references');expect(nodeDisplayTitle({...node,nodeType:'NOTE'})).toBe('Gather references')})
 it('localizes only the matching immutable Blueprint name and its known sections',()=>{expect(pathDisplayTitle(path)).not.toBe(path.name);expect(pathSectionDisplayTitle(path,'Understand')).not.toBe('Understand');expect(pathSectionDisplayTitle(path,'Minha seção café')).toBe('Minha seção café');expect(pathDisplayTitle({...path,name:'API Development'})).toBe('API Development');expect(pathDisplayTitle({...path,originBlueprintId:'custom'})).toBe('Product Discovery')})
 it('presents the original names when the language changes back to English',async()=>{expect(nodeDisplayTitle(node)).toBe('Coletar referências');await setLocalePreference('en',port);expect(nodeDisplayTitle(node)).toBe('Gather references');expect(pathDisplayTitle(path)).toBe('Product Discovery')})
})
