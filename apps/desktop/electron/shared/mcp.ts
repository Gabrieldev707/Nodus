export type McpAccess = 'READ' | 'ORGANIZE' | 'AGENTS' | 'EXECUTE'
export interface McpConnection {
  id:string; actorId:string; name:string; client:'CLAUDE_CODE'|'OTHER'; projectIds:string[]; access:McpAccess;
  state:'ACTIVE'|'PAUSED'|'REVOKED'; revision:number; createdAt:string; lastSeenAt:string|null; connected:boolean
}
export interface McpActivity {id:string;connectionId:string;actorId:string;actorName:string;projectId:string|null;tool:string;requestId:string|null;status:string;createdAt:string;entityIds:string[]}
export interface McpTask {id:string;connectionId:string;actorId:string;projectId:string;sessionId:string;previewId:string;instruction:string;executor:string;profile:string;model:string|null;workspace:string;sourceCount:number;expiresAt:string;state:'PREPARED'|'REVIEW_REQUESTED'|'APPROVING'|'SUBMITTED'|'DENIED'|'EXPIRED'|'FAILED';runId:string|null;connectionRevision:number;contextText:string;contextComplete:boolean;permissionsText:string}
export interface McpSnapshot {available:boolean;enabled:boolean;reason:string|null;connections:McpConnection[];projects:{id:string;name:string}[];activity:McpActivity[];tasks:McpTask[]}
export interface McpConnectionInput {id?:string;name:string;client:'CLAUDE_CODE'|'OTHER';projectIds:string[];access:McpAccess}
export interface McpBridge {
  snapshot():Promise<McpSnapshot>; enable(enabled:boolean):Promise<McpSnapshot>; save(input:McpConnectionInput):Promise<McpConnection>;
  transition(id:string,state:'ACTIVE'|'PAUSED'|'REVOKED'):Promise<void>; configuration(id:string):Promise<{command:string;json:string}>;
  reviewTask(id:string,approve:boolean):Promise<void>; onMutation(prepare:(id:string)=>Promise<void>,release:(projectId:string|null)=>void):()=>void
}
