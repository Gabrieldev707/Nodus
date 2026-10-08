import type { NavigationPreferences } from '@nodus/domain'
export function shouldOfferSetup(preferences:NavigationPreferences, projectCount:number) { return preferences.setup?.status==='IN_PROGRESS'||(!preferences.setup&&projectCount===0&&preferences.profile.name==='Nodus User') }
export function setupUpdate(status:'IN_PROGRESS'|'COMPLETED'|'SKIPPED',step:number,now=new Date().toISOString()) { return {version:1 as const,status,step:Math.max(0,Math.min(6,Math.floor(step))),updatedAt:now} }
