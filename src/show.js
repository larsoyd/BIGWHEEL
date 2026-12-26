import {picture} from './sheets.js'
import {painted} from './ready.js'
import {readout} from './tally.js'
import {punch,drawSurge} from './surge.js'
import {isMoving,move,through} from './flow.js'
export function showtime(){
 const assets=[]
 const canvas=document.getElementById('cut'),game=document.getElementById('game')
 const c=canvas.getContext('2d')
 const zoomTargets=['wheel','globe'].map(id=>document.getElementById(id))
 let start=0,active,rate=1
 // What the camera shows is the push of the moment and what is left of the one before
 const lanes=['x','y','roll','cabinet','zoom'],still=[0,0,0,1,1],left={}
 let pushed=still,over=still.map(()=>0),speeds=over,seen=-1
 through(left,values=>{over=lanes.map(lane=>values[lane]);place()})
 function place(){
  const [x,y,roll,cabinet,zoom]=pushed.map((v,k)=>v+over[k]),far=pushed!==still||over.some(v=>v)
  game.style.transform=far?'translate('+x*58+'%,'+y*58+'%) rotate('+roll+'rad) scale('+cabinet+')':''
  for(const el of zoomTargets)el.style.scale=far?zoom:''
  return {x:x*.58*innerWidth,y:y*.58*innerHeight,roll,scale:cabinet,zoom}
 }
 function push(next,time){
  if(seen>=0&&time>seen)speeds=next.map((v,k)=>(v-pushed[k])/(time-seen))
  pushed=next;seen=time
 }
 function size(){
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio,2200/w,1540/h)
  const width=Math.round(w*r),height=Math.round(h*r)
  if(canvas.width!==width)canvas.width=width
  if(canvas.height!==height)canvas.height=height
  return r
 }
 // Establish the exact backing size before the first reveal, while hidden.
 size()
 function clear(){
  const from=lanes.map((lane,k)=>[lane,[pushed[k]+over[k]-still[k],speeds[k],0]])
  pushed=still;seen=-1;speeds=still.map(()=>0)
  if(active)move(left,Object.fromEntries(lanes.map(lane=>[lane,0])),{span:.26,pose:Object.fromEntries(from)})
  canvas.hidden=true;active=null
 }
 function show(t,result,duration){
  for(let i of result.icons)assets[i]=picture(i)
  start=t;active=result;rate=2.05/duration
  canvas.classList.remove('faint');canvas.hidden=false
 }
 function tick(t,counter){
  if(!active)return isMoving(left)?place():undefined
  let age=(t-start)*rate
  if(age>=(['perk','out'].includes(active.kind)?1.12:2.05)){clear();return}
  if(age<0)return
  const w=innerWidth,h=innerHeight,r=size()
  c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
  const {x,y,scale,roll}=punch(age,active.kind)
  // a table that sinks still has to cover the screen up to its edges
  const cabinet=scale<1?1+3*Math.abs(y)+Math.abs(roll):1+.36*(scale-1)
  push([x,y,roll*.6,cabinet,1+.58*(scale-1)],t)
  active.charge=counter
  drawSurge(c,assets,active,age,w,h)
  return place()
 }
 // Chrome builds a shader per way of drawing, so each kind of moment is drawn once, too faint to see
 function* rehearse(plan){
  const icons=[8,1]
  yield ()=>{if(active)return;for(const i of icons)assets[i]=picture(i);canvas.classList.add('faint');canvas.hidden=false}
  for(const kind of plan.loss?['loss']:['royal','match','perk'])for(let age=.03;age<2.05;age+=.17)yield ()=>{
   if(active)return
   const w=innerWidth,h=innerHeight,r=size()
   c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
   drawSurge(c,assets,{kind,style:0,tag:'MATCH',icons,plan,charge:readout(plan,age)},age,w,h)
   return painted()
  }
  yield ()=>{canvas.classList.remove('faint');if(!active)canvas.hidden=true}
 }
 return {show,clear,tick,rehearse}
}
