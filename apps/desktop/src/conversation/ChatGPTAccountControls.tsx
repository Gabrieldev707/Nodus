import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { useEffect, useRef, useState } from 'react';
import { Button } from '../appearance/Button.js';
import { useLocale } from '../i18n/i18n.js';
import { ProviderGlyph } from '../icons.js';
import { NodusMark } from '../appearance/NodusMark.js';
import { Plus, Sparkles, UserRound } from 'lucide-react';
import type { ChatGPTAccountStatus } from '../../electron/shared/chatgpt-account.js';
export function ChatGPTAccountControls({ projectId, nodeId, onState, onReady, onSelection }: {
    projectId: string;
    nodeId: string;
    onState(value: ChatGPTAccountStatus): void;
    onReady(): Promise<unknown>;
    onSelection(): Promise<unknown>;
}) {
    const pt = useLocale() === 'pt-BR', label = (en: string, br: string) => pt ? br : en;
    const [status, setStatus] = useState<ChatGPTAccountStatus | null>(null), [pending, setPending] = useState(false), [localError, setLocalError] = useState(false);
    const handlers = useRef({ onState, onReady, onSelection });
    handlers.current = { onState, onReady, onSelection };
    const last = useRef(''), previous = useRef<ChatGPTAccountStatus['state'] | null>(null), scope = { projectId, nodeId };
    const update = (value: ChatGPTAccountStatus) => { const signature = JSON.stringify(value); if (last.current === signature)
        return; last.current = signature; setStatus(value); handlers.current.onState(value); if (previous.current === 'SIGNING_IN' && value.state === 'CONNECTED')
        void handlers.current.onReady(); previous.current = value.state; };
    useEffect(() => { let active = true; const poll = () => void window.nodus!.nativeConversation.chatgptStatus({ projectId, nodeId }).then(value => { if (active)
        update(value); }, () => { if (active)
        setLocalError(true); }); poll(); const timer = setInterval(poll, 1000); return () => { active = false; clearInterval(timer); }; }, [projectId, nodeId]);
    const act = async (operation: () => Promise<ChatGPTAccountStatus>) => { if (pending)
        return; setPending(true); setLocalError(false); try {
        update(await operation());
    }
    catch {
        setLocalError(true);
    }
    finally {
        setPending(false);
    } };
    const errors: Partial<Record<NonNullable<ChatGPTAccountStatus['error']>, string>> = { BROWSER_OPEN_FAILED: label('The browser could not open. Retry sign-in.', 'Não foi possível abrir o navegador. Tente entrar novamente.'), SIGN_IN_FAILED: label('Authorization did not complete. Retry sign-in.', 'A autorização não foi concluída. Tente entrar novamente.'), SIGN_IN_TIMEOUT: label('Sign-in timed out. Start again.', 'O tempo do login terminou. Inicie novamente.'), ACCESS_DENIED: label('Authorization was declined.', 'A autorização foi recusada.'), IDENTITY_INVALID: label('The sign-in return could not be verified.', 'Não foi possível validar o retorno do login.'), SECURE_STORAGE_UNAVAILABLE: label('Protected storage is unavailable.', 'O armazenamento protegido está indisponível.'), LOGIN_REQUIRED: label('Sign in again to continue.', 'Entre novamente para continuar.'), MODEL_UNAVAILABLE: label('No model is available for this account.', 'Nenhum modelo está disponível para esta conta.') };
    const signed = status?.state === 'CONNECTED', working = status?.state === 'SIGNING_IN';
    if (signed && status.planUse && status.models.length)
        return <div className="chatgpt-account-bar" aria-label={label('ChatGPT account', 'Conta ChatGPT')}>
    <label className="chatgpt-account-field"><span className="chatgpt-account-caption"><UserRound aria-hidden="true"/>{label('Account', 'Conta')}</span><span className="chatgpt-account-select"><IdentitySelect label={label('Connected ChatGPT account','Conta ChatGPT conectada')} value={status.activeAccountId??''} disabled={pending} options={status.accounts.filter(a=>a.connected).map(a=>({value:a.id,label:a.label+(status.accounts.filter(other=>other.connected&&other.label===a.label).length>1?' ('+(status.accounts.filter(other=>other.connected&&other.label===a.label).findIndex(other=>other.id===a.id)+1)+')':''),identity:'chatgpt'}))} onChange={accountId=>void act(async()=>{const value=await window.nodus!.nativeConversation.chatgptSelect({...scope,accountId});await handlers.current.onSelection();return value})}/></span></label>
    <label className="chatgpt-account-field chatgpt-account-field--model"><span className="chatgpt-account-caption"><Sparkles aria-hidden="true"/>{label('Model', 'Modelo')}</span><span className="chatgpt-account-select"><IdentitySelect label={label('ChatGPT model','Modelo do ChatGPT')} value={status.model??''} disabled={pending} options={status.models.map(m=>({value:m.id,label:m.name,identity:'chatgpt'}))} onChange={model=>void act(async()=>{await window.nodus!.nativeConversation.configure({...scope,provider:'CHATGPT',model});await handlers.current.onSelection();return window.nodus!.nativeConversation.chatgptStatus(scope)})}/></span></label>
    <Button variant="ghost" disabled={pending} onClick={() => void act(() => window.nodus!.nativeConversation.chatgptSignIn(scope))}><Plus aria-hidden="true"/>{label('Add account', 'Adicionar conta')}</Button>
    <small className="chatgpt-plan-notice">{label('Shares the ChatGPT Work / Codex usage included in your plan. Extra credits require your separate authorization in ChatGPT.', 'Compartilha o uso ChatGPT Work / Codex incluído no seu plano. Créditos extras exigem sua autorização separada no ChatGPT.')}</small>
  </div>;
    return <div className="chatgpt-account-entry" aria-label={label('ChatGPT sign-in', 'Login do ChatGPT')}>
    <div className="chatgpt-account-brands" aria-hidden="true"><NodusMark/><span className="chatgpt-account-link"><i/><i/><i/></span><ProviderGlyph provider="chatgpt"/></div><h2>{working ? label('Finish signing in', 'Conclua o login') : label('ChatGPT inside Nodus', 'ChatGPT dentro do Nodus')}</h2>
    <p>{working ? label('Complete sign-in in your browser. Nodus will continue here when you return.', 'Conclua o login no navegador. O Nodus continuará aqui quando você voltar.') : signed ? label('Your account is connected. Authorize plan usage to chat here.', 'Sua conta está conectada. Autorize o uso do plano para conversar aqui.') : label('Sign in with your ChatGPT account. The browser is used only for sign-in; the conversation stays here.', 'Entre com sua conta ChatGPT. O navegador é usado apenas para o login; a conversa fica aqui.')}</p>
    {working ? <Button variant="secondary" onClick={() => void act(() => window.nodus!.nativeConversation.chatgptCancel(scope))}>{label('Cancel sign-in', 'Cancelar login')}</Button> : <Button variant="primary" disabled={pending || !status?.secureStorageAvailable} onClick={() => void act(() => window.nodus!.nativeConversation.chatgptSignIn({ ...scope, ...(status?.activeAccountId ? { accountId: status.activeAccountId } : {}) }))}><ProviderGlyph provider="chatgpt"/>{pending ? label('Opening browser…', 'Abrindo navegador…') : label('Continue with ChatGPT', 'Continuar com ChatGPT')}</Button>}
    <small>{label('Shares the ChatGPT Work / Codex usage included in your plan. Extra credits require your separate authorization in ChatGPT.', 'Compartilha o uso ChatGPT Work / Codex incluído no seu plano. Créditos extras exigem sua autorização separada no ChatGPT.')}</small>
    {status?.error ? <p role="alert">{errors[status.error] ?? label('Could not connect this account.', 'Não foi possível conectar esta conta.')}</p> : null}{localError ? <p role="alert">{label('Connection state unavailable. Retry.', 'Estado da conexão indisponível. Tente novamente.')}</p> : null}
  </div>;
}
