import assert from 'node:assert/strict'
import {newRun,evaluate,fusions} from './src/run.js'
import {chainPlan} from './src/chain.js'
import {drawChain} from './src/chainFx.js'

// Records the pictures a frame draws, everything else on the canvas is ignored
function recorder(){
 const drawn=[],stack=[]
 const ink={addColorStop(){}}
 const own={globalAlpha:1,
  save(){stack.push(own.globalAlpha)},restore(){own.globalAlpha=stack.pop()},
  drawImage:(img,sx,sy,sw,sh,x,y,w)=>drawn.push({id:img.id,size:w,alpha:own.globalAlpha}),
  createLinearGradient:()=>ink,createRadialGradient:()=>ink,createConicGradient:()=>ink,measureText:()=>({width:100}),canvas:{width:2560,height:1072}}
 return {drawn,c:new Proxy(own,{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})}
}
const images=Array.from({length:60},(_,id)=>({id,width:960,naturalWidth:960}))
// A spin of any kind that makes the pair fire
function fire(rel){
 for(let j=0;j<16;j++)for(const nudged of [true,false])for(let k=0;k<12;k++){
  const run={...newRun(),floor:5,rel,turn:k%5,hit:k%3!==1,last:2,mask:6,heat:k%3,left:1+k%5,landed:1,style:k%4}
  const out=evaluate(run,j,nudged)
  if(chainPlan(out).steps.some(s=>s.artifact!==undefined))return out
 }
 assert.fail('pair=['+rel+'] never fires')
}
let pairs=0
for(const rel of fusions.map(f=>f.slice(0,2)))for(const fast of [false,true])for(const soft of [false,true]){
 const plan=chainPlan(fire(rel),fast),step=plan.steps.find(s=>s.artifact!==undefined)
 pairs++
 let shown=0,largest=0
 for(let time=step.at;time<step.at+step.duration;time+=1/180){
  const {c,drawn}=recorder()
  drawChain(c,images,{x:0,y:0,r:207},{...plan,steps:[step]},time,soft)
  const sources=drawn.filter(d=>step.icon.includes(d.id)),whole=drawn.find(d=>d.id===step.artifact)
  if(sources.length<2||sources[0].alpha<.05)continue
  shown++
  assert.ok(whole,'pair=['+rel+'] missing at_ms='+Math.round(1000*(time-step.at))+' fast='+fast+' soft='+soft)
  assert.ok(whole.size>=60,'pair=['+rel+'] size='+whole.size.toFixed(0)+' at_ms='+Math.round(1000*(time-step.at)))
  largest=Math.max(largest,whole.size)
 }
 assert.ok(shown>20&&largest>=146,'frames='+shown+' largest='+largest)
}
console.log('[pair] ok cases='+pairs)
