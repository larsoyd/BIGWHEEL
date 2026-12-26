import corsair from '../art/corsair.bin'
import pirateVert from './corsair.vert'
import pirateFrag from './corsair.frag'
import relief from '../art/corsair.webp'
import {isolated} from './visualRandom.js'
import {isMoving,move} from './flow.js'
import * as T from 'three'
import mesh from '../art/logo.bin'
import vertexShader from './logo.vert'
import fragmentShader from './logo.frag'
import plate from '../art/marque.webp'
export function logo(){
 const canvas=document.getElementById('marque'),c=canvas.getContext('2d')
 const face=document.createElement('div')
 // Apply the original shadows and transform to the composited pair. The
 // transparent glints stay on the original 736 x 464 surface, pixel for pixel.
 face.className='logoFace'
 canvas.replaceWith(face);face.appendChild(canvas)
 // The title is the same asset, shader, camera and aspect in both stages.
 // The expansion badge has its own viewport below the protected artwork.
 const w=920,h=580,offset=176
 const sheet=new Image();sheet.src=plate
 const target=document.createElement('canvas'),gl=target.getContext('webgl2',{alpha:true,antialias:true})
 const seaFace=new Image();seaFace.src=relief
 let live,clock=0,stamp=-1,wasSea=false
 if(gl){
  const renderer=new T.WebGLRenderer({canvas:target,context:gl,alpha:true,antialias:true})
  renderer.setSize(736,464,false);renderer.setClearColor(0,0)
  function build(mesh,vertexShader,fragmentShader){
  const [n,l]=new Uint32Array(mesh.buffer,mesh.byteOffset,2)
  const all=new Int16Array(mesh.buffer,mesh.byteOffset+8,n*7)
  const g=new T.BufferGeometry(),scene=new T.Scene(),camera=new T.Camera()
  for(const [key,start,w,factor] of [['position',0,3,6000],['normal',3,3,32000],['finish',6,1,1]]){
   const f=new Float32Array(w*n)
   for(let j=0;j<n;j++)for(let k=0;k<w;k++)f[j*w+k]=all[j*7+start+k]/factor
   g.setAttribute(key,new T.BufferAttribute(f,w))
  }
  g.setIndex(new T.BufferAttribute(new Uint16Array(mesh.buffer,mesh.byteOffset+8+n*14,l),1))
  const uniforms={angle:{value:0}},obj=new T.Mesh(g,new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide}))
  obj.frustumCulled=false;scene.add(obj)
  const paint=a=>{uniforms.angle.value=a;renderer.render(scene,camera)}
  paint.compile=()=>renderer.compileAsync(scene,camera)
  return paint
  }
  const neon=build(mesh,vertexShader,fragmentShader)
  renderer.autoClear=false
  let sea
  const pirates=()=>sea??=isolated(()=>build(corsair,pirateVert,pirateFrag))
  target.setAttribute('aria-hidden','true')
  target.className='logoMetal'
  face.prepend(target)
  target.addEventListener('webglcontextlost',()=>{live=null;stamp=-1;target.remove()})
  live=(a,pirate)=>{
   renderer.clear()
   if(pirate){
    pirates()
    renderer.setViewport(40,offset,w,h)
   }else renderer.setViewport(0,0,736,464)
   neon(a)
   if(pirate){
    renderer.setViewport(0,0,1000,200)
    sea(a)
   }
  }
  live.size=pirate=>renderer.setSize(pirate?1000:736,pirate?756:464,false)
  live.prepare=()=>pirates().compile()
  const own=live
  target.addEventListener('webglcontextrestored',()=>{live=own;live.size(wasSea);stamp=-1;face.prepend(target);move(target,{seen:1},{from:{seen:0},span:.15,delay:.05})})
 }
 function paint(t,dt,heat,win,soft,pirate=false,hero=null,hidden=false){
  const host=hero??document.getElementById('brand')
  if(face.parentElement!==host)host.prepend(face)
  if(pirate!==wasSea){
   wasSea=pirate;stamp=-1
   canvas.setAttribute('aria-label',pirate?'Big Wheel · Blacktide':'Big Wheel')
   canvas.width=pirate?1000:736;canvas.height=pirate?756:464
   live?.size(pirate)
  }
  if(!soft)clock+=dt*(1.75+heat*2.39+win*5.7)
  if(hidden){stamp=-1;return}
  const a=soft?.16:clock
  const mark=live?Math.floor(a*17):Math.floor(a*32/(2*Math.PI))
  if(mark===stamp||(!live&&(!sheet.naturalWidth||pirate&&!seaFace.naturalWidth)))return
  stamp=mark
  c.resetTransform()
  c.clearRect(0,0,canvas.width,canvas.height)
  // the picture stays until the live one has come up behind it
  const pictured=!live||isMoving(target)
  if(live)live(a,pirate)
  if(pictured&&pirate)c.drawImage(seaFace,0,556,1000,200)
  if(pirate){c.translate(40,0);c.scale(w/736,h/464)}
  if(pictured)c.drawImage(sheet,mark%8*448,Math.floor(mark%32/8)*282,448,282,0,0,736,464)
  const amp=soft?0:win*.115+.04*heat
  face.style.transform='scale('+(1+amp)+')'
  if(soft)return
  for(let [x,y,d] of [[.285,.2,0],[.79,.215,2],[.106,.71,4],[.88,.8,6]]){
   const f=38*Math.max(0,Math.sin(a*1.7+d))**6
   if(f<1)continue
   c.save();c.translate(x*736,y*464);c.rotate(.3*a);c.fillStyle='#fffee6';c.shadowColor='#fff';c.shadowBlur=15
   c.beginPath()
   for(let n=0;n<8;n++){let r=n%2?.13*f:f;c.lineTo(r*Math.sin(n*.7854),r*Math.cos(n*.7854))}
   c.fill();c.restore()
  }
 }
 paint.prepare=()=>live?.prepare()
 return paint
}
