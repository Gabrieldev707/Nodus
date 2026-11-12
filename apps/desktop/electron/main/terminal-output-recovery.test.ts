import {mkdtemp, mkdir, rm, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {afterEach, describe, expect, it} from 'vitest'
import {readStoppedTerminalOutput} from './terminal-output-recovery.js'
const roots:string[]=[]
afterEach(async()=>{await Promise.all(roots.splice(0).map(root=>rm(root,{recursive:true,force:true})))})
async function fixture(){const root=await mkdtemp(join(tmpdir(),'nodus-terminal-recovery-'));roots.push(root);const logs=join(root,'logs');await mkdir(logs);const id='10000000-0000-4000-8000-000000000001';return{root,logs,id,logPath:join(logs,`${id}.terminal.log`)}}
describe('stopped terminal output recovery boundary',()=>{
  it('retains earlier command output when Windows repaint sequences clear the final screen',async()=>{const f=await fixture();await writeFile(f.logPath,'\u001b[2J\u001b[HAUDIT_PERSISTED ação\r\n\u001b[H\u001b[K\r\nC:\\project>\u001b[K\u001b[?25h');const output=await readStoppedTerminalOutput(f.logs,f);expect(output).toContain('AUDIT_PERSISTED ação');expect(output).toContain('C:\\project>');expect(output).not.toContain('\u001b[2J');expect(output).toContain('\u001b[H')})
  it('recovers exact Unicode output from the session-owned log',async()=>{const f=await fixture(),text='ação café\r\nAUDIT_STOPPED\r\n';await writeFile(f.logPath,text);expect(await readStoppedTerminalOutput(f.logs,f)).toBe(text)})
  it('never reads a substituted path, invalid identity or another session log',async()=>{const f=await fixture();await writeFile(join(f.root,'private.txt'),'DO_NOT_READ');expect(await readStoppedTerminalOutput(f.logs,{id:f.id,logPath:join(f.root,'private.txt')})).toBe('');expect(await readStoppedTerminalOutput(f.logs,{id:'../private',logPath:join(f.root,'private.txt')})).toBe('');expect(await readStoppedTerminalOutput(f.logs,{id:f.id,logPath:join(f.logs,'other.terminal.log')})).toBe('')})
  it('bounds bytes and preserves UTF-8 boundaries in oversized output',async()=>{const f=await fixture();await writeFile(f.logPath,'café'.repeat(600000));const output=await readStoppedTerminalOutput(f.logs,f);expect(Buffer.byteLength(output)).toBeLessThanOrEqual(2*1024*1024);expect(output).not.toContain('\ufffd');expect(output).toMatch(/café$/)})
  it('bounds retained lines and tolerates a missing log',async()=>{const f=await fixture();expect(await readStoppedTerminalOutput(f.logs,f)).toBe('');await writeFile(f.logPath,Array.from({length:12000},(_,i)=>`line ${i}`).join('\n'));const output=await readStoppedTerminalOutput(f.logs,f);expect(output.split('\n')).toHaveLength(10000);expect(output).toContain('line 11999');expect(output.startsWith('line 2000')).toBe(true)})
})