import { nativeConversationSchema, nativeMessageSchema, type NativeConversation, type NativeMessage } from '@nodus/domain';
import { createHash } from 'node:crypto';
import type { NodusDatabase } from './database.js';
export class NativeConversationRepository {
    constructor(private readonly database: NodusDatabase) { }
    conversation(id: string): NativeConversation | null { const row = this.database.sqlite.prepare('SELECT record FROM native_conversations WHERE id=?').get(id); return row ? nativeConversationSchema.parse(JSON.parse(String(row['record']))) : null; }
    conversations(projectId: string, nodeId: string): NativeConversation[] { return this.database.sqlite.prepare('SELECT record FROM native_conversations WHERE project_id=? AND node_id=? ORDER BY updated_at DESC,id').all(projectId, nodeId).map(row => nativeConversationSchema.parse(JSON.parse(String(row['record'])))); }
    save(value: NativeConversation) { const item = nativeConversationSchema.parse(value); this.database.sqlite.prepare('INSERT INTO native_conversations(id,project_id,node_id,updated_at,record) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET updated_at=excluded.updated_at,record=excluded.record WHERE native_conversations.project_id=excluded.project_id AND native_conversations.node_id=excluded.node_id').run(item.id, item.projectId, item.nodeId, item.updatedAt, JSON.stringify(item)); }
    select(projectId: string, nodeId: string, id: string | null) { this.database.sqlite.prepare('INSERT INTO native_conversation_selection VALUES(?,?,?) ON CONFLICT(node_id) DO UPDATE SET selected_id=excluded.selected_id WHERE native_conversation_selection.project_id=excluded.project_id').run(nodeId, projectId, id); }
    selected(projectId: string, nodeId: string): string | null { const row = this.database.sqlite.prepare('SELECT selected_id FROM native_conversation_selection WHERE node_id=? AND project_id=?').get(nodeId, projectId); return row?.['selected_id'] ? String(row['selected_id']) : null; }
    private parse(record: unknown) { const item = nativeMessageSchema.parse(JSON.parse(String(record))); if (createHash('sha256').update(item.text).digest('hex') !== item.sha256)
        throw Error('Conversation message integrity check failed'); return item; }
    message(id: string): NativeMessage | null { const row = this.database.sqlite.prepare('SELECT record FROM native_conversation_messages WHERE id=?').get(id); return row ? this.parse(row['record']) : null; }
    messages(id: string, before?: number, limit = 50): {
        messages: NativeMessage[];
        total: number;
        hasEarlier: boolean;
    } { const total = Number(this.database.sqlite.prepare('SELECT count(*) AS count FROM native_conversation_messages WHERE conversation_id=?').get(id)?.['count'] ?? 0); const rows = this.database.sqlite.prepare('SELECT record FROM native_conversation_messages WHERE conversation_id=? AND ordinal<? ORDER BY ordinal DESC LIMIT ?').all(id, before ?? 2147483647, limit).reverse(); const messages = rows.map(row => this.parse(row['record'])); return { messages, total, hasEarlier: Boolean(messages[0] && messages[0].ordinal > 0) }; }
    nextOrdinal(id: string) { return Number(this.database.sqlite.prepare('SELECT coalesce(max(ordinal)+1,0) AS next FROM native_conversation_messages WHERE conversation_id=?').get(id)?.['next'] ?? 0); }
    request(id: string, requestId: string): NativeMessage | null { const row = this.database.sqlite.prepare("SELECT record FROM native_conversation_messages WHERE conversation_id=? AND request_id=? AND role='USER'").get(id, requestId); return row ? this.parse(row['record']) : null; }
    insert(value: NativeMessage) { const item = nativeMessageSchema.parse(value); this.database.sqlite.prepare('INSERT INTO native_conversation_messages(id,conversation_id,project_id,node_id,ordinal,request_id,role,record) VALUES(?,?,?,?,?,?,?,?)').run(item.id, item.conversationId, item.projectId, item.nodeId, item.ordinal, item.requestId, item.role, JSON.stringify(item)); }
    status(id: string, status: NativeMessage['status'], error: string | null) { const current = this.message(id); if (!current)
        throw Error('Conversation message unavailable'); this.database.sqlite.prepare('UPDATE native_conversation_messages SET record=? WHERE id=?').run(JSON.stringify({ ...current, status, error }), id); }
    /** Aggregate only durable metadata; never load message bodies into Usage. One row per request. */
    usage(projectId: string) {
        return this.database.sqlite.prepare(`
          SELECT u.id, u.conversation_id, json_extract(u.record,'$.provider') AS provider,
            json_extract(u.record,'$.createdAt') AS created_at, json_extract(u.record,'$.status') AS status,
            json_extract(a.record,'$.usage.inputTokens') AS input_tokens,
            json_extract(a.record,'$.usage.outputTokens') AS output_tokens,
            CASE WHEN a.id IS NULL THEN 1 ELSE 2 END AS messages
          FROM native_conversation_messages u
          JOIN native_conversations c ON c.id=u.conversation_id AND c.project_id=u.project_id AND c.node_id=u.node_id
          JOIN nodes n ON n.id=u.node_id AND n.project_id=u.project_id
          LEFT JOIN native_conversation_messages a ON a.conversation_id=u.conversation_id AND a.request_id=u.request_id AND a.role='ASSISTANT'
          WHERE u.project_id=? AND u.role='USER'
          ORDER BY created_at DESC,u.id
        `).all(projectId).map(row=>({id:String(row['id']),conversationId:String(row['conversation_id']),provider:String(row['provider']),createdAt:String(row['created_at']),status:String(row['status']),inputTokens:row['input_tokens']===null?null:Number(row['input_tokens']),outputTokens:row['output_tokens']===null?null:Number(row['output_tokens']),messageCount:Number(row['messages'])}));
    }
    reconcile() { for (const row of this.database.sqlite.prepare("SELECT id FROM native_conversation_messages WHERE json_extract(record,'$.status')='PENDING'").all())
        this.status(String(row['id']), 'CANCELLED', 'The app closed before a response was saved. Retry explicitly.'); }
}
