import {thresholds} from './milestones.js'

// All parts live on the existing track. Only the transform and opacity of the
// small overlays change during a burst, so the control never moves under a tap.
export function goalMeter(){
 const track=document.getElementById('track')
 const fill=document.getElementById('fill')
 const cash=document.getElementById('cash')
 function part(name){
  const node=document.createElement('i')
  node.className=name
  node.setAttribute('aria-hidden','true')
  track.appendChild(node)
  return node
 }
 const lights=thresholds.map(at=>{
  const node=part('contact')
  node.style.left=at*100+'%'
  return node
 })
 const pin=part('goalPin'),wave=part('goalWave'),flash=part('goalFlash')
 const rays=Array.from({length:12},(_,i)=>{
  const ray=part('goalRay')
  ray.style.rotate=i*30+'deg'
  return ray
 })
 let previous=-1,stage=-1
 function paint(sum,goal){
  const ratio=Math.min(1,Math.max(0,sum/goal))
  if(ratio===previous)return
  previous=ratio
  fill.style.width=ratio*100+'%'
  const next=ratio>=1?5:thresholds.filter(t=>ratio>=t).length
  if(stage===next)return
  stage=next
  lights.forEach((lamp,i)=>lamp.classList.toggle('lit',i<stage))
  track.classList.toggle('near',stage===4)
  track.classList.toggle('filled',stage===5)
 }
 function pulse(node,power,duration){
  node.animate([{scale:'1'},{scale:String(power),offset:.18},{scale:'1'}],{duration,easing:'ease-out'})
 }
 function light(index,soft){
  if(!soft)pulse(lights[index],2.65,295)
 }
 function ring({kind,repeat},soft){
  const over=kind==='over'
  track.style.setProperty('--spark',over?'#ffcd45':'#59ffec')
  const duration=repeat?430:760
  if(!cash.hidden&&!soft)pulse(cash,repeat?1.034:1.075,480)
  flash.animate([{opacity:0},{opacity:soft?.32:1,offset:.08},{opacity:0}],{duration:duration*.65})
  if(soft)return
  pulse(pin,repeat?1.6:2.5,duration*.66)
  wave.animate([{scale:'.25',opacity:1},{scale:repeat?'2.1':'3.8',opacity:0}],{duration:duration*.76,easing:'ease-out'})
  rays.forEach((ray,i)=>{
   const distance=(repeat?3.3:5.7)+(i%3)*1.12
   ray.animate([
    {transform:'translateX(.44em) scaleX(.24)',opacity:0},
    {transform:'translateX(1.7em) scaleX(1)',opacity:1,offset:.23},
    {transform:'translateX('+distance+'em) scaleX(.15)',opacity:0}
   ],{duration:duration*(.56+.07*(i%4)),easing:'ease-out'})
  })
 }
 return {paint,light,ring}
}
