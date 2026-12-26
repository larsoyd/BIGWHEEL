import {harbor} from './harbor.js'
import {isolated} from './visualRandom.js'
import {move} from './flow.js'
import * as T from 'three'
import city from '../art/City.bin'
import palms from '../art/Palms.bin'
import chips from '../art/Tables.bin'
import atlas from '../art/strip.json'
import vertexShader from './coast.vert'
import fragmentShader from './coast.frag'
import night from './night.frag'
// Keep the fully rendered offline plate visible until both GPU passes are ready.
export function waterfront(host){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:false,antialias:false})
 if(!gl)return ()=>{}
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:false})
 const film=new T.WebGLRenderTarget(1,1,{depthBuffer:true})
 const scene=new T.Scene(),final=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,80)
 camera.position.z=30
 const pal=atlas.palette.map(h=>h.match(/../g).map(s=>parseInt(s,16)/255))
 const clock={value:0},travel={value:new T.Vector2()},shift={value:new T.Vector2()}
 for(let j=0;j<3;j++){
  const [name,,,count,len]=atlas.frames[j],bytes=[city,palms,chips][j]
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const pos=new Float32Array(count*3),nor=new Float32Array(count*3),ink=new Float32Array(count*3),dye=new Float32Array(count)
  for(let i=0;i<count;i++){
   dye[i]=data.getUint8(i*10+9)
   for(let k=0;k<3;k++){
    pos[3*i+k]=data.getInt16(i*10+k*2,true)/900
    nor[3*i+k]=data.getInt8(i*10+6+k)/127
    ink[i*3+k]=pal[dye[i]][k]
   }
  }
  const geo=new T.BufferGeometry()
  for(const [attr,buf] of Object.entries({position:pos,normal:nor,ink,dye}))geo.setAttribute(attr,new T.BufferAttribute(buf,buf===dye?1:3))
  const offset=bytes.byteOffset+10*count
  const indices=offset%4?new Uint32Array(bytes.buffer.slice(offset,offset+len*4)):new Uint32Array(bytes.buffer,offset,len)
  geo.setIndex(new T.BufferAttribute(indices,1))
  for(const water of j?[0]:[1,0]){
   const mesh=new T.Mesh(geo,new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{clock,travel,water:{value:water}}}))
   mesh.frustumCulled=false;mesh.name=name;scene.add(mesh)
  }
 }
 const surface=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{city:{value:film.texture},clock,shift},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:night
 }))
 final.add(surface)
 let last=-2,resize=true,dead=false,port,previous=-1
 addEventListener('resize',()=>resize=true)
 canvas.addEventListener('webglcontextlost',()=>{dead=true;canvas.remove()})
 canvas.addEventListener('webglcontextrestored',()=>{dead=false;resize=true;previous=-2;move(canvas,{seen:1},{from:{seen:0},span:.3,delay:.05})})
 renderer.setClearColor(0,0)
 function paint(t,m,soft,index=-1,heat=0,beat=0){
  const changed=index!==previous
  previous=index
  if(dead||(!changed&&!resize&&((soft&&last===0)||(!soft&&t-last<1/30))))return
  if(resize){
   const w=Math.min(2280,Math.round(innerWidth*Math.min(devicePixelRatio,1.6))),h=Math.min(1370,Math.round(innerHeight*Math.min(devicePixelRatio,1.6)))
   renderer.setSize(w,h,false);film.setSize(w,h);resize=false
  }
  last=clock.value=soft?0:t
  if(index>=0){
   port??=isolated(harbor)
   if(!canvas.parentElement)host.appendChild(canvas)
   port(renderer,canvas,clock.value,m,index,soft?0:heat,beat)
   if(changed)canvas.dataset.stage='blacktide'
   return
  }
  if(changed)canvas.dataset.stage='neon'
  travel.value.set(soft?0:m.x*.014,soft?0:m.y*.009)
  shift.value.set(soft?0:m.x*.002,soft?0:m.y*.001)
  renderer.setRenderTarget(film);renderer.render(scene,camera)
  renderer.setRenderTarget(null);renderer.render(final,camera)
  if(!canvas.parentElement)host.appendChild(canvas)
 }
 paint.prepare=function*(){
  yield ()=>{port??=isolated(harbor)}
  yield ()=>dead||port.compile(renderer)
 }
 return paint
}
