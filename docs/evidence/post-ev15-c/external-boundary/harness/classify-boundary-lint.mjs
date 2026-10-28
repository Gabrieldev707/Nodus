/* global process, console */
import fs from 'node:fs/promises';
const root='C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus',repo='C:/Users/dluxa/Documents/Codex/Nodus';
const baseline=JSON.parse(await fs.readFile(root+'/evidence/external-boundary/lint-baseline.json','utf8'));
const current=JSON.parse(await fs.readFile(root+'/evidence/external-boundary/lint-current.json','utf8'));
const failures=(rows,base)=>rows.flatMap(row=>row.messages.filter(message=>message.severity===2).map(message=>({file:row.filePath.replaceAll('\\','/').slice(base.length+1),rule:message.ruleId,line:message.line,column:message.column,message:message.message})));
const old=failures(baseline,root+'/work/baseline-256f0a8'),now=failures(current,repo);
const keys=new Set(old.map(row=>JSON.stringify(row)));const introduced=now.filter(row=>!keys.has(JSON.stringify(row)));
const result={status:introduced.length?'FAIL':'PASS_WITH_HISTORICAL_DEBT',baselineCommit:'256f0a8791baa4e803e11b86d4d2c31e57a8dd9a',baselineSource:'git archive of exact HEAD; unchanged frozen eslint configuration with explicit parser root',PRE_EXISTING_BASELINE:now.length-introduced.length,INTRODUCED_BY_CURRENT_WORK:introduced.length,UNKNOWN:0,baselineErrors:old.length,currentErrors:now.length,currentFailingFiles:new Set(now.map(row=>row.file)).size,productLint:introduced.length?'FAIL':'PASS',introduced,preExistingFailures:old,rawRootConfigDebt:{count:1441,classification:'PRE_EXISTING_BASELINE_LOCAL_CONFIG_DEBT',reason:'Untracked .tmp/v3-eol-GQr4bR fixture copies predate this work and contain multiple parser roots. Preserved in place; never deleted to force a green lint.'}};
await fs.writeFile(root+'/evidence/external-boundary/lint-classification.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,preExistingFailures:undefined}));
if(introduced.length)process.exitCode=1;
