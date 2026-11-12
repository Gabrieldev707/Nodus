import {Server} from '@modelcontextprotocol/sdk/server/index.js'
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js'
import {CallToolRequestSchema,ListToolsRequestSchema} from '@modelcontextprotocol/sdk/types.js'
import {readFile} from 'node:fs/promises'
import {join,resolve} from 'node:path'
import {createConnection} from 'node:net'
import {randomBytes,randomUUID,createHmac,timingSafeEqual} from 'node:crypto'
import {spawn} from 'node:child_process'

const argv=process.argv.slice(2),option=name=>{const i=argv.indexOf(name);return i>=0?argv[i+1]:null},home=option('--home'),connectionId=option('--connection')
if(!home||!connectionId||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(connectionId)){process.stderr.write('Nodus MCP: invalid connection configuration. Generate it again in Connections.\n');process.exit(1)}
const root=resolve(home),pending=new Map();let socket=null,connecting=null,heartbeat=null,closed=false
const mac=(token,text)=>createHmac('sha256',token).update(text).digest('hex')
const equal=(a,b)=>typeof a==='string'&&/^[a-f0-9]{64}$/u.test(a)&&timingSafeEqual(Buffer.from(a,'hex'),Buffer.from(b,'hex'))
async function unprotect(bytes){
 if(process.platform!=='win32')throw Error('Protected storage is unavailable on this platform.')
 const script="Add-Type -AssemblyName System.Security;$b=[Convert]::FromBase64String([Console]::In.ReadToEnd());$e=[Text.Encoding]::UTF8.GetBytes('Nodus MCP credential v1');$v=[Security.Cryptography.ProtectedData]::Unprotect($b,$e,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::Out.Write([Convert]::ToBase64String($v))"
 return new Promise((resolve,reject)=>{const child=spawn('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-Command',script],{windowsHide:true,stdio:['pipe','pipe','pipe']});let output='',settled=false;const done=(error)=>{if(settled)return;settled=true;clearTimeout(timer);if(error)reject(error);else resolve(Buffer.from(output.trim(),'base64'))};const timer=setTimeout(()=>{child.kill();done(Error('Protected storage is unavailable.'))},15000);child.stdout.on('data',data=>{output+=data.toString('utf8');if(output.length>32768){child.kill();done(Error('Protected storage is unavailable.'))}});child.stderr.resume();child.on('error',()=>done(Error('Protected storage is unavailable.')));child.on('close',code=>done(code===0?null:Error('Protected storage is unavailable.')));child.stdin.on('error',()=>done(Error('Protected storage is unavailable.')));child.stdin.end(bytes.toString('base64'))})
}
function disconnect(){socket?.destroy();socket=null;if(heartbeat){clearInterval(heartbeat);heartbeat=null}for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('Nodus disconnected. Reconnect and use nodus_get_request before repeating a write.'))}pending.clear()}
async function connect(){
 if(closed)throw Error('MCP adapter is closing.');if(socket&&!socket.destroyed)return;if(connecting)return connecting
 connecting=(async()=>{
  const descriptor=JSON.parse(await readFile(join(root,'endpoint.json'),'utf8'))
  if(descriptor.version!==1||typeof descriptor.path!=='string'||process.platform==='win32'&&!descriptor.path.startsWith('\\\\.\\pipe\\nodus-mcp-'))throw Error('Nodus connection descriptor is invalid.')
  const token=await unprotect(await readFile(join(root,'credentials',connectionId+'.bin')));if(token.length!==32)throw Error('Nodus credential is invalid.')
  await new Promise((resolve,reject)=>{
   const candidate=createConnection(descriptor.path);candidate.setNoDelay(true);candidate.setEncoding('utf8');let buffer='',ready=false,clientNonce='',serverNonce=''
   const timer=setTimeout(()=>{candidate.destroy();reject(Error('Nodus did not authenticate. Open Nodus and check this connection.'))},7000)
   candidate.on('data',chunk=>{buffer+=chunk;if(Buffer.byteLength(buffer)>1048576){candidate.destroy();return}let end;while((end=buffer.indexOf('\n'))>=0){const line=buffer.slice(0,end);buffer=buffer.slice(end+1);let message;try{message=JSON.parse(line)}catch{candidate.destroy();return}
    if(!ready){if(message.type==='challenge'&&message.version===1&&/^[a-f0-9]{64}$/u.test(message.nonce)){serverNonce=message.nonce;clientNonce=randomBytes(32).toString('hex');candidate.write(JSON.stringify({type:'authenticate',connectionId,clientNonce,proof:mac(token,'client:'+serverNonce+':'+clientNonce)})+'\n')}else if(message.type==='authenticated'&&clientNonce&&equal(message.proof,mac(token,'server:'+serverNonce+':'+clientNonce))){ready=true;clearTimeout(timer);token.fill(0);socket=candidate;heartbeat=setInterval(()=>{void rpc('heartbeat').catch(()=>disconnect())},20000);heartbeat.unref();resolve()}else candidate.destroy();continue}
    const item=pending.get(message.id);if(!item)continue;pending.delete(message.id);clearTimeout(item.timer);if(message.error)item.reject(Error(message.error.code+': '+message.error.message));else item.resolve(message.result)
   }})
   candidate.on('error',()=>{if(!ready){clearTimeout(timer);token.fill(0);reject(Error('Nodus is unavailable. Open the desktop app and enable MCP in Connections.'))}})
   candidate.on('close',()=>{clearTimeout(timer);token.fill(0);if(!ready)reject(Error('Nodus rejected the connection. Check its permissions, paused/revoked state and configuration.'));if(socket===candidate)disconnect()})
  })
 })().finally(()=>{connecting=null})
 return connecting
}
async function rpc(method,params){await connect();if(!socket||socket.destroyed)throw Error('Nodus is unavailable.');const id=randomUUID();return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{pending.delete(id);reject(Error('Nodus request timed out. Check durable status before retrying a mutation.'))},60000);pending.set(id,{resolve,reject,timer});socket.write(JSON.stringify({id,method,...(params?{params}:{})})+'\n')})}
const server=new Server({name:'nodus',version:'0.1.0'},{capabilities:{tools:{}}})
server.setRequestHandler(ListToolsRequestSchema,async()=>rpc('tools/list'))
server.setRequestHandler(CallToolRequestSchema,async request=>{try{const result=await rpc('tools/call',{name:request.params.name,arguments:request.params.arguments??{}});return {content:[{type:'text',text:JSON.stringify(result)}]}}catch(error){return {isError:true,content:[{type:'text',text:error instanceof Error?error.message:'Nodus request failed.'}]}}})
const stop=()=>{if(closed)return;closed=true;disconnect();void server.close().finally(()=>process.exit(0))}
process.stdin.on('end',stop);process.stdin.on('close',stop);process.on('SIGINT',stop);process.on('SIGTERM',stop)
// Finish local authentication before advertising readiness: first tools/list is then immediate.
try{await connect()}catch{process.stderr.write('Nodus MCP: open Nodus, enable MCP and check this connection before reconnecting.\n');process.exit(1)}
await server.connect(new StdioServerTransport())
