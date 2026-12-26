// What is left of the way, of the first speed and of half the first force, then their slopes
export function shares(u){
 const w=1-u,w2=w*w,w3=w2*w,u2=u*u
 return [
  [w3*(1+3*u+6*u2),w3*u*(1+3*u),w3*u2],
  [-30*u2*w2,w2*(1-3*u)*(1+5*u),u*w2*(2-5*u)],
  [-60*u*w*(1-2*u),-12*u*w*(3-5*u),2*w*(1-8*u+10*u2)]]
}
// The strongest push from rest, in ways per span squared, that never turns back
export const PUSH=20
// Carries what is at a place, with a speed and a force, to rest at its goal
export const curve=(goal,first,span,since,push=false)=>({goal,first:push?[first[0],0,PUSH*(goal-first[0])/span/span]:first,span,since})
export function shown({goal,first:[place,speed,force],span,since},now,s=shares(Math.min(1,Math.max(0,(now-since)/span)))){
 if(now>=since+span)return [goal,0,0]
 if(now<=since)return [place,speed,force]
 const e=place-goal,v=speed*span,h=force*span*span/2,sum=([a,b,c])=>e*a+v*b+h*c
 return [goal+sum(s[0]),sum(s[1])/span,sum(s[2])/span/span]
}
export const follow=(x,goal,rate,time)=>goal+(x-goal)*Math.exp(-rate*time)
