import { useEffect, useRef, useState } from 'react'
import type { NavigationPreferences, Project } from '@nodus/domain'
import type { SetupTool } from '../../electron/shared/frontend-closure.js'
import { t, useLocale } from '../i18n/i18n.js'
import { Button } from '../appearance/Button.js'
import { NavigationDialog, ProfileDialog } from '../navigation/NavigationDialogs.js'
import { ConnectionsView } from '../library/ConnectionsView.js'
import { setupUpdate } from './setup-model.js'
import './frontend-closure.css'
const steps=['welcome','profile','project','tools','connections','conversation','ready'] as const
export function OnboardingDialog({preferences,project,onSave,onOpenProject,onClose,onReady}:{preferences:NavigationPreferences;project:Project|null;onSave:(patch:Partial<NavigationPreferences>)=>Promise<boolean>;onOpenProject:()=>Promise<void>;onClose:()=>void;onReady:(action:'project'|'conversation'|'builder')=>void}) {
  useLocale();const [step,setStep]=useState(preferences.setup?.status==='IN_PROGRESS'?preferences.setup.step:0),[profileOpen,setProfileOpen]=useState(false),[tools,setTools]=useState<SetupTool[]|null>(null),[error,setError]=useState(false),[busy,setBusy]=useState(false)
  const heading=useRef<HTMLHeadingElement>(null)
  useEffect(()=>{heading.current?.focus()},[step,profileOpen])
  const detect=()=>{setTools(null);void window.nodus!.frontend.tools().then(setTools).catch(()=>{setTools([]);setError(true)})}
  useEffect(()=>{if(step===3)detect()},[step])
  const save=async(status:'IN_PROGRESS'|'COMPLETED'|'SKIPPED',next=step)=>{if(busy)return false;setBusy(true);setError(false);try{if(!await onSave({setup:setupUpdate(status,next)}))throw Error('Setup save');setStep(next);if(status!=='IN_PROGRESS')onClose();return true}catch{setError(true);return false}finally{setBusy(false)}}
  if(profileOpen)return <ProfileDialog profile={preferences.profile} onClose={()=>setProfileOpen(false)} onSave={async profile=>{if(!await onSave({profile}))throw Error('Profile save');setProfileOpen(false)}}/>
  return <NavigationDialog critical size={step===4?'L':'M'} family="settings" title={t('fc.setupTitle')} onClose={onClose}><section className="setup-flow" aria-busy={busy}>
    <ol className="setup-progress" aria-label={t('fc.setupTitle')}>{steps.map((s,i)=><li key={s} aria-current={step===i?'step':undefined}>{i+1}. {t(('fc.'+s) as Parameters<typeof t>[0])}</li>)}</ol>
    <h3 tabIndex={-1} key={step} ref={heading}>{t(('fc.'+steps[step]) as Parameters<typeof t>[0])}</h3>
    {step===0?<><p>{t('fc.setupIntro')}</p><p>{t('fc.saved')}</p></>:null}
    {step===1?<><p>{preferences.profile.name}</p><p>{t('ui.local_nodus_profile_no_external_account_is_connected_958115')}</p><Button variant="secondary" type="button" onClick={()=>setProfileOpen(true)}>{t('fc.editProfile')}</Button></>:null}
    {step===2?<><p>{t('fc.projectHelp')}</p>{project?<strong>{project.name}</strong>:null}<Button variant="secondary" type="button" onClick={()=>{setBusy(true);void onOpenProject().catch(()=>setError(true)).finally(()=>setBusy(false))}}>{t('ui.open_project_folder_703864')}</Button></>:null}
    {step===3?<><p>{t('fc.toolsHelp')}</p>{tools===null?<p role="status">{t('fc.checking')}</p>:<ul className="setup-tools">{tools.map(tool=><li key={tool.id}><span>{tool.label}{tool.optional?<small>{t('fc.optional')}</small>:null}</span><strong>{t(tool.state==='AVAILABLE'?'fc.available':tool.state==='NOT_FOUND'?'fc.notFound':'fc.unknown')}</strong></li>)}</ul>}<Button variant="ghost" type="button" onClick={detect}>{t('fc.detect')}</Button></>:null}
    {step===4?<ConnectionsView setupMode onCanvas={()=>{void save('IN_PROGRESS',5)}} onGitHub={()=>{}} onPermissions={()=>{}}/>:null}
    {step===5?<p>{t('fc.sendHelp')}</p>:null}
    {step===6?<><p>{t('fc.readyHelp')}</p><div className="setup-ready">{(['project','conversation','builder'] as const).map(action=><Button variant="secondary" type="button" key={action} disabled={busy||action!=='project'&&!project} onClick={()=>{void save('COMPLETED').then(ok=>{if(ok)onReady(action)})}}>{t(action==='project'?'ui.open_project_folder_703864':action==='conversation'?'fc.startConversation':'fc.openBuilder')}</Button>)}</div>{!project?<p>{t('fc.projectRequired')}</p>:null}</>:null}
    {error?<p role="alert">{t('fc.saveFailed')}</p>:null}<footer className="setup-actions">{step>0?<Button variant="ghost" type="button" disabled={busy} onClick={()=>void save('IN_PROGRESS',step-1)}>{t('fc.back')}</Button>:null}<Button variant="ghost" type="button" disabled={busy} onClick={()=>void save('SKIPPED')}>{t('fc.skip')}</Button><Button variant="primary" type="button" disabled={busy} onClick={()=>void save(step===6?'COMPLETED':'IN_PROGRESS',Math.min(6,step+1))}>{t(step===0?'fc.start':step===6?'fc.finish':step===2&&!project?'fc.withoutProject':'fc.next')}</Button></footer>
  </section></NavigationDialog>
}
