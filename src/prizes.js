import captain from '../art/captain.json'
import bones from '../art/captain.bin'
import ivory from './ivory.frag'
import * as T from 'three'
import {isolated} from './visualRandom.js'
import {follow} from './curve.js'
import artifacts from '../art/artifacts.json'
import models from '../art/artifacts.bin'
import loot from '../art/treasures.json'
import lootBytes from '../art/treasures.bin'
import rig from '../art/rig.json'
import bytes from '../art/relics.bin'
import vertexShader from './relic.vert'
import fragmentShader from './relic.frag'
import crowd from '../art/newcomers.json'
import crowdBytes from '../art/newcomers.bin'
import {poses} from './poses.js'
import {develop,drawWith,hold,onShelf} from './sheets.js'
import {room,shader} from './shaded.js'
import {FIRST,made} from './foundry.js'
import {held,stance,swing} from './rig.js'
import {picture,words as build} from './modeler.js'
const packs=[[rig,bytes],[artifacts,models],[loot,lootBytes],[crowd,crowdBytes]]
export const names=packs.flatMap(([pack])=>pack.names)
export const newest=names.length-crowd.names.length
export function prize(id){
 const i=id>=FIRST?id:names.indexOf(id)
 return '<canvas class="art" width="192" height="192" data-model="'+i+'" aria-hidden="true"></canvas>'
}
const palette=rig.pal.map(h=>h.match(/../g).map(s=>parseInt(s,16)/255))
function decode(geom,buffer,start,n,l){
 const data=new Int16Array(buffer.buffer,start,n*7)
 const pos=new Float32Array(3*n),nor=new Float32Array(3*n),tint=new Float32Array(3*n)
 for(let j=0;j<n;j++){
  const color=palette[data[j*7+6]]
  for(let k=0;k<3;k++){
   pos[j*3+k]=data[j*7+k]/14000
   nor[j*3+k]=data[j*7+3+k]/32000
   tint[j*3+k]=color[k]
  }
 }
 geom.setAttribute('position',new T.BufferAttribute(pos,3))
 geom.setAttribute('normal',new T.BufferAttribute(nor,3))
 geom.setAttribute('pigment',new T.BufferAttribute(tint,3))
 geom.setIndex(new T.BufferAttribute(new Uint16Array(buffer.buffer,start+n*14,l),1))
}
function loadMeshes(source,buffer,groups,base,material,only=-1,lazy=false){
 let offset=buffer.byteOffset
 for(const [id,name,n,l,motion] of source.meshes){
  const start=offset
  offset+=n*14+2*l
  if(only>=0&&id!==only)continue
  const geom=new T.BufferGeometry(),scene=groups[base+id]
  // Preserve Three's object/UUID creation order, but expand packed vertices
  // only when this relic actually appears in the 3D viewer.
  if(lazy)(scene.userData.pending??=[]).push(()=>decode(geom,buffer,start,n,l))
  else decode(geom,buffer,start,n,l)
  const obj=new T.Mesh(geom,material)
  obj.name=name;obj.userData.poses=source.looks?poses(source.looks[id],motion):motion
  obj.matrixAutoUpdate=false;scene.add(obj)
 }
}

// A model that was made for a card, hung on its joints for each of the 48 poses
function assemble(id,material){
 const {words,model}=made(id),scene=new T.Scene(),{packed}=model
 const looks=held(words).map((view,f)=>stance(model,model.rig.map(joint=>swing(joint,f/48)),view).map(m=>m.toArray()))
 for(const [i,mesh] of model.meshes.entries()){
  const geom=new T.BufferGeometry(),obj=new T.Mesh(geom,material)
  decode(geom,packed,packed.byteOffset+mesh.from,mesh.vertices,mesh.indices)
  obj.userData.poses=looks.map(look=>look[i]);obj.matrixAutoUpdate=false;scene.add(obj)
 }
 return scene
}

// The same model without a graphics card, painted by the modeler itself
function sketch(c,id,f,x,y,size){
 const {words,model}=made(id)
 build(words)
 const dots=picture(stance(model,model.rig.map(joint=>swing(joint,f/48)),held(words)[f]),palette.flat(),size,f/48*3.695991)
 c.putImageData(new ImageData(dots,size),x,y)
 return true
}

// Cache the base geometries. Each instance gets its own transform, never
// its own texture or draw surface. The original animation data stays intact.
const cast=new Map()
const clock={value:0}
export function ornament(id){
 if(!cast.has(id))isolated(()=>{
  const lootId={cache:1,cannon:2,saber:6}[id]
  const isLoot=lootId!==undefined
  const i=isLoot?lootId:id
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader:isLoot?fragmentShader:ivory,side:T.DoubleSide,uniforms:{time:clock}})
  const group=new T.Group()
  loadMeshes(isLoot?loot:captain,isLoot?lootBytes:bones,[group],-i,mat,i)
  for(const mesh of group.children){
   if(isLoot)mesh.matrix.fromArray(mesh.userData.poses[1])
   else mesh.matrix.identity()
   mesh.matrixWorldNeedsUpdate=true
  }
  cast.set(id,group)
 })
 const out=new T.Group()
 // Leave the 48 animation matrices on the rig. Dial pieces only need one pose.
 for(const src of cast.get(id).children){
  const part=new T.Mesh(src.geometry,src.material)
  part.matrixAutoUpdate=false;part.matrix.copy(src.matrix)
  out.add(part)
 }
 return out
}
export function ornamentTime(t){clock.value=t}
// A fixed, embossed coin in front of the turning eight-spoke wheel.
export function helm(){
 const hub=new T.Group(),parts=Array.from({length:5},()=>new T.Group())
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{time:{value:0}}})
 for(const id of [0,4])loadMeshes(loot,lootBytes,parts,0,material,id)
 for(const id of [0,4]){
  for(const mesh of parts[id].children)mesh.matrix.identity()
  hub.add(parts[id])
 }
 parts[0].scale.setScalar(.55);parts[0].position.z=.19
 hub.position.z=.21
 hub.userData.tick=(t,s)=>{parts[4].rotation.z=.24*Math.sin(t*.92)-s*.94;material.uniforms.time.value=t}
 return hub
}
// The finale uses the actual articulated arms and pearl from the loot rig.
export function kraken(){
 const ring=new T.Group()
 const material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{time:{value:0}}})
 loadMeshes(loot,lootBytes,[ring],-5,material,5)
 ring.position.z=.36
 ring.scale.setScalar(1.08)
 let previous=-1
 ring.userData.tick=(t,s)=>{
  const frame=Math.floor(t*24)%48
  if(frame!==previous){
   previous=frame
   for(const mesh of ring.children){
    mesh.matrix.fromArray(mesh.userData.poses[frame])
    mesh.matrixWorldNeedsUpdate=true
   }
  }
  ring.rotation.z=.15*Math.sin(t*1.7)-s*.83
  material.uniforms.time.value=t
 }
 return ring
}
export function animatePrizes(){
 let live,compile,draw,shaded,canvas,last=-1,ready=false,transfer=false,fallback
 // One offscreen WebGL context draws all visible icons from their real meshes
 function setup(){
  ready=true
  // Move the resolved MSAA buffer to the icon instead of asking the
  // renderer to read pixels back into a second drawing context per mesh.
  const attrs={alpha:true,antialias:true}
  let gl
  if(typeof OffscreenCanvas!=='undefined'&&typeof ImageBitmapRenderingContext!=='undefined'){
   canvas=new OffscreenCanvas(192,192)
   gl=canvas.getContext('webgl2',attrs)
   transfer=!!gl
  }
  if(!gl){
   canvas=document.createElement('canvas')
   gl=canvas.getContext('webgl2',attrs)
  }
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setSize(192,192,false);renderer.setClearColor(0,0)
  // The shaders write finished colours, so a picture in between needs no program of its own
  renderer.outputColorSpace=T.LinearSRGBColorSpace
  const camera=new T.OrthographicCamera(-1.031,1.031,1.031,-1.031,.15,8)
  camera.position.z=3
  const groups=rig.names.map(()=>new T.Scene())
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{time:{value:0}}})
  loadMeshes(rig,bytes,groups,0,material,-1,true)
  // Keep the original 36 entries stable. Only materialize artifact meshes
  // when one is requested, using the original icon renderer and shader.
  let relief
  function loadArtifact(id){
   if(id>=FIRST){groups[id]=assemble(id,material);return}
   groups[id]=new T.Scene()
   let start=0,k=0
   while(id>=start+packs[k][0].names.length)start+=packs[k++][0].names.length
   loadMeshes(...packs[k],groups,start,material,id-start)
   const captain=groups[id].getObjectByName('Captain relief')
   if(captain)captain.material=relief??=new T.ShaderMaterial({vertexShader,fragmentShader:ivory,side:T.DoubleSide,uniforms:material.uniforms})
  }
  shaded=shader(renderer,camera,192)
  function model(id){
   if(!groups[id])isolated(()=>loadArtifact(id))
   const scene=groups[id]
   if(scene.userData.pending){
    for(const expand of scene.userData.pending)expand()
    scene.userData.pending=null
   }
   return scene
  }
  compile=id=>renderer.compileAsync(model(id),camera)
  draw=(id,f,lean=0,slot)=>{
   const scene=model(id)
   scene.rotation.y=lean*Math.sin(f/48*Math.PI*2)
   material.uniforms.time.value=f/48*3.695991
   for(const obj of scene.children){obj.matrix.fromArray(obj.userData.poses[f]);obj.matrixWorldNeedsUpdate=true}
   if(slot)shaded.paint(scene)
   else renderer.render(scene,camera)
  }
  live=(id,f,lean,ctx,slot)=>{
   draw(id,f,lean,slot)
   if(transfer&&ctx.transferFromImageBitmap)ctx.transferFromImageBitmap(canvas.transferToImageBitmap())
   else ctx.drawImage(canvas,0,0)
  }
  const own=[live,draw,compile,shaded]
  canvas.addEventListener('webglcontextlost',()=>live=draw=compile=shaded=null)
  canvas.addEventListener('webglcontextrestored',()=>[live,draw,compile,shaded]=own)
 }

 // New cards or inventory invalidate the list. Counter text changes do not.
 const roots=['seaKey','slots','sheet','style','result','lobby','secret','carry'].map(id=>document.getElementById(id))
 let marks
 let shownAs
 // What enters the page after the pictures were painted still gets its own before it is shown
 const changes=new MutationObserver(()=>{marks=null;if(shownAs)frame(...shownAs)})
 for(const root of roots)changes.observe(root,{childList:true,subtree:true})
 function frame(t,soft){
  shownAs=[t,soft]
  develop(.7)
  const clock=Math.floor(t*24)
  if(changes.takeRecords().length)marks=null
  if(last===clock&&marks)return
  last=clock
  marks??=document.querySelectorAll('canvas[data-model]')
  if(!marks.length)return
  if(!ready)setup()
  const shelf=[]
  for(const node of marks){
   // one that is covered holds still, but never stays empty
   if(node.closest('[hidden]')||node.lastPaint!==undefined&&node.closest('[inert]'))continue
   const id=Number(node.dataset.model),calm=!!node.closest('.strip'),useMesh=live&&!calm&&!node.closest('.tiles,.artcase')
   if(!useMesh&&!calm)shelf.push(id)
   const {sheet,front}=useMesh?{}:onShelf(id,calm)
   if(sheet&&!useMesh)node.firstPose??=clock
   const f=soft||front||calm?2:!useMesh?(2+Math.max(0,clock-node.firstPose-(id*3)%23))%48:node.closest('#secret')?(clock-(node.firstPose??=clock))%48:(clock+(node.phase??(id*3)%23))%48
   // The sprite sheet holds 24 distinct poses for 48 animation ticks.
   const pose=useMesh?f:48+(f>>1)
   if(node.lastPaint===pose)continue
   node.lean=follow(node.lean??0,!soft&&node.closest('button:hover')?.25:0,9,Math.min(1,t-(node.seenAt??t)));node.seenAt=t
   let ctx=node.paintContext
   if(!ctx){
    if(transfer&&useMesh)ctx=node.getContext('bitmaprenderer')
    ctx??=node.getContext('2d')
    node.paintContext=ctx;node.inSlot=!!node.closest('.slot')
   }
   if(ctx.clearRect)ctx.clearRect(0,0,192,192)
   function paint(index,frame){
    if(useMesh){live(index,frame,node.lean,ctx,node.inSlot);return true}
    const k=front?0:frame>>1,edge=node.inSlot?96-96/room:0
    if(!(front??sheet).width)return false
    // A context loss can occur after an icon acquired a bitmaprenderer.
    const dest=ctx.transferFromImageBitmap?(fallback??=new OffscreenCanvas(192,192).getContext('2d')):ctx
    dest.drawImage(front??sheet,k%6*160,Math.floor(k/6)*160,160,160,edge,edge,192-2*edge,192-2*edge)
    if(dest!==ctx)ctx.transferFromImageBitmap(dest.canvas.transferToImageBitmap())
    return true
   }
   if(paint(id,f))node.lastPaint=pose
  }
  hold('shelf',shelf)
 }
 // A picture that leaves its page goes on from the pose that it shows
 frame.lift=node=>{const shown=node.lastPaint??2;node.phase=(((shown<48?shown:2*(shown-48))-last)%48+48)%48}
 frame.pose=(c,id,f,x,y,size)=>{
  if(!ready)setup()
  if(!draw)return id>=FIRST&&sketch(c,id,f,x,y,size)
  draw(id,f)
  c.clearRect(x,y,size,size)
  c.drawImage(canvas,0,0,192,192,x,y,size,size)
  return true
 }
 drawWith(frame.pose)
 // shaders link in the background, then each model is drawn once so its mesh is already uploaded
 frame.prepare=function*(soon){
  yield ()=>{if(!ready)setup()}
  for(const name of [rig.names[0],'Skeleton Crew'])yield ()=>compile?.(names.indexOf(name))
  yield ()=>shaded?.compile()
  yield ()=>draw?.(0,2,0,true)
  for(const id of new Set([...soon,...names.keys()]))yield ()=>draw?.(id,2)
 }
 return frame
}
