import {picture} from './sheets.js'
import {painted} from './ready.js'
import {readout} from './tally.js'
import {punch,drawSurge} from './surge.js'
export function showtime(){
 const assets=[]
 const canvas=document.getElementById('cut'),game=document.getElementById('game')
 const c=canvas.getContext('2d')
 const zoomTargets=['wheel','globe'].map(id=>document.getElementById(id))
 let start=0,active,rate=1
 function size(){
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio,2200/w,1540/h)
  const width=Math.round(w*r),height=Math.round(h*r)
  if(canvas.width!==width)canvas.width=width
  if(canvas.height!==height)canvas.height=height
  return r
 }
 // Establish the exact backing size before the first reveal, while hidden.
 size()
 function clear(){game.style.transform='';zoomTargets.forEach(el=>el.style.removeProperty('scale'));canvas.hidden=true;active=null}
 function show(t,result,duration){
  for(let i of result.icons)assets[i]=picture(i)
  start=t;active=result;rate=2.05/duration
  canvas.classList.remove('faint');canvas.hidden=false
 }
 function tick(t,counter){
  if(!active)return
  let age=(t-start)*rate
  if(age>=(['perk','out'].includes(active.kind)?1.12:2.05)){clear();return}
  if(age<0)return
  const w=innerWidth,h=innerHeight,r=size()
  c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
  const {x,y,scale,roll}=punch(age,active.kind)
  // a table that sinks still has to cover the screen up to its edges
  const cabinet=scale<1?1+3*Math.abs(y)+Math.abs(roll):1+.36*(scale-1)
  game.style.transform='translate('+x*58+'%,'+y*58+'%) rotate('+roll*.6+'rad) scale('+cabinet+')'
  const zoom=1+.58*(scale-1)
  for(const el of zoomTargets)el.style.scale=zoom
  active.charge=counter
  drawSurge(c,assets,active,age,w,h)
  return {x:x*.58*w,y:y*.58*h,roll:roll*.6,scale:cabinet,zoom}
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
