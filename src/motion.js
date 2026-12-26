import {travel} from './flow.js'
export const step=Math.PI/8
// the music beat never rests, so the wheel redraws once its lamps move a visible step
export function pace(){
 let angle=Infinity,pulse=0,last=-999
 return (t,a,flash,win,beat,dirty)=>{
  if(!dirty&&Math.abs(angle-a)<.00001&&!flash&&!win&&Math.abs(beat-pulse)<.1&&t-last<1/30)return false
  angle=a;pulse=beat;last=t
  return true
 }
}
export const ease=u=>1-Math.pow(1-u,3)*(1+3*u)
// Use the local floor so boarding Blacktide restarts the same six speeds.
export function floorTempo({floor},fast=false,soft=false){
 if(soft)return {turns:0,duration:.61,revealRate:1}
 const speed=1+.03*floor
 return {turns:fast?1:2,duration:(fast?1.19:2.56)/speed,revealRate:1+.015*floor}
}
// The pin lifts the pointer until it slips off, and then the pointer swings out
const LIFT=.012,FLICK=.23
export function flick(since,until){
 const swing=FLICK*Math.exp(-since*16)*Math.cos(since*26)
 return swing+(FLICK-swing)*Math.max(0,1-until/LIFT)
}
// A turn over so many wedges, and when each pin on the way passes the pointer
function turn(span,duration,turned){
 const ticks=[]
 for(let j=.5;j<Math.abs(span);j++){
  let a=0,b=1
  for(let k=0;k<19;k++){const m=(a+b)/2;if(turned(m)<j)a=m;else b=m}
  ticks.push(b*duration)
 }
 return {span,ticks,duration,turned}
}
export function motion(from,to,turns=3,duration=3.45){
 const span=travel(from,to,turns)
 return turn(span,duration,u=>span*ease(u))
}
// A shove swings over its goal and back. A long one swings no further than one of three wedges
export function push(from,to,way,duration){
 const far=(way>0?travel(from,to):travel(to,from))||16,swing=Math.min(3,far)
 return turn(way*far,duration,u=>(far-swing)*ease(u)+swing*(1-(1-u)**3*Math.cos(4*u)))
}
