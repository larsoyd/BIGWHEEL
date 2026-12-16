import charts from './sheets.js'
import {punch,drawSurge} from './surge.js'
function load(src){let img=new Image();img.src=src;return img}
export function showtime(){
 const assets=[]
 const canvas=document.getElementById('cut'),game=document.getElementById('game')
 const c=canvas.getContext('2d')
 const zoomTargets=['wheel','globe'].map(id=>document.getElementById(id))
 let start=0,active,rate=1
 function clear(){game.style.transform='';zoomTargets.forEach(el=>el.style.removeProperty('--zoom'));canvas.hidden=true;active=null}
 function show(t,result,duration){
  for(let i of result.icons)assets[i]??=load(charts[i])
  start=t;active=result;rate=2.05/duration;canvas.hidden=false
 }
 function tick(t,counter){
  if(!active)return
  let age=(t-start)*rate
  if(age>=(['perk','out'].includes(active.kind)?1.12:2.05)){clear();return}
  if(age<0)return
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio,2200/w,1540/h)
  if(canvas.width!==Math.round(w*r)||canvas.height!==Math.round(h*r)){
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)
  }
  c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
  const {x,y,scale,roll}=punch(age,active.kind)
  game.style.transform='translate('+x*58+'%,'+y*58+'%) rotate('+roll*.6+'rad) scale('+(1+.36*(scale-1))+')'
  const zoom=1+.58*(scale-1)
  for(const el of zoomTargets)el.style.setProperty('--zoom',zoom)
  active.charge=counter
  drawSurge(c,assets,active,age,w,h)
  return {x:x*.58*w,y:y*.58*h,roll:roll*.6,scale:1+.36*(scale-1),zoom}
 }
 return {show,clear,tick}
}
