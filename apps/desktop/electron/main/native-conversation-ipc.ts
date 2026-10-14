import { z } from 'zod'
import type { ChatGPTAccount } from './chatgpt-account.js'
import { nativeScopeSchema, nativeCreateSchema, nativeConfigSchema, nativeThreadScopeSchema, nativeDraftSchema, nativeMessagesSchema, nativeSendSchema, nativeSourceSchema } from '@nodus/domain';
import type { NativeConversationService } from '@nodus/core';
import type { ContextIpcMain } from './context-ipc.js';
export const nativeConversationChannels = Object.freeze({ snapshot: 'nodus:native-conversation:snapshot', create: 'nodus:native-conversation:create', configure: 'nodus:native-conversation:configure', select: 'nodus:native-conversation:select', draft: 'nodus:native-conversation:draft', messages: 'nodus:native-conversation:messages', send: 'nodus:native-conversation:send', cancel: 'nodus:native-conversation:cancel', source: 'nodus:native-conversation:source' });
export function registerNativeConversationIpc(ipc: ContextIpcMain, service: NativeConversationService, trusted: (event: unknown) => boolean, chatgpt?: ChatGPTAccount) {
    const ownedAccount = (value: unknown) => { const scope = nativeScopeSchema.parse(value); service.snapshot(scope.projectId,scope.nodeId); if(!chatgpt) throw Error('ChatGPT account connection unavailable'); return chatgpt }
    const handlers: [
        string,
        (value: unknown) => unknown
    ][] = [
        ...(chatgpt ? [
        ['nodus:chatgpt-account:status', value => ownedAccount(value).status()],
        ['nodus:chatgpt-account:cancel', value => ownedAccount(value).cancel()],
        ['nodus:chatgpt-account:sign-in', value => { const v = nativeScopeSchema.extend({accountId:z.string().regex(/^[a-f0-9]{64}$/u).optional()}).strict().parse(value); return ownedAccount({projectId:v.projectId,nodeId:v.nodeId}).signIn(v.accountId) }],
        ['nodus:chatgpt-account:select', value => { const v = nativeScopeSchema.extend({accountId:z.string().regex(/^[a-f0-9]{64}$/u)}).strict().parse(value); return ownedAccount({projectId:v.projectId,nodeId:v.nodeId}).select(v.accountId) }],
        ] as [string,(value:unknown)=>unknown][] : []),
        [nativeConversationChannels.snapshot, value => { const v = nativeScopeSchema.parse(value); return service.snapshot(v.projectId, v.nodeId); }],
        [nativeConversationChannels.create, value => service.create(nativeCreateSchema.parse(value))],
        [nativeConversationChannels.configure, value => service.configure(nativeConfigSchema.parse(value))],
        [nativeConversationChannels.select, value => service.select(nativeThreadScopeSchema.parse(value))],
        [nativeConversationChannels.draft, value => service.draft(nativeDraftSchema.parse(value))],
        [nativeConversationChannels.messages, value => service.messages(nativeMessagesSchema.parse(value))],
        [nativeConversationChannels.send, value => service.send(nativeSendSchema.parse(value))],
        [nativeConversationChannels.cancel, value => service.cancel(nativeThreadScopeSchema.parse(value))],
        [nativeConversationChannels.source, value => service.source(nativeSourceSchema.parse(value))],
    ];
    for (const [channel, handler] of handlers)
        ipc.handle(channel, (event, input) => { if (!trusted(event))
            throw Error('Untrusted native Conversation IPC sender'); return handler(input); });
    return () => { for (const [channel] of handlers)
        ipc.removeHandler(channel); };
}
