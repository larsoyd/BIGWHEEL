// A page of boxes whose places the test sets, and a clock that only the test turns
import assert from 'node:assert/strict'
import {frame} from '../../src/flow.js'
export const time={ms:1000}
globalThis.performance={now:()=>time.ms}
const spun=(deg,[x,y])=>{const r=deg*Math.PI/180;return [x*Math.cos(r)-y*Math.sin(r),x*Math.sin(r)+y*Math.cos(r)]}
globalThis.getComputedStyle=node=>({transform:node,transformOrigin:node.w/2+'px '+node.w/4+'px',scale:node.style.kept.get('scale')??'none',rotate:node.style.kept.get('rotate')??'none'})
globalThis.DOMMatrix=class{constructor({shift:[e,f],lean}){const [a,b]=spun(lean,[1,0]);Object.assign(this,{a,b,c:-b,d:a,e,f})}}
export const lane=(node,name,rest)=>parseFloat(node.style.kept.get(name)??rest)
export function box({x=0,y=0,w=100,h,shift=[0,0],lean=0,names=''}={}){
 const kept=new Map,marks=new Set(names.split(' ').filter(Boolean)),children=[]
 const node={x,y,w,h,shift,lean,children,childNodes:children,attributes:[],nodeName:'DIV',className:names,isEqualNode:()=>true,inert:false,gone:false,parentElement:null,dataset:{},
  get offsetWidth(){return node.w},get offsetHeight(){return node.h??node.w/2},get firstChild(){return children[0]??null},
  style:{kept,setProperty:(name,v)=>kept.set(name,v),removeProperty:name=>kept.delete(name)},
  classList:{add:name=>marks.add(name),remove:name=>marks.delete(name),contains:name=>marks.has(name)},
  querySelector:where=>children.find(own=>own.matches(where))??null,
  matches:where=>where.split(',').some(name=>name.startsWith('.')&&marks.has(name.slice(1).split(':')[0])),
  remove(){node.gone=true;const kin=node.parentElement?.children;kin?.splice(kin.indexOf(node),1);node.parentElement=null},
  append(...more){for(const own of more){own.parentElement?.children.splice(own.parentElement.children.indexOf(own),1);children.push(own);own.parentElement=node}},
  prepend(...more){node.append(...more);children.unshift(...children.splice(-more.length||children.length))},
  replaceWith(other){const kin=node.parentElement,at=kin.children.indexOf(node);kin.append(other);kin.children.splice(kin.children.indexOf(other),1);kin.children[at]=other;node.parentElement=null},
  get at(){return (kept.get('translate')??'0px 0px').split(' ').map(parseFloat)},
  getBoundingClientRect(){
   const [s,t=s]=String(kept.get('scale')??1).split(' ').map(Number),[dx,dy]=node.at,[e,f]=spun(lane(node,'rotate',0),node.shift.map(v=>v*s)),w=node.w*s,h=node.offsetHeight*t,[a,b]=spun(lane(node,'rotate',0)+node.lean,[1,0]).map(Math.abs)
   const width=w*a+h*b,height=w*b+h*a,[px,py]=node.parentElement?.at??[0,0]
   const left=node.x+dx+px+e-width/2,top=node.y+dy+py+f-height/2
   return {left,top,right:left+width,bottom:top+height,width,height}
  }}
 return node
}
export const turn=(span,hz=60)=>{const end=time.ms+span*1000;while(time.ms<end-1e-6){time.ms=Math.min(end,time.ms+1000/hz);frame(time.ms)}}
export const near=(a,b,far=2e-3,note)=>assert(Math.abs(a-b)<=far,(note??'')+' '+a+' is not '+b)
