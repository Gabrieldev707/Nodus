import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it, vi } from 'vitest'

import { ProcessManager, type PtyProcess } from './process-manager.js'

class FakePty extends EventEmitter implements PtyProcess {
  readonly pid = 4242
  readonly process = 'fake-shell'
  readonly writes: string[] = []
  readonly resizes: Array<readonly [number, number]> = []
  killed = false

  write(data: string): void { this.writes.push(data) }
  resize(columns: number, rows: number): void { this.resizes.push([columns, rows]) }
  kill(): void { this.killed = true }
  pause(): void {}
  resume(): void {}
  onData(listener: (data: string) => void) { this.on('data', listener); return { dispose: () => this.off('data', listener) } }
  onExit(listener: (event: { exitCode: number; signal?: number }) => void) { this.on('exit', listener); return { dispose: () => this.off('exit', listener) } }
  output(data: string): void { this.emit('data', data) }
  exit(exitCode = 0): void { this.emit('exit', { exitCode }) }
}

function fixture(maxScrollbackLines = 3) {
  const pty = new FakePty()
  const root = mkdtempSync(join(tmpdir(), 'nodus-terminal-'))
  const manager = new ProcessManager({
    logRoot: join(root, 'logs'),
    maxScrollbackLines,
    createId: () => 'session-1',
    clock: () => '2026-09-04T12:00:00.000Z',
    ptyFactory: { spawn: () => pty },
  })
  return { manager, pty, root }
}

describe('ProcessManager', () => {
  it('waits for a previously requested Stop during shutdown without killing twice', async () => {
    const {manager,pty,root}=fixture(),kill=vi.spyOn(pty,'kill')
    const session=manager.spawn({projectId:'project-1',cwd:root})
    manager.terminate(session.id)
    const closing=manager.shutdown()
    pty.exit()
    await expect(closing).resolves.toBeUndefined()
    expect(kill).toHaveBeenCalledTimes(1)
    expect(manager.getStatus(session.id)).toBe('STOPPED')
    expect(manager.listLive()).toHaveLength(0)
  })
  it('does not stop a session that exits while another session is draining', async () => {
    const root=mkdtempSync(join(tmpdir(),'nodus-shutdown-race-')),ptys:FakePty[]=[];let sequence=0
    const manager=new ProcessManager({logRoot:join(root,'logs'),createId:()=> 's'+(++sequence),ptyFactory:{spawn:()=>{const pty=new FakePty();ptys.push(pty);return pty}}})
    manager.spawn({projectId:'p',cwd:root});const second=manager.spawn({projectId:'p',cwd:root})
    const closing=manager.shutdown()
    ptys[1]!.exit();ptys[0]!.exit()
    await expect(closing).resolves.toBeUndefined()
    expect(ptys[1]!.killed).toBe(false)
    expect(manager.getStatus(second.id)).toBe('STOPPED')
  })
  it('bounds the default at five owned sessions and releases capacity on exit', async () => {
    const root=mkdtempSync(join(tmpdir(),'nodus-five-pty-'))
    const ptys:FakePty[]=[];let sequence=0
    const manager=new ProcessManager({logRoot:join(root,'logs'),createId:()=> 's'+(++sequence),ptyFactory:{spawn:()=>{const pty=new FakePty();ptys.push(pty);return pty}}})
    const sessions=Array.from({length:5},(_,i)=>manager.spawn({projectId:'p',nodeId:'n'+i,cwd:root}))
    expect(manager.listLive()).toHaveLength(5)
    expect(()=>manager.spawn({projectId:'p',cwd:root})).toThrow('Maximum active terminal sessions reached: 5')
    for(let i=0;i<5;i++)ptys[i]!.output('owner-'+i+' ação →\n')
    for(let i=0;i<5;i++)expect(manager.getScrollback(sessions[i]!.id)).toBe('owner-'+i+' ação →\n')
    await Promise.all(sessions.map(s=>manager.flush(s.id)))
    ptys[2]!.exit();ptys[2]!.output('late output must be ignored')
    expect(manager.listLive()).toHaveLength(4)
    manager.spawn({projectId:'p',cwd:root})
    expect(manager.listLive()).toHaveLength(5)
    for(const pty of ptys)pty.exit()
    expect(manager.listLive()).toHaveLength(0)
  })

  it('does not advertise output-flow pause as process suspension', () => {
    const { manager, root } = fixture()
    const session = manager.spawn({ projectId: 'project-1', cwd: root })
    expect(() => manager.suspend(session.id)).toThrow('unavailable')
    expect(manager.getStatus(session.id)).toBe('ACTIVE')
    expect(manager.getCapabilities().processSuspension).toBe(false)
  })
  it('finishes output streams on exit while draining the final queued bytes', async () => {
    const {manager,pty,root}=fixture(), session=manager.spawn({projectId:'p',cwd:root})
    const stream=manager.outputStream(session.id)[Symbol.asyncIterator]()
    pty.output('first'); pty.output('last'); pty.exit()
    expect(await stream.next()).toMatchObject({done:false,value:{data:'first'}})
    expect(await stream.next()).toMatchObject({done:false,value:{data:'last'}})
    expect(await stream.next()).toMatchObject({done:true})
    expect(pty.listenerCount('data')).toBe(0)
  })
  it('caps a long single line in memory without splitting Unicode or truncating its saved log', async () => {
    const {manager,pty,root}=fixture(), session=manager.spawn({projectId:'p',cwd:root})
    const output='😀'.repeat(524288)+'z'; pty.output(output); await manager.flush(session.id)
    const tail=manager.getScrollback(session.id)
    expect(tail.length).toBeLessThanOrEqual(1048576); expect(tail.endsWith('z')).toBe(true)
    expect(Buffer.from(tail,'utf8').toString('utf8')).toBe(tail)
    expect(readFileSync(session.logPath!,'utf8')).toBe(output)
  })
  it('owns a session, streams output, writes input, resizes, and logs to disk', async () => {
    const { manager, pty, root } = fixture()
    const session = manager.spawn({ projectId: 'project-1', cwd: root })
    const observed: string[] = []
    const unsubscribe = manager.observe(session.id, (event) => observed.push(event.data))

    pty.output('one\ntwo\n')
    manager.write(session.id, 'echo hello\r')
    manager.resize(session.id, 120, 40)
    await manager.flush(session.id)

    expect(observed).toEqual(['one\ntwo\n'])
    expect(pty.writes).toEqual(['echo hello\r'])
    expect(pty.resizes).toEqual([[120, 40]])
    // The resize is recorded as a window-size report so a replay can lay ConPTY repaints out at the right size; it is not live output.
    expect(readFileSync(session.logPath!, 'utf8')).toBe('one\ntwo\n\u001b[8;40;120t')
    expect(manager.getScrollback(session.id)).toBe('one\ntwo\n\u001b[8;40;120t')
    unsubscribe()
  })

  it('caps in-memory scrollback without truncating the disk log', async () => {
    const { manager, pty, root } = fixture(3)
    const session = manager.spawn({ projectId: 'project-1', cwd: root })
    pty.output('one\ntwo\nthree\nfour\nfive\n')
    await manager.flush(session.id)

    expect(manager.getScrollback(session.id)).toBe('three\nfour\nfive\n')
    expect(readFileSync(session.logPath!, 'utf8')).toContain('one\ntwo\nthree\nfour\nfive\n')
  })

  it('interrupts, terminates, removes live ownership on exit, and reports resources', () => {
    const { manager, pty, root } = fixture()
    const session = manager.spawn({ projectId: 'project-1', cwd: root })
    const sample = manager.sampleResources(session.id)
    expect(sample.processId).toBe(4242)
    expect(sample.runtimeMs).toBeGreaterThanOrEqual(0)
    manager.interrupt(session.id)
    expect(pty.writes.at(-1)).toBe('\u0003')
    manager.terminate(session.id)
    expect(pty.killed).toBe(true)
    pty.exit(0)
    expect(manager.getStatus(session.id)).toBe('STOPPED')
    expect(manager.listLive()).toHaveLength(0)
  })

  it('rejects a missing project directory before spawning', () => {
    const { manager } = fixture()
    expect(() => manager.spawn({ projectId: 'project-1', cwd: 'Z:\\definitely-missing-nodus' })).toThrow(
      /directory/i,
    )
  })
})
