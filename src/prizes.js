import * as T from 'three'
import rig from '../art/rig.json'
import bytes from '../art/relics.bin'
import vertexShader from './relic.vert'
import fragmentShader from './relic.frag'
import charts from './sheets.js'
export function prize(id){
 const i=rig.names.indexOf(id)
 return '<canvas class="art" width="192" height="192" data-model="'+i+'" aria-hidden="true"></canvas>'
}
export function animatePrizes(){
 let live,last=-1,ready=false
 // A single offscreen WebGL context draws all visible icons. Cards retain their real meshes and animation pivots.
 function setup(){
  ready=true
  const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
  renderer.setSize(192,192,false);renderer.setClearColor(0,0)
  const camera=new T.OrthographicCamera(-1.031,1.031,1.031,-1.031,.15,8)
  camera.position.z=3
  const groups=rig.names.map(()=>new T.Scene())
  const material=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,uniforms:{time:{value:0}}})
  const palette=rig.pal.map(h=>h.match(/../g).map(s=>parseInt(s,16)/255))
  let offset=0
  for(const [id,name,n,l,poses] of rig.meshes){
   const data=new Int16Array(bytes.buffer,bytes.byteOffset+offset,n*7)
   let pos=new Float32Array(3*n),nor=new Float32Array(3*n),tint=new Float32Array(3*n)
   for(let j=0;j<n;j++){
    for(let k=0;k<3;k++){
     pos[j*3+k]=data[j*7+k]/14000
     nor[j*3+k]=data[j*7+3+k]/32000
     tint[j*3+k]=palette[data[j*7+6]][k]
    }
   }
   offset+=n*14
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.BufferAttribute(pos,3))
   geom.setAttribute('normal',new T.BufferAttribute(nor,3))
   geom.setAttribute('pigment',new T.BufferAttribute(tint,3))
   geom.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,bytes.byteOffset+offset,l),1));offset+=2*l
   const obj=new T.Mesh(geom,material)
   obj.name=name;obj.userData.poses=poses;obj.matrixAutoUpdate=false;groups[id].add(obj)
  }
  canvas.addEventListener('webglcontextlost',()=>live=null)
  live=(id,f,hover,ctx)=>{
   const scene=groups[id]
   scene.rotation.y=hover?.25*Math.sin(f/48*Math.PI*2):0
   material.uniforms.time.value=f/48*3.695991
   for(const obj of scene.children){obj.matrix.fromArray(obj.userData.poses[f]);obj.matrixWorldNeedsUpdate=true}
   renderer.render(scene,camera)
   ctx.drawImage(canvas,0,0)
  }
 }
 const strips=[]
 // New cards or inventory invalidate the list. Counter text changes do not.
 const roots=['slots','sheet','style','result','lobby'].map(id=>document.getElementById(id))
 let marks
 const changes=new MutationObserver(()=>{marks=null})
 for(const root of roots)changes.observe(root,{childList:true})
 return (t,soft)=>{
  const clock=Math.floor(t*24)
  if(last===clock)return
  last=clock
  marks??=document.querySelectorAll('canvas[data-model]')
  if(!marks.length)return
  if(!ready)setup()
  for(const node of marks){
   if(node.closest('[inert],[hidden]'))continue
   const id=Number(node.dataset.model),ctx=node.getContext('2d')
   const hover=!soft&&!!node.closest('button:hover')
   const f=soft?2:(clock+(id*3)%23)%48
   if(node.lastPaint===f)continue
   ctx.clearRect(0,0,192,192)
   const useMesh=live&&!node.closest('.exhibit')
   function paint(index,frame){
    if(useMesh){live(index,frame,hover,ctx);return true}
    if(!strips[index]){const spr=new Image();spr.src=charts[index];strips[index]=spr}
    const sheet=strips[index],k=frame>>1
    if(!sheet.naturalWidth)return false
    ctx.drawImage(sheet,k%6*160,Math.floor(k/6)*160,160,160,0,0,192,192)
    return true
   }
   if(paint(id,f))node.lastPaint=f
  }
 }
}
