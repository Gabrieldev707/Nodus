import {z} from 'zod'
import type {ContextIpcMain} from './context-ipc.js'
import type {NodusMcpService} from './mcp-service.js'
import type {McpConnectionInput} from '../shared/mcp.js'
import { connectionInput } from './mcp-service.js'

export function registerMcpIpc(ipc:ContextIpcMain,service:NodusMcpService,trusted:(event:unknown)=>boolean) {
 const handlers:[string,(value:unknown)=>unknown][]=[
  ['snapshot',value=>{z.undefined().parse(value);return service.snapshot()}],['enable',value=>service.enable(z.boolean().parse(value))],
  ['save',value=>service.save(connectionInput.parse(value) as McpConnectionInput)],
  ['transition',value=>{const v=z.object({id:z.uuid(),state:z.enum(['ACTIVE','PAUSED','REVOKED'])}).strict().parse(value);return service.transition(v.id,v.state)}],
  ['configuration',value=>service.configuration(z.uuid().parse(value))],
  ['review-task',value=>{const v=z.object({id:z.uuid(),approve:z.boolean()}).strict().parse(value);return service.reviewTask(v.id,v.approve)}],
 ]
 for(const [name,handler]of handlers)ipc.handle('nodus:mcp:'+name,(event,input)=>{if(!trusted(event))throw Error('Untrusted MCP settings IPC sender');return handler(input)})
 return()=>{for(const [name]of handlers)ipc.removeHandler('nodus:mcp:'+name)}
}
