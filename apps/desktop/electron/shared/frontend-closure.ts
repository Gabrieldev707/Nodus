export interface SetupTool { id:string; label:string; state:'AVAILABLE'|'NOT_FOUND'|'UNKNOWN'; authentication:'NOT_CHECKED'; optional:boolean }
export interface HistoryRecord { id:string; projectId:string; kind:'RUN'|'RESULT'; createdAt:string; executor:string; status:string; runId:string }
export interface SourceRelation { kind:'HANDOFF'|'RUN'|'RESULT'|'CONVERSATION'; id:string; createdAt:string }
