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
export function motion(from,to,turns=3,duration=3.45){
 let span=turns*16+(to-from+16)%16
 let ticks=[]
 for(let j=.5;j<span;j++){
  let a=0,b=1
  for(let k=0;k<19;k++){const m=(a+b)/2;if(ease(m)<j/span)a=m;else b=m}
  ticks.push(b*duration)
 }
 return {span,ticks,duration}
}
