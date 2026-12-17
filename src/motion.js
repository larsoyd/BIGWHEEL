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
