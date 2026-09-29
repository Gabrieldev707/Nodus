/* global Buffer, process, performance, window, document, requestAnimationFrame */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { classifyWindowState } from './benchmark-window-contract.mjs'
import { createWindowValidityObserver } from './benchmark-window-observer.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = resolve(root, 'docs/evidence/ev6', `benchmark-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev6-perf-')); const workspace = join(fixture, 'workspace')
await mkdir(evidence, { recursive: true }); await mkdir(workspace); await writeFile(join(workspace, 'EV6_PERF.md'), '# EV6 performance fixture\n')
const sha = value => createHash('sha256').update(value).digest('hex')
const sourceFiles = ['packages/domain/src/entities.ts','packages/domain/src/schemas.ts','packages/orchestration/src/context-surface-service.ts','apps/desktop/src/diagram/DiagramEditor.tsx','apps/desktop/src/diagram/diagram-model.ts']
const sourceFingerprint = sha(Buffer.concat(await Promise.all(sourceFiles.map(file => readFile(join(root,file))))))
const rendererBundle = (await (await import('node:fs/promises')).readdir(join(desktop,'dist/assets'))).find(name => /^index-.*\.js$/.test(name))
const preregistration = {
  seriesId: `EV6-DIAGRAM-PERF-V1-${new Date().toISOString()}`, sourceFingerprint,
  buildFingerprint: rendererBundle ? sha(await readFile(join(desktop,'dist/assets',rendererBundle))) : null,
  harnessVersion: 'EV6-DIAGRAM-HARNESS-V1.1', validityContract: 'WINDOW_VALIDITY_CONTRACT_V2',
  workload: { elements: 96, shapes: 44, text: 16, frames: 8, freehand: 24, pointsPerFreehand: 24, images: 4, relationships: 160, labeledRelationships: 80 },
  sequence: ['open','pan','zoom','move','freehand','save'], runs: 1, automaticRetry: false,
  thresholds: { openMs: 1500, interactionMinimumFps: 30, interactionP95FrameMs: 50, saveMs: 1000 },
  classification: { invalid: 'any Window Validity Contract failure invalidates the series', fail: 'any valid threshold miss', pass: 'all six segments valid and within thresholds' },
}
await writeFile(join(evidence,'preregistration.json'),JSON.stringify(preregistration,null,2))

const environment={...process.env,VITE_DEV_SERVER_URL:'',NODUS_SMOKE_TEST:'',NODUS_CANVAS_FIXTURE:'1',NODUS_DATA_PATH:join(fixture,'nodus.sqlite')};delete environment.ELECTRON_RUN_AS_NODE
let app,page,observer; const pageErrors=[]; const segments=[]
const normalizeOs=sample=>({exists:sample.targetExists??sample.exists,visible:sample.targetVisible??sample.visible,minimized:sample.targetMinimized??sample.minimized,targetIsForeground:sample.targetIsForeground,bounds:sample.targetBounds??sample.bounds})
const readWindowState=async(native,surfaceSelector)=>{
  const hwnd=await native.evaluate(win=>win.getNativeWindowHandle().readBigInt64LE().toString())
  const raw=JSON.parse(execFileSync('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',join(desktop,'scripts/window-win32-state.ps1'),'-TargetHwnd',hwnd],{encoding:'utf8',windowsHide:true}).replace(/^\uFEFF/,'').trim())
  const [nativeState,renderer]=await Promise.all([native.evaluate(win=>({exists:!win.isDestroyed(),destroyed:win.isDestroyed(),visible:win.isVisible(),minimized:win.isMinimized(),focused:win.isFocused(),bounds:win.getBounds()})),page.evaluate(selector=>{const surface=document.querySelector(selector);const bounds=surface?.getBoundingClientRect();return{responsive:true,readyState:document.readyState,visibilityState:document.visibilityState,hasFocus:document.hasFocus(),viewport:{width:window.innerWidth,height:window.innerHeight,devicePixelRatio:window.devicePixelRatio},surface:{exists:Boolean(surface),active:Boolean(surface?.isConnected&&bounds?.width>0&&bounds?.height>0),bounds:bounds?{x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height}:null}}},surfaceSelector)])
  return{timestamp:new Date().toISOString(),os:normalizeOs(raw.after),native:nativeState,renderer}
}
const selfExpected=state=>({osBounds:state.os.bounds,bounds:state.native.bounds,viewport:state.renderer.viewport,surfaceBounds:state.renderer.surface.bounds})
const recoverWindow=async native=>{await native.evaluate(win=>{if(win.isMinimized())win.restore();win.show();win.setAlwaysOnTop(true);win.moveTop();win.focus()});await page.bringToFront();const hwnd=await native.evaluate(win=>win.getNativeWindowHandle().readBigInt64LE().toString());const recovery=JSON.parse(execFileSync('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',join(desktop,'scripts/window-win32-state.ps1'),'-TargetHwnd',hwnd,'-Recover'],{encoding:'utf8',windowsHide:true}).replace(/^\uFEFF/,'').trim());await page.waitForFunction(()=>document.visibilityState==='visible'&&document.hasFocus());return recovery}
const startFrames=()=>page.evaluate(()=>new Promise(done=>{const data={active:true,deltas:[],started:performance.now(),last:performance.now()};window.__ev6FrameRecorder=data;const tick=now=>{if(!data.active)return;data.deltas.push(now-data.last);data.last=now;requestAnimationFrame(tick)};requestAnimationFrame(tick);requestAnimationFrame(()=>done())}))
const stopFrames=()=>page.evaluate(()=>{const data=window.__ev6FrameRecorder;data.active=false;const values=data.deltas.slice(2);const sorted=[...values].sort((a,b)=>a-b);const duration=performance.now()-data.started;return{durationMs:duration,frames:values.length,fps:values.length*1000/duration,p95FrameMs:sorted[Math.min(sorted.length-1,Math.floor(sorted.length*.95))]??Infinity}})
const measure=async(name,action)=>{const token=await observer.begin(name);await startFrames();await action();const frame=await stopFrames();const validity=await observer.finish(token,frame.fps);const threshold=name==='save'?frame.durationMs<=1000:frame.fps>=30&&frame.p95FrameMs<=50;const segment={name,frame,validity,thresholdMet:validity.valid?threshold:null};segments.push(segment);await writeFile(join(evidence,`${name}.json`),JSON.stringify(segment,null,2));return segment}

try{
  app=await electron.launch({executablePath:join(desktop,'node_modules/electron/dist/electron.exe'),args:[desktop,`--user-data-dir=${join(fixture,'profile')}`],cwd:workspace,env:environment,timeout:60000});page=await app.firstWindow();page.on('pageerror',error=>pageErrors.push(error.message));await page.locator('.canvas-node').first().waitFor();const native=await app.browserWindow(page);await native.evaluate(win=>win.setSize(1480,940));await page.getByRole('button',{name:'Fit Canvas',exact:true}).click()
  const state=await page.evaluate(async()=>{const[project]=await window.nodus.canvas.listProjects();const snapshot=await window.nodus.canvas.snapshot(project.id);return{projectId:project.id,nodeId:snapshot.nodes.find(node=>node.type==='DIAGRAM').id}})
  const imageBytes=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR42mNkYGD4z8DAwMgABYwMDAAAGQAB9HFkpgAAAABJRU5ErkJggg==','base64');const imageHash=sha(imageBytes);const assetDir=join(fixture,'.data','diagram-assets',state.projectId);await mkdir(assetDir,{recursive:true});await writeFile(join(assetDir,`${imageHash}.png`),imageBytes)
  const elements=[];let id=0
  for(let i=0;i<44;i++){const kind=['RECTANGLE','ROUNDED_RECTANGLE','ELLIPSE','DIAMOND'][i%4];elements.push({id:`shape_${String(id++).padStart(3,'0')}`,kind,label:`Service ${i+1}`,geometry:{x:60+(i%11)*190,y:60+Math.floor(i/11)*130,width:150,height:76,rotation:(i%5)*3},style:{fill:i%3===0?'#e7edf5':'#f4f5f7',stroke:'#626975',strokeWidth:1.5,textColor:'#17191d'},parentId:null,zIndex:id,asset:null})}
  for(let i=0;i<16;i++)elements.push({id:`text_${String(id++).padStart(3,'0')}`,kind:'TEXT',label:`Architecture note ${i+1}`,geometry:{x:80+(i%8)*250,y:620+Math.floor(i/8)*90,width:190,height:48,rotation:0},style:{fill:'#f4f5f7',stroke:'#626975',strokeWidth:1.5,textColor:'#17191d'},parentId:null,zIndex:id,asset:null})
  for(let i=0;i<8;i++)elements.push({id:`frame_${String(id++).padStart(3,'0')}`,kind:'FRAME',label:`Subsystem ${i+1}`,geometry:{x:30+(i%4)*520,y:850+Math.floor(i/4)*330,width:470,height:280,rotation:0},style:{fill:'#f4f5f7',stroke:'#626975',strokeWidth:1.5,textColor:'#17191d'},parentId:null,zIndex:-i-1,asset:null})
  for(let i=0;i<24;i++){const points=Array.from({length:24},(_,p)=>({x:p*7,y:20+Math.sin((p+i)/2)*16}));elements.push({id:`free_${String(id++).padStart(3,'0')}`,kind:'FREEHAND',label:`Sketch ${i+1}`,geometry:{x:70+(i%8)*260,y:1540+Math.floor(i/8)*100,width:170,height:60,rotation:0},style:{fill:'#f4f5f7',stroke:'#626975',strokeWidth:1.5,textColor:'#17191d'},parentId:null,zIndex:id,points,asset:null})}
  for(let i=0;i<4;i++)elements.push({id:`image_${String(id++).padStart(3,'0')}`,kind:'IMAGE',label:`Screenshot ${i+1}`,geometry:{x:100+i*300,y:1900,width:220,height:140,rotation:0},style:{fill:'#f4f5f7',stroke:'#626975',strokeWidth:1.5,textColor:'#17191d'},parentId:null,zIndex:id,asset:{artifactRef:`diagram-assets/${state.projectId}/${imageHash}.png`,mimeType:'image/png',byteLength:imageBytes.length}})
  const edges=Array.from({length:160},(_,i)=>({id:`rel_${String(i).padStart(3,'0')}`,sourceId:elements[i%elements.length].id,targetId:elements[(i*7+13)%elements.length].id,label:i<80?`relation ${i+1}`:'',kind:i%2?'ARROW':'LINE',stroke:'#626975',strokeWidth:1.5})).map((edge,i)=>edge.sourceId===edge.targetId?{...edge,targetId:elements[(i+1)%elements.length].id}:edge)
  await page.evaluate(async({state,elements,edges})=>window.nodus.context.saveDiagram({projectId:state.projectId,nodeId:state.nodeId,title:'EV6 representative workload',elements,edges,formatVersion:2,expectedVersion:null}),{state,elements,edges})
  const diagramNode=page.getByRole('article',{name:'Diagram node',exact:true});await diagramNode.click();const close=page.getByRole('button',{name:'Close inspector',exact:true});if(await close.count())await close.click()
  const openRecovery=await recoverWindow(native);await writeFile(join(evidence,'open-window-recovery.json'),JSON.stringify(openRecovery,null,2));const beforeOpen=await readWindowState(native,'.canvas-flow-surface');const started=performance.now();await diagramNode.getByRole('button',{name:'Open whiteboard',exact:true}).click();const stage=page.getByLabel('Diagram whiteboard');await stage.waitFor();await page.waitForFunction(()=>document.querySelector('[data-element-count="96"][data-relationship-count="160"]'));const openMs=performance.now()-started;const afterOpen=await readWindowState(native,'.diagram-stage');const openBeforeValidity=classifyWindowState(beforeOpen,selfExpected(beforeOpen),{requireFocus:true});const openAfterValidity=classifyWindowState(afterOpen,selfExpected(afterOpen),{requireFocus:true});segments.push({name:'open',durationMs:openMs,recovery:openRecovery,before:beforeOpen,after:afterOpen,valid:openBeforeValidity.valid&&openAfterValidity.valid,reasonCodes:[...openBeforeValidity.reasonCodes,...openAfterValidity.reasonCodes],thresholdMet:openBeforeValidity.valid&&openAfterValidity.valid?openMs<=1500:null});await writeFile(join(evidence,'open.json'),JSON.stringify(segments.at(-1),null,2))
  observer=await createWindowValidityObserver({native,page,desktop,evidence,scenario:'ev6-diagram',surfaceSelector:'.diagram-stage',sampleIntervalMs:100})
  const box=await stage.boundingBox()
  await measure('pan',async()=>{await page.getByRole('button',{name:'Pan',exact:true}).click();await page.mouse.move(box.x+500,box.y+400);await page.mouse.down();for(let i=1;i<=40;i++)await page.mouse.move(box.x+500+i*3,box.y+400+Math.sin(i/5)*40,{steps:1});await page.mouse.up()})
  await measure('zoom',async()=>{for(let i=0;i<30;i++)await stage.dispatchEvent('wheel',{deltaY:i<15?-80:80,bubbles:true,cancelable:true})})
  await page.getByRole('button',{name:'Select',exact:true}).click();const shapes=stage.locator('[data-element-id^="shape_"]');const visibleShapeIndices=[0,1,2,3,4,5,11,12,13,14,15,16];for(const [position,index] of visibleShapeIndices.entries())await shapes.nth(index).click({modifiers:position?['Shift']:[]})
  await measure('move',async()=>{const item=shapes.first();const itemBox=await item.boundingBox();await page.mouse.move(itemBox.x+itemBox.width/2,itemBox.y+itemBox.height/2);await page.mouse.down();for(let i=1;i<=36;i++)await page.mouse.move(itemBox.x+itemBox.width/2+i*2,itemBox.y+itemBox.height/2+i,{steps:1});await page.mouse.up()})
  await measure('freehand',async()=>{await page.getByRole('button',{name:'Freehand',exact:true}).click();await page.mouse.move(box.x+420,box.y+650);await page.mouse.down();for(let i=1;i<=48;i++)await page.mouse.move(box.x+420+i*5,box.y+650+Math.sin(i/3)*24,{steps:1});await page.mouse.up()})
  await measure('save',async()=>{await page.getByRole('button',{name:'Save diagram',exact:true}).click();await page.getByText(/Saved locally .* v2/u).waitFor()})
  await observer.stop();observer=null
  const invalid=segments.some(segment=>segment.valid===false||segment.validity?.valid===false);const failed=!invalid&&segments.some(segment=>segment.thresholdMet===false);const status=invalid?'BENCHMARK_INVALID':failed?'PERFORMANCE_FAIL':'PASS'
  const result={status,preregistration,fixture,pageErrors,segments,rendered:{elements:Number(await stage.getAttribute('data-element-count')),relationships:Number(await stage.getAttribute('data-relationship-count'))}}
  await writeFile(join(evidence,'result.json'),JSON.stringify(result,null,2));process.stdout.write(JSON.stringify({status,evidence,segments:segments.map(segment=>({name:segment.name,valid:segment.valid??segment.validity?.valid,thresholdMet:segment.thresholdMet,fps:segment.frame?.fps,p95FrameMs:segment.frame?.p95FrameMs,durationMs:segment.durationMs??segment.frame?.durationMs}))})+'\n');assert.equal(status,'PASS');assert.deepEqual(pageErrors,[])
}catch(error){if(observer)await observer.stop().catch(()=>undefined);await writeFile(join(evidence,'result.json'),JSON.stringify({status:'HARNESS_OR_PRODUCT_FAILURE',preregistration,fixture,pageErrors,segments,error:String(error),stack:error.stack},null,2));throw error}finally{await app?.close().catch(()=>undefined)}
