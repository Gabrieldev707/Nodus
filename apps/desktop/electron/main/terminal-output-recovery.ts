import {lstat, open, realpath} from 'node:fs/promises'
import {dirname, join, resolve} from 'node:path'
import {stripVTControlCharacters} from 'node:util'
import {entityIdSchema, type TerminalSession} from '@nodus/domain'

const MAX_BYTES=2*1024*1024
/** Recover only the bounded log of an already ownership-validated terminal. */
export async function readStoppedTerminalOutput(logRoot: string, session: Pick<TerminalSession,'id'|'logPath'>): Promise<string> {
  if(!entityIdSchema.safeParse(session.id).success || !session.logPath) return ''
  const expected=resolve(logRoot,`${session.id}.terminal.log`)
  if(resolve(session.logPath)!==expected) return ''
  try {
    const entry=await lstat(expected)
    if(!entry.isFile() || entry.isSymbolicLink()) return ''
    const [root,file]=await Promise.all([realpath(logRoot),realpath(expected)])
    if(dirname(file)!==root) return ''
    const handle=await open(join(root,`${session.id}.terminal.log`),'r')
    try {
      const info=await handle.stat(),start=Math.max(0,info.size-MAX_BYTES)
      const buffer=Buffer.alloc(Math.min(MAX_BYTES,info.size))
      const {bytesRead}=await handle.read(buffer,0,buffer.length,start)
      let offset=0
      if(start>0) while(offset<bytesRead && (buffer[offset]!&0xc0)===0x80) offset++
      // Archived output is a transcript; replaying ConPTY redraw commands can erase history.
      return stripVTControlCharacters(buffer.subarray(offset,bytesRead).toString('utf8')).split('\n').slice(-10_000).join('\n')
    } finally {await handle.close()}
  } catch(cause) {
    if((cause as NodeJS.ErrnoException).code==='ENOENT') return ''
    throw new Error('Stored terminal output could not be read', {cause})
  }
}