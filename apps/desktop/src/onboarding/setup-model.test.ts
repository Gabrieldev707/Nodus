import { describe,it,expect } from 'vitest'
import { defaultNavigationPreferences,navigationPreferencesSchema,navigationPreferencesPatchSchema } from '@nodus/domain'
import { shouldOfferSetup,setupUpdate } from './setup-model.js'
describe('first-use setup metadata',()=>{
 it('offers first run only on a fresh profile and resumes partially completed setup',()=>{const p=defaultNavigationPreferences();expect(shouldOfferSetup(p,0)).toBe(true);expect(shouldOfferSetup(p,1)).toBe(false);expect(shouldOfferSetup({...p,profile:{name:'Existing user',avatar:null}},0)).toBe(false);expect(shouldOfferSetup({...p,setup:setupUpdate('IN_PROGRESS',3)},1)).toBe(true)})
 it.each(['COMPLETED','SKIPPED'] as const)('does not reopen %s setup after restart',status=>{const p=navigationPreferencesSchema.parse({...defaultNavigationPreferences(),setup:setupUpdate(status,6)});expect(shouldOfferSetup(p,0)).toBe(false);expect(shouldOfferSetup({...p,setup:setupUpdate('IN_PROGRESS',0)},0)).toBe(true)})
 it('bounds progress and rejects account-like extra fields',()=>{expect(setupUpdate('IN_PROGRESS',100).step).toBe(6);expect(navigationPreferencesPatchSchema.safeParse({setup:{...setupUpdate('IN_PROGRESS',2),token:'fixture'}}).success).toBe(false)})
})
