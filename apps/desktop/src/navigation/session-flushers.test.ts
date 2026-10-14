import { expect, it } from 'vitest'
import { SessionFlushers } from './session-flushers.js'
it('drains registered Canvas persistence before session transition and propagates storage failure', async () => {
  const flushers = new SessionFlushers(); const calls: string[] = []
  const detach = flushers.register(async () => { calls.push('canvas'); throw new Error('disk') })
  await expect(flushers.drain()).rejects.toThrow('disk'); expect(calls).toEqual(['canvas'])
  detach(); await flushers.drain(); expect(calls).toEqual(['canvas'])
})

it('bounds a checkpoint when an asynchronous render replaces a registration',async()=>{
 const service=new SessionFlushers(),calls:string[]=[]
 const replacement=async()=>{calls.push('new')}
 const detach=service.register(async()=>{calls.push('old');await Promise.resolve();detach();service.register(replacement)})
 await service.drain();expect(calls).toEqual(['old']);await service.drain();expect(calls).toEqual(['old','new'])
})
it('does not flush a stale owner that unmounted before its turn',async()=>{
 const service=new SessionFlushers(),calls:string[]=[]
 service.register(async()=>{calls.push('active');detach()});const detach=service.register(async()=>{calls.push('stale')})
 await service.drain();expect(calls).toEqual(['active'])
})
