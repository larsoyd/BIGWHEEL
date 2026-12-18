import * as T from 'three'
import {BatchedRenderer,ParticleSystem,ConstantValue,RenderMode} from 'three.quarks'
const TAU=2*Math.PI,limit=192
const gold=[1,.73,.15],cream=[1,.98,.68],blue=[.15,.9,1],pink=[1,.13,.52]
const rays=Array.from({length:68},(_,i)=>({
 x:Math.sin(i*2.39996),y:Math.cos(i*2.39996),color:[cream,gold,blue,pink][i%4]
}))
const colours=[[[1,.29,.025],gold],[blue,pink,cream],[pink,[1,.23,.09]],[[.72,.32,1],blue]]
// Soft diamond with a hot core and four narrow rays. The alpha is
// premultiplied by the additive blend, not baked into the RGB.
function atlas(){
 const size=48,pixels=new Uint8Array(size*size*4)
 for(let i=0;i<size*size;i++){
  const x=Math.abs((i%size+.5)/24-1),y=Math.abs(((i/size|0)+.5)/24-1)
  const glow=Math.exp(-6*(x*x+y*y))*.58+Math.max(0,1-x-y)**2.4
  const rays=Math.max(0,1-Math.min(x,y)*15)*(1-Math.max(x,y))
  pixels.fill(255,4*i,4*i+3);pixels[4*i+3]=255*Math.min(1,glow+rays)
 }
 const map=new T.DataTexture(pixels,size,size)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export function sparks(scene,root){
 const batch=new BatchedRenderer(),map=atlas()
 const common={transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}
 const sprite=new T.MeshBasicMaterial({...common,map}),line=new T.MeshBasicMaterial({...common,blending:T.NormalBlending})
 scene.add(batch)
 let seed=7889,prev=-1,drip=0
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Quarks' standard shape and emissionBursts sample Math.random even
 // at probability 1. This emitter takes exact counts and explicit velocities.
 const shape={initialize(p){p.velocity.set(0,0,0);p.position.set(0,0,0)},update(){}}
 function system(trail){
  const ps=new ParticleSystem({duration:60,looping:true,worldSpace:false,shape,
   material:trail?line:sprite,renderMode:trail?RenderMode.Trail:RenderMode.BillBoard,
   rendererEmitterSettings:trail?{startLength:new ConstantValue(15),followLocalOrigin:false}:{},
   startLife:new ConstantValue(10),renderOrder:trail?8:12,emissionOverTime:new ConstantValue(0)})
  root.add(ps.emitter);batch.addSystem(ps)
  // Already registered with the final material. Avoid re-insertion into
  // the batch map on the first simulation tick.
  ps.neededToUpdateRender=false
  return ps
 }
 const dots=system(false),ribbons=system(true)
 const emit=(ps,count)=>{
  ps.emissionState.waitEmiting=count
  ps.emit(0,ps.emissionState,ps.emitter.matrixWorld)
 }
 function reset(){
  dots.restart();ribbons.restart();prev=-1;drip=0;batch.visible=false
 }
 // Quarks decomposes the emitter matrix once per emit. Reserve the
 // whole burst at once. Still consume the same random values at capacity.
 function reserve(count){
  const start=dots.particleNum,n=Math.min(count,limit-start)
  if(n>0)emit(dots,n)
  return start
 }
 function point(index,x,y,vx,vy,life,size,colour,stretch=1){
  if(index>=dots.particleNum)return
  const p=dots.particles[index]
  p.position.set(x,y,.56);p.velocity.set(vx,vy,0)
  p.life=life;p.startSize.set(size*stretch,size,size);p.size.copy(p.startSize)
  p.rotation=Math.atan2(vy,vx)
  p.color.set(...colour,1)
 }
 function burst(x,y,n,speed,size){
  const first=reserve(n)
  for(let i=0;i<n;i++){
   const a=(i+rand())*TAU/n,v=(.35+rand())*speed
   point(first+i,x,y,Math.cos(a)*v,Math.sin(a)*v,.14+rand()*.21,size*(.75+rand()),i%2?cream:gold,1.7)
  }
 }
 function cue(id,index=0){
  if(id==='stop'){burst(0,2.86,10,1.84,.14);return}
  if(id==='step'){
   const a=(index%2?-1:1)*(.57+.18*(index%3))
   burst(2.86*Math.sin(a),2.86*Math.cos(a),12,2,.2);return
  }
  if(id==='gather'||id==='nova'){
   const inward=id==='gather',n=inward?46:68,first=reserve(n)
   for(let i=0;i<n;i++){
    const {x,y,color}=rays[i],r=inward?3.1+rand()*.18:1.1+rand()*.55
    const v=inward?-9-rand():3.4+rand()*2.3
    point(first+i,x*r,y*r,x*v,y*v,
      inward?.26:.31+rand()*.22,.14+rand()*.12,color,2.21)
   }
  }else{
   const big=id==='gold'||id==='final'
   burst(0,2.56,big?28:7,big?2.55:1.1,big?.23:.14)
  }
 }
 function spin(a,s,style,heat,dt){
  const colors=colours[style],n=style===1?3:2
  if(prev!==style){
   ribbons.restart();emit(ribbons,n);prev=style;drip=1
  }
  const build=style===0?Math.min(3,heat)/3:0
  drip+=dt*((style===2?87:44)+build*34)
  const scatter=Math.min(5,Math.floor(drip));drip-=Math.floor(drip)
  let next=reserve(n*scatter)
  for(let i=0;i<n;i++){
   const p=ribbons.particles[i],r=3.108+i*(style===1?.068:.112)
   const angle=style===3?(i?-1:1)*a+Math.PI*i:a+(style===1?.043*i:i*Math.PI)
   const x=-Math.sin(angle)*r,y=Math.cos(angle)*r
   p.position.set(x,y,.41)
   p.color.set(...colors[i],.54+s*.37)
   p.size.x=.034+.021*s+build*.018
   p.length=Math.max(3,Math.min(22,Math.round((style===2?.052:.136)/Math.max(.005,dt))))
   for(let j=0;j<scatter;j++){
    const sign=style===3&&i?-1:1,k=rand()*.76
    point(next++,x,y,sign*y*k+x*.12,sign*-x*k+y*.12,.09+rand()*.16,
     .12+rand()*.07+build*.055,colors[i],style===2?2.7:style===1?1:1.48)
   }
  }
 }
 function tick(dt,a,s,style,heat){
  if(style>=0)spin(a,s,style,heat,dt)
  else if(prev!==-1){ribbons.restart();prev=-1}
  if(!dots.particleNum&&!ribbons.particleNum){batch.visible=false;return}
  for(let i=0;i<dots.particleNum;i++){
   const p=dots.particles[i],k=Math.max(0,1-p.age/p.life)
   p.size.copy(p.startSize).multiplyScalar(.46+.54*k);p.color.w=Math.min(1,k*1.9)
  }
  // Emitters are children of the non-rotating cabinet. Quarks writes
  // world-space vertices to the shared batch directly under the scene.
  root.updateWorldMatrix(true,false)
  dots.emitter.updateWorldMatrix(false,false);ribbons.emitter.updateWorldMatrix(false,false)
  batch.visible=true;batch.update(dt)
  batch.visible=dots.particleNum+ribbons.particleNum>0
 }
 function dispose(){
  dots.dispose();ribbons.dispose();batch.removeFromParent()
  for(const b of batch.batches){b.dispose();b.material.dispose();b.settings.material.dispose()}
  sprite.dispose();line.dispose();map.dispose()
 }
 // Reserve particle objects once, including peak contact overlap.
 emit(dots,limit);emit(ribbons,3);reset()
 return {batch,reset,dispose,cue,tick,contact:(x,y)=>burst(x,y,5,1.48,.145),
  get count(){return dots.particleNum+ribbons.particleNum}}
}
