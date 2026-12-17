import {sparks} from './sparks.js'
import {cascade} from './cascade.js'
import {chipView} from './chipView.js'
import {impact} from './impact.js'

export function celebration(scene,root,camera,renderer,host){
 let particles,sim,view,pass
 let last=null,age=1,span=.44,strength=0,dirty=false,warm=0
 function dispose(){
  particles?.dispose();sim?.dispose();view?.dispose();pass?.dispose()
  particles=sim=view=pass=null
 }
 function noPost(e){
  pass?.dispose();pass=null
  host.dataset.enhancement='partial: '+e.message
 }
 try{
  particles=sparks(scene,root)
  view=chipView(root)
  sim=cascade(particles.contact)
  host.dataset.enhancement='ready'
  try{pass=impact(renderer,root,camera)}catch(e){noPost(e)}
 }catch(e){dispose();throw e}
 function resize(n){
  try{pass?.resize(n)}catch(e){noPost(e)}
 }
 function reset(){
  dirty=dirty||live()
  particles.reset();sim.clear();view.draw(sim);last=null;age=1
 }
 function cue(id,index,amount){
  particles.cue(id,index)
  const large=id==='nova'||id==='gold'
  if(large)sim.launch(id==='nova'?18:14,amount*17+index)
  if(large||id==='final'){
   age=0;strength=id==='nova'?1.16:large?.94:.68;span=id==='nova'?.53:large?.43:.29
  }
 }
 function live(){return !!(sim.count||particles.count||(pass&&age<span))}
 function needsDraw(){return dirty||live()}
 function tick(t,a,s,style,heat){
  const dt=last===null?0:Math.min(.083,Math.max(0,t-last))
  last=t;dirty=false
  if(style<0&&!live())return
  if(sim.count){sim.tick(dt);view.draw(sim)}
  if(style>=0||particles.count)particles.tick(dt,a,s,style,heat)
  if(age<span)age+=dt
  if(!live())dirty=true
 }
 // Compile the two batch variants and the single chip draw once. They
 // remain hidden in the actual scene until a cue is received.
 function after(){
  if(warm===0){
   warm++
   const items=[particles.batch,view.mesh]
   for(const object of items){
    const visible=object.visible
    object.visible=true
    try{renderer.compile(object,camera,scene)}finally{object.visible=visible}
   }
  }else if(pass&&warm===1){
   warm++
   try{pass.apply(0,0,true)}catch(e){noPost(e)}
  }
  if(pass&&age<span){
   const u=age/span
   try{pass.apply(u,strength*(1-u*u))}catch(e){noPost(e)}
  }
 }
 return {cue,tick,reset,resize,after,dispose,needsDraw}
}
