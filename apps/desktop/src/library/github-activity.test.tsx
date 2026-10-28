import fs from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { GitHubYearlyActivity } from '../../electron/shared/github.js'
import { setLocalePreference } from '../i18n/i18n.js'
import { yearlyCalendar } from './github-activity.js'
import { GitHubActivityCard } from './GitHubActivityCard.js'
import { beginGitHubActivity } from './use-github-activity.js'
const value = (patch:Partial<GitHubYearlyActivity>={}):GitHubYearlyActivity => ({account:'actual',repository:null,branch:null,year:2026,semantics:'CONTRIBUTIONS',counts:{'2026-01-01':370},total:370,complete:true,pages:1,checkedAt:'2026-10-08T17:00:00Z',cached:false,stale:false,error:null,retryAt:null,years:[2026,2025,2024],...patch})
afterEach(()=>setLocalePreference('system'))
describe('independent yearly activity card',()=>{
  it('renders full and leap calendars; complete repo gaps zero, partial gaps unknown, account missing dates unknown',()=>{
    expect(yearlyCalendar(value())).toHaveLength(365);expect(yearlyCalendar(value({year:2024}))).toHaveLength(366)
    expect(yearlyCalendar(value())[1]!.count).toBeNull();expect(yearlyCalendar(value({semantics:'COMMITS'}))[1]!.count).toBe(0);expect(yearlyCalendar(value({semantics:'COMMITS',complete:false}))[1]!.count).toBeNull()
  })
  it.each(['en','pt-BR'] as const)('uses contribution/account and commit/repository semantics, scope return, year, loading and partial states in %s',async locale=>{
    await setLocalePreference(locale);const html=(activity:GitHubYearlyActivity|null,loading=false,error:string|null=null)=>renderToStaticMarkup(<GitHubActivityCard activity={activity} repository={activity?.repository??null} year={activity?.year??2026} loading={loading} error={error} onAccount={()=>{}} onYear={()=>{}} onRefresh={()=>{}} />)
    expect(html(null,true)).toContain('aria-busy="true"');expect(html(null,true)).not.toContain('data-count=');expect(html(null,false,'NETWORK_ERROR')).toContain('role="alert"')
    const account=html(value());expect(account).toContain('data-scope="account"');expect(account).toContain(locale==='en'?'370 contributions in 2026':'370 contribuições em 2026');expect(account).toContain('data-count="370"')
    const repo=html(value({repository:'actual/repo',semantics:'COMMITS',branch:'main',complete:false,error:'RATE_LIMIT'}));expect(repo).toContain('data-scope="repository"');expect(repo).toContain(locale==='en'?'370 commits in 2026':'370 commits em 2026');expect(repo).toContain(locale==='en'?'Entire account':'Toda a conta');expect(repo).toContain(locale==='en'?'PARTIAL':'PARCIAL');expect(repo).toContain('data-count="unknown"');expect(repo).toContain('tabindex="0"');expect(repo).toContain('<select');expect(repo).not.toContain('recent 10')
    expect(html(value({total:0,counts:{},semantics:'COMMITS',repository:'actual/repo'}))).toContain('data-count="0"');expect(html(value({stale:true,cached:true,error:'NETWORK_ERROR'}))).toContain('role="alert"');expect(html(value({pages:0,complete:false,total:0,counts:{},error:'NETWORK_ERROR'}))).not.toContain(locale==='en'?'0 contributions in 2026':'0 contribuições em 2026')
  })
  it('ignores old scope completion and rejects mismatched account/year data in the renderer',async()=>{
    let resolve:((v:GitHubYearlyActivity)=>void)|undefined;const publish=vi.fn();const bridge={activity:vi.fn(()=>new Promise<GitHubYearlyActivity>(r=>{resolve=r})),cancelActivity:vi.fn(async()=>{})};const cancel=beginGitHubActivity(bridge,'actual',{repository:null,year:2026,refresh:false},publish);cancel();resolve!(value());await Promise.resolve();expect(publish).toHaveBeenCalledTimes(1);expect(bridge.cancelActivity).toHaveBeenCalledOnce()
    const next=vi.fn();beginGitHubActivity({activity:async()=>value({year:2025}),cancelActivity:async()=>{}},'actual',{repository:null,year:2026,refresh:false},next);await vi.waitFor(()=>expect(next).toHaveBeenLastCalledWith(expect.objectContaining({value:null,loading:false,error:expect.any(String)})))
  })
  it('provides purple light and blue dark semantic levels; unknown cells cannot resemble proven zero',()=>{
    const css=fs.readFileSync(new URL('../appearance/targeted-product-pass.css',import.meta.url),'utf8');expect(css).toContain('--activity-accent:#60a5fa');expect(css).toContain('html[data-theme="light"] .github-activity-card { --activity-accent:#8b5cf6; }');for(const n of [1,2,3,4])expect(css).toContain('--activity-level-'+n);expect(css).toContain('data-level="unknown"');expect(css).not.toContain('var(--running)')
  })
})
