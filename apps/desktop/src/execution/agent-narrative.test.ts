import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import type {AgentResponse} from '@nodus/domain'
import {AgentNarrative} from './AgentNarrative.js'
const response:AgentResponse={id:'response',projectId:'project',agentSessionId:'session',runId:'run',vendor:'codex',source:'CODEX_ITEM_COMPLETED_AGENT_MESSAGE',text:'<script>alert("no")</script>',truncated:false,redactions:0,partial:false,messageIds:['item'],createdAt:'2026-10-12T00:00:00.000Z'}
describe('Stored agent narrative presentation',()=>{
 it('renders untrusted agent markup as escaped text without runnable HTML or actions',()=>{const html=renderToStaticMarkup(createElement(AgentNarrative,{response,primary:true}));expect(html).toContain('&lt;script&gt;');expect(html).not.toContain('<script>');expect(html).not.toContain('<a ');expect(html).not.toContain('<button')})
 it('makes the full saved response accessible and labels partial or storage-bounded content',()=>{const html=renderToStaticMarkup(createElement(AgentNarrative,{response:{...response,text:'x'.repeat(12001)+'saved-tail',partial:true,truncated:true},primary:true}));expect(html).toContain('saved-tail');expect(html).toContain('agent-markdown');expect(html).toContain('Partial');expect(/bounded/i.test(html)).toBe(true)})
})
