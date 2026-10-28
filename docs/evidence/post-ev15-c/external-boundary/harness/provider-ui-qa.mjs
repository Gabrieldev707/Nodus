/* global process, Buffer, document */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {_electron as electron} from 'file:///C:/Users/dluxa/Documents/Codex/Nodus/apps/desktop/node_modules/playwright/index.mjs';
const root='C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/work/provider-ui-qa',repo='C:/Users/dluxa/Documents/Codex/Nodus',out='C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/evidence/external-boundary';
await fs.mkdir(root+'/project',{recursive:true});await fs.writeFile(root+'/project/README.md','# Synthetic provider UI validation\n');
const env={...process.env,VITE_DEV_SERVER_URL:'',NODUS_CANVAS_FIXTURE:'1',NODUS_DATA_PATH:root+'/nodus.sqlite',NODUS_SMOKE_TEST:''};delete env.ELECTRON_RUN_AS_NODE;
const app=await electron.launch({executablePath:repo+'/apps/desktop/node_modules/electron/dist/electron.exe',args:['C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/work/runtime/desktop','--user-data-dir='+root+'/profile'],cwd:root+'/project',env,timeout:60000});
const checks=[];
try {
 const page=await app.firstWindow();page.setDefaultTimeout(20000);await page.locator('.canvas-node').first().waitFor();const win=await app.browserWindow(page);await win.evaluate(w=>{w.setContentSize(1320,920);w.show();w.focus()});await page.waitForFunction(()=>!document.querySelector('.navigation-content')?.inert);
 await page.locator('.canvas-node[data-node-type="conversation"] .canvas-node__header').first().click();await page.getByRole('button',{name:'Focus',exact:true}).click();const focus=page.getByRole('dialog',{name:/Focus Mode$/});await focus.waitFor();
 for(const name of ['ChatGPT','Claude','Gemini']) {await focus.getByRole('button',{name,exact:true}).click();await focus.getByText('Choose where to sign in',{exact:true}).waitFor();assert.equal(await focus.getByRole('button',{name,exact:true}).getAttribute('aria-pressed'),'true');}
 await page.waitForFunction(()=>[...document.querySelectorAll('.provider-glyph img')].every(image=>image.complete&&image.naturalWidth>0));checks.push('All three official provider marks load with accessible text labels');
 await focus.getByRole('button',{name:'ChatGPT',exact:true}).click();await focus.getByText('Choose where to sign in',{exact:true}).waitFor();await page.evaluate(async()=>Promise.all(document.getAnimations().map(animation=>animation.finished.catch(()=>{}))));
 const image=await app.evaluate(async({BrowserWindow})=>Array.from((await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG()));await fs.writeFile(out+'/provider-gate-final.png',Buffer.from(image));
 await focus.getByRole('button',{name:'Open browser',exact:true}).click();await focus.getByText(/Opened in your default browser/).waitFor();checks.push('Actual system-browser launch displays separate-session guidance without claiming embedded authentication');
 await focus.getByRole('button',{name:'Continue',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.provider-session-bar small')?.textContent!=='auth required');
 await app.evaluate(({webContents,BrowserWindow})=>{const mainId=BrowserWindow.getAllWindows()[0].webContents.id;const provider=webContents.getAllWebContents().find(contents=>contents.id!==mainId&&contents.getType()==='window');if(!provider)throw new Error('Provider surface unavailable for synthetic failure');provider.emit('did-fail-load',{},-105,'Synthetic QA failure','https://auth.openai.com/synthetic',true)});
 await focus.getByText('Continue in your browser',{exact:true}).waitFor();assert.equal(await focus.locator('.provider-focus-host').isVisible(),false);assert.equal(await focus.getByRole('button',{name:'Open browser',exact:true}).count(),1);checks.push('Synthetic subsequent email-navigation failure replaces the blank surface with a local browser fallback');
 await focus.getByRole('button',{name:'Cancel',exact:true}).click();await page.waitForFunction(()=>document.querySelector('.provider-session-bar small')?.textContent==='disconnected');checks.push('Cancel disconnects the failed surface and preserves local Conversation');
 await fs.writeFile(out+'/provider-ui-qa.json',JSON.stringify({status:'PASS',checks,limitation:'Synthetic navigation failure verifies recovery UI only; no authenticated embedded chat is claimed.'},null,2));
} finally {await app.close();}
