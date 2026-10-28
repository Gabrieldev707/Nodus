import { useEffect, useRef, useState } from 'react'
import type { GitHubBridge, GitHubYearlyActivity } from '../../electron/shared/github.js'
import { githubError } from './GitHubConnectionCard.js'
type ActivityState = { value: GitHubYearlyActivity | null; loading: boolean; error: string | null }

export function beginGitHubActivity(bridge: Pick<GitHubBridge,'activity'|'cancelActivity'>, account: string, input: {repository:string|null;year:number;refresh:boolean}, publish: (state:ActivityState)=>void) {
  let active = true
  publish({value:null,loading:true,error:null})
  void bridge.activity(input).then(value => { if(active) { if(value.account !== account || value.repository !== input.repository || value.year !== input.year) throw new Error('REMOTE_UNAVAILABLE'); publish({value,loading:false,error:null}) } }).catch(error => { if(active) publish({value:null,loading:false,error:githubError(error)}) })
  return () => { active=false; void bridge.cancelActivity().catch(()=>undefined) }
}
export function useGitHubActivity(bridge: GitHubBridge | undefined, account: string | null, repository: string | null, year: number, revision: number) {
  const [state,setState] = useState<ActivityState>({value:null,loading:false,error:null}), previousRevision=useRef(revision)
  useEffect(()=>{
    const refresh=previousRevision.current !== revision; previousRevision.current=revision
    if(!bridge || !account) { setState({value:null,loading:false,error:null}); return }
    return beginGitHubActivity(bridge,account,{repository,year,refresh},setState)
  },[bridge,account,repository,year,revision])
  if (state.value && (state.value.account !== account || state.value.repository !== repository || state.value.year !== year)) return { value: null, loading: Boolean(bridge && account), error: null }
  return state
}
