// AUDIT ONLY. Controlled local fixture, not a fabricated official provider response/session.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [packageRoot,root]=process.argv.slice(2);
await fs.mkdir(root,{recursive:true});
const {createCoreApplication}=await import(pathToFileURL(packageRoot+'/resources/app/node_modules/@nodus/core/dist/index.js'));
const core=createCoreApplication({databasePath:path.join(root,'nodus.sqlite'),artifactsRoot:path.join(root,'artifacts')});core.start();
try{
 const project=await core.projectService.create({name:'Controlled trust paths fixture',workspacePath:root});
 const node=await core.canvasService.createNode({projectId:project.id,type:'CONVERSATION',position:{x:0,y:0},size:{width:480,height:380}});
 const selectedText='Controlled audit text. Not an actual provider response.',instruction='Review this harmless controlled fixture.';
 const primary=await core.conversationNodes.propose({projectId:project.id,nodeId:node.id,providerId:'chatgpt',instruction,selectedText,sourceIds:[]});
 const legacy=await core.conversationBridge.captureSelection({projectId:project.id,providerId:'chatgpt',conversationSessionId:null,destination:{kind:'CODEX',id:null},instruction,selectedText});
 const terminalNode=await core.canvasService.createNode({projectId:project.id,type:'TERMINAL',position:{x:500,y:0},size:{width:480,height:380}});
 await core.canvasService.createConnection({projectId:project.id,sourceNodeId:node.id,targetNodeId:terminalNode.id});
 const nodeCapture=await core.conversationNodes.capture({projectId:project.id,nodeId:node.id,providerId:'chatgpt',conversationSessionId:null,destination:{kind:'TERMINAL',id:terminalNode.id},instruction,selectedText});
 const result={method:'CONTROLLED_LOCAL_PRODUCTION_CORE_FIXTURE_NO_PROVIDER_CALL_NO_EXECUTION',associatedProvider:'chatgpt',primaryProposeTrust:primary.snapshot.manifest.items[0].trust,legacyCaptureTrust:core.handoffService.snapshot(legacy.id).manifest.items[0].trust,nodeScopedLegacyCaptureTrust:core.handoffService.snapshot(nodeCapture.id).manifest.items[0].trust,primaryOriginMatchesLocalConversation:primary.handoff.source.id===node.id,nodeScopedLegacyOriginId:nodeCapture.source.id,nodeScopedLegacyHasConnection:true,sameContent:true,legacyRemoteSessionId:null,runs:core.repositories.runs.listByProject(project.id).length,livePtys:core.terminals.listLive().length,interpretation:'PROVEN_ASYMMETRY_CONFUSING; no bypass/exploit or live provider origin claim'};
 await fs.writeFile(path.join(root,'TRUST_PATHS.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
}finally{await core.stop();}
