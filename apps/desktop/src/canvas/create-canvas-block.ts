import type { NodeType } from '@nodus/domain'
import type { CanvasEditor } from './editor-store.js'
import { getCanvasFlow } from './canvas-flow.js'
import { vacantNodePosition } from './structure-commands.js'
export const canvasCreationSizes: Readonly<Record<NodeType, { width: number; height: number }>> = {
  CONVERSATION: {width:720,height:560}, TERMINAL:{width:680,height:460}, NOTE:{width:400,height:300},
  DIAGRAM:{width:480,height:340}, FILES:{width:400,height:320}, BROWSER:{width:600,height:420},
}
export function createCanvasBlock(editor: CanvasEditor, type: NodeType, size = canvasCreationSizes[type]) {
  if (editor.store.getState().mode !== 'EDIT') throw Error('Switch the Canvas to Edit before adding a block')
  const rect=document.querySelector('.canvas-flow-surface')?.getBoundingClientRect(), flow=getCanvasFlow(editor)
  const center=rect && flow ? flow.screenToFlowPosition({x:rect.left+rect.width/2,y:rect.top+rect.height/2}) : {x:120,y:100}
  const id=crypto.randomUUID(), position={x:center.x-size.width/2,y:center.y-size.height/2}
  editor.perform(structure=>({...structure,nodes:[...structure.nodes,{id,type,position:vacantNodePosition(structure,position,size),size,frameId:null}]}))
  editor.changes(editor.store.getState().nodes.map(node=>({id:node.id,type:'select' as const,selected:node.id===id})))
  editor.selectInspector(null)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{const node=editor.structure.nodes.find(value=>value.id===id), area=document.querySelector('.canvas-flow-surface')?.getBoundingClientRect();if(!flow||!node||!area)return;const top=140,bottom=84,zoom=Math.min(1,Math.max(.3,(area.height-top-bottom)/size.height),(area.width-48)/size.width);void flow.setViewport({x:area.width/2-(node.position.x+size.width/2)*zoom,y:top+(area.height-top-bottom)/2-(node.position.y+size.height/2)*zoom,zoom},{duration:160}) }))
  return id
}
