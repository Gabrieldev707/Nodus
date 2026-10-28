import { expect,it,vi } from 'vitest'
import { registerConversationIpc,conversationIpcChannels } from './conversation-ipc.js'
it('rejects untrusted, extra-field and malformed timeline requests before Core access',()=>{
 const handlers=new Map<string,(event:unknown,input?:unknown)=>unknown>(), timeline=vi.fn()
 const dispose=registerConversationIpc({handle:(key,value)=>handlers.set(key,value),removeHandler:key=>handlers.delete(key)},{capture:vi.fn(),timeline},event=>event==='trusted')
 const input={projectId:'10000000-0000-4000-8000-000000000001',nodeId:'10000000-0000-4000-8000-000000000002'}
 const handle=handlers.get(conversationIpcChannels.timeline)!
 expect(()=>handle('untrusted',input)).toThrow('Untrusted');expect(()=>handle('trusted',{...input,autoExecute:true})).toThrow();expect(()=>handle('trusted',{...input,nodeId:'../escape'})).toThrow();expect(timeline).not.toHaveBeenCalled()
 handle('trusted',input);expect(timeline).toHaveBeenCalledWith(input.projectId,input.nodeId);dispose();expect(handlers.size).toBe(0)
})
