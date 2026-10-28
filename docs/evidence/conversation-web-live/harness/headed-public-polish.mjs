import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const [repo,pack,root]=process.argv.slice(2);
const {_electron}=await import(pathToFileURL(repo+'/apps/desktop/node_modules/playwright/index.mjs').href);
await fs.mkdir(root+'/workspace',{recursive:true});
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;delete env.NODUS_DATA_PATH;
let app,page;
const result={status:'RUNNING',method:'REAL_PACKAGED_ELECTRON_PUBLIC_WEB_UI_ONLY',authentication:'NOT_ATTEMPTED; NO_AUTH_STATE_INJECTION',transport:'REAL_PUBLIC_WEB_NO_FETCH_OVERRIDE',accountData:'NOT_READ',cases:[],actions:[],rendererErrors:[]};
const eventual=async(fn,timeout=20000)=>{const end=Date.now()+timeout;while(true){try{return await fn()}catch(e){if(Date.now()>end)throw e;await new Promise(r=>setTimeout(r,100));}}};
const button=name=>page.getByRole('button',{name,exact:true});
const selector=()=>page.getByLabel(/^(Conversation provider and mode|Provedor e modo da conversa)$/);
const closeInspector=async()=>{const close=page.getByRole('button',{name:/^(Close inspector|Fechar inspetor)$/});if(await close.count())await close.click();};
const focus=async()=>{const open=page.getByRole('button',{name:/^(Open Focus|Abrir Focus)$/});await open.first().click();await selector().waitFor();};
const canvas=async()=>{await page.getByRole('button',{name:/^(Back to Canvas|Voltar ao Canvas)$/}).click();await closeInspector();};
const appearance=async(locale,theme)=>{await canvas();await page.keyboard.press('Control+,');const dialog=page.locator('dialog.appearance-dialog[open]');await dialog.waitFor();await dialog.locator('select').first().selectOption('en');await button(theme).click();await page.getByLabel('Language',{exact:true}).selectOption(locale);await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});await focus();};
const localGeometry=async()=>page.locator('.provider-focus-controls:visible').evaluate(el=>{
 const viewport=el.getBoundingClientRect(),host=el.querySelector('.provider-focus-host'),box=host?.getBoundingClientRect(),session=el.querySelector('.provider-session-actions'),sessionBox=session?.getBoundingClientRect(),hybrid=el.closest('.hybrid-conversation').getBoundingClientRect();
 const controls=[...el.querySelectorAll('button')].filter(b=>!b.closest('details:not([open])')).map(b=>{const r=b.getBoundingClientRect();return {name:b.textContent?.trim(),width:r.width,height:r.height,insideWindow:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}});
 return {viewport:{x:viewport.x,y:viewport.y,width:viewport.width,height:viewport.height,bottom:viewport.bottom},host:box&&{x:box.x,y:box.y,width:box.width,height:box.height,bottom:box.bottom},maxHeight:getComputedStyle(el).maxHeight,hybridHeight:hybrid.height,state:host?.dataset.gatewayState,clientHeight:el.clientHeight,scrollHeight:el.scrollHeight,sessionVisible:!!sessionBox&&sessionBox.height>0&&sessionBox.top>=0&&sessionBox.bottom<=innerHeight+1,controls};
});
try{
 app=await _electron.launch({executablePath:pack+'/Nodus.exe',args:['--user-data-dir='+root+'/profile','--lang=en-US','--force-device-scale-factor=1'],cwd:root,env,timeout:60000});
 page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',e=>result.rendererErrors.push(e.message));await page.locator('.navigation-shell').waitFor();
 await (await app.browserWindow(page)).evaluate(w=>w.setContentSize(1320,820));
 const skip=page.getByRole('button',{name:/^(Skip setup|Pular configuração)$/});if(await skip.count())await skip.click();
 await app.evaluate(({dialog},folder)=>{dialog.showOpenDialog=async()=>({canceled:false,filePaths:[folder.replaceAll('/','\\')]});},root+'/workspace');
 await page.getByRole('button',{name:/^(Open project folder|Abrir pasta do projeto)$/}).first().click();await page.locator('.canvas-workspace').waitFor();
 await page.getByRole('button',{name:/^(Edit|Editar)$/}).click();await page.getByRole('button',{name:/^(Add Conversation node|Adicionar nó Conversa)$/}).click();await page.locator('.hybrid-compact').waitFor();await focus();
 result.actions.push('OWN_EMPTY_PROJECT_AND_CANVAS_CONVERSATION_CREATED_VIA_UI; FOLDER_CHOOSER_SETUP_STUB_ONLY');
 for(const size of [[1320,820],[980,700]])for(const locale of ['en','pt-BR'])for(const theme of ['Pure Light','Graphite','True Black']){
   await (await app.browserWindow(page)).evaluate((w,value)=>w.setContentSize(...value),size);
   await appearance(locale,theme);
   for(const [provider,label]of [['chatgpt','ChatGPT'],['claude','Claude'],['gemini','Gemini']]){
     await selector().selectOption('web:'+provider);await eventual(async()=>assert.equal(await selector().isEnabled(),true));
     const controls=page.locator('.provider-focus-controls:visible');await controls.getByRole('button',{name:label,exact:true}).click();await page.locator('.provider-focus-host[data-gateway-state=AUTH_REQUIRED]').waitFor();
     const browser=controls.getByRole('button',{name:/^(Open browser|Abrir navegador)$/});assert.equal(await browser.getAttribute('data-variant'),'primary');
     const reconnect=controls.getByRole('button',{name:/^(Reconnect|Reconectar)$/});const disconnect=controls.getByRole('button',{name:/^(Disconnect|Desconectar)$/});assert.equal(await reconnect.isVisible(),true);assert.equal(await disconnect.isVisible(),true);
     assert.equal(await controls.getByRole('button',{name:/^(More providers|Mais provedores)$/}).count(),0);
     await controls.getByRole('button',{name:/^(Try isolated sign-in inside Nodus|Tentar login isolado dentro do Nodus)$/}).click();
     await eventual(async()=>{const state=await page.locator('.provider-focus-host').getAttribute('data-gateway-state');assert.ok(state&&!['AUTH_REQUIRED','CONNECTING'].includes(state));},40000);
     const geometry=await localGeometry();
     assert.equal(geometry.sessionVisible,true);assert.ok(geometry.controls.every(c=>c.insideWindow),'Visible Nodus button outside content window');
     if(geometry.state==='AUTH_IN_PROGRESS'){
       if(size[1]===820)assert.ok(geometry.host.height>340,'Normal WEB viewport still capped at old 340px');assert.ok(geometry.host.height>=100);assert.ok(geometry.host.bottom<=size[1]+1,'Provider host outside window');assert.ok(geometry.viewport.bottom-geometry.host.bottom<20,'WEB host does not occupy the remaining height');assert.equal(geometry.maxHeight,'none');assert.ok(geometry.viewport.height/geometry.hybridHeight>0.7,'Old 48% compact cap remains');
       assert.equal(await controls.getByRole('button',{name:/^(I signed in successfully|Consegui entrar)$/}).isVisible(),true);
       assert.equal(await controls.getByRole('button',{name:/^(Embedded login is blocked|O login integrado está bloqueado|Login integrado bloqueado)$/}).isVisible(),true);
     }
     const origins=await app.evaluate(({webContents})=>webContents.getAllWebContents().map(w=>{try{return new URL(w.getURL()).origin}catch{return null}}).filter(origin=>origin?.startsWith('https://')));
     const record={size,locale,theme,provider,geometry,origins,authenticated:false};result.cases.push(record);
     if(size[0]===980&&locale==='pt-BR')await page.screenshot({path:root+'/public-'+provider+'-'+theme.replaceAll(' ','-')+'.png'});
     await disconnect.click();await eventual(async()=>assert.equal(await page.locator('.provider-focus-host').isVisible(),false));
   }
   console.log(JSON.stringify({size,locale,theme,cases:result.cases.length}));
 }
 assert.equal(result.cases.length,36);assert.equal(result.rendererErrors.length,0);
 result.status='PASS_PUBLIC_WEB_LAYOUT_36_CASES';
}catch(e){result.status='FAILED';result.error=String(e);console.error(result.error);await page?.screenshot({path:root+'/failure-public.png'}).catch(()=>{});process.exitCode=1;}
finally{await fs.writeFile(root+'/HEADED_PUBLIC_POLISH.local.json',JSON.stringify(result,null,2));await app?.close();}
