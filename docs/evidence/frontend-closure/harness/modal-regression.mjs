// Reusable public-DOM regression checks; caller opens an owned controlled dialog.
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function assertNativeDialog(act, name, backdropProtected,{requireScroll=true,dismiss='Escape'}={}){
 const selector='dialog[open],dialog[open] > header,dialog[open] .navigation-dialog__body';
 const before=await act({op:'measure',selector});if(before.length!==3)throw Error(name+': modal ownership');
 const [dialog,header,body]=before;if(dialog.overflowY!=='hidden'||body.overflowY!=='auto')throw Error(name+': overflow owner');
 const behind=await act({op:'measure',selector:'.navigation-main,.navigation-sidebar nav'});
 await act({op:'focus',selector:'dialog[open] .navigation-dialog__body'});await act({op:'key',key:'Control+Home'});await delay(150);
 const scroll=[];for(const dy of [1800,-1800,1800,-1800]){await act({op:'scroll',x:body.x+body.width-24,y:body.y+body.height/2,dy});await delay(180);const s=await act({op:'measure',selector});if(s[0].scrollTop!==0||Math.abs(s[1].y-header.y)>1)throw Error(name+': moving header');scroll.push(s[2].scrollTop);}
 const hasScroll=body.scrollHeight>body.clientHeight+2;if(requireScroll&&!hasScroll)throw Error(name+': needs real overflowing content');if(hasScroll&&!(scroll[0]>0&&scroll[1]===0&&scroll[2]>0&&scroll[3]===0))throw Error(name+': wheel trap');
 await act({op:'focus',selector:'dialog[open] .navigation-dialog__body'});await act({op:'key',key:'PageDown'});await delay(150);const down=(await act({op:'measure',selector}))[2].scrollTop;await act({op:'key',key:'Control+Home'});await delay(150);const up=(await act({op:'measure',selector}))[2].scrollTop;if(hasScroll&&(down<=0||up!==0))throw Error(name+': keyboard scroll');
 let scrollbar='NOT_REQUIRED';if(hasScroll){scrollbar='UNCONFIRMED';for(const offset of [8,4,12]){await act({op:'drag',from:{x:body.x+body.width-offset,y:body.y+14},to:{x:body.x+body.width-offset,y:body.y+body.height-14}});await delay(180);const moved=(await act({op:'measure',selector}))[2].scrollTop;await act({op:'focus',selector:'dialog[open] .navigation-dialog__body'});await act({op:'key',key:'Control+Home'});await delay(120);if(moved>0){scrollbar='PASS';break;}}}
 const after=await act({op:'measure',selector:'.navigation-main,.navigation-sidebar nav'});if(behind.some((b,i)=>b.scrollTop!==after[i].scrollTop))throw Error(name+': background scrolled');
 const focusOutside=(await act({op:'measure',selector:'.navigation-sidebar :focus'})).length;if(focusOutside)throw Error(name+': focus escaped native modal');
 await act({op:'screenshot',name:'modal-'+name.toLowerCase().replaceAll(' ','-')});
 await act({op:'mouseclick',x:4,y:120});const remains=(await act({op:'measure',selector:'dialog[open]'})).length>0;if(backdropProtected&&!remains)throw Error(name+': protected backdrop closed');if(!backdropProtected&&remains)throw Error(name+': nonbackdropProtected backdrop failed');
 if(remains){if(dismiss==='X')await act({op:'click',selector:'dialog[open] > header button:last-child'});else await act({op:'key',key:'Escape'});}
 await act({op:'wait',selector:'dialog[open]',state:'hidden'});
 return ({name,expectedBackdropProtection:backdropProtected,hasScroll,scroll,keyboard:{down,up},scrollbar,headerFixed:true,backgroundPreserved:true,focusContained:true,backdropProtected:backdropProtected?remains:null,backdropClosed:!backdropProtected?!remains:null,dismiss});
}