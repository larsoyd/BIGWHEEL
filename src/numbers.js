import * as T from 'three'
import mesh from '../art/numbers.bin'
import meta from '../art/numbers.json'
import vertexShader from './bonus.vert'
import fragmentShader from './bonus.frag'
import {nums} from './run.js'
import {step} from './motion.js'
const digits=[]
let offset=0
for(const [char,w,n,l] of meta){
 const a=new Int16Array(mesh.buffer,mesh.byteOffset+offset,n*6)
 offset+=12*n
 const pos=new Float32Array(3*n),nor=new Float32Array(3*n)
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  pos[3*i+j]=a[6*i+j]/14000
  nor[3*i+j]=a[6*i+j+3]/31500
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(nor,3))
 g.setIndex(new T.BufferAttribute(new Uint16Array(mesh.buffer,mesh.byteOffset+offset,l),1));offset+=2*l
 digits.push(g)
}
function shader(mode){
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{time:{value:0},tint:{value:new T.Vector3()},mode:{value:mode}},side:T.DoubleSide})
}
export function attachNumbers(rotor){
 const groups=[],ivory=shader(2),burgundy=shader(3)
 for(let i=0;i<16;i++){
  const symbols=Array.from(String(nums[i]),Number)
  const span=symbols.reduce((x,k)=>x+meta[k][1]+.051,0)-.051,f=Math.min(.536,.715/span)
  const group=new T.Group();rotor.add(group);groups.push(group);group.rotation.z=-i*step
  let x=-span*.5
  for(const k of symbols){
   const w=meta[k][1],cx=f*(x+w*.5)
   for(let shade of [false,true]){
    const o=new T.Mesh(digits[k],shade?burgundy:ivory)
    o.position.set(cx,shade?2.215:2.245,shade?.068:.125)
    o.scale.set(f*(shade?1.105:1),.489*(shade?1.1:1),shade?.29:.383)
    group.add(o)
   }
   x+=w+.051
  }
 }
 return groups
}
const colors=[[1,.004,.191],[0,.55,1],[.48,.04,1],[1,.505,.005]]
export function globePass(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)return null
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setSize(672,672,false);renderer.setClearColor(0,0)
 const camera=new T.OrthographicCamera(-1.29,1.29,1.29,-1.29,.1,10);camera.position.z=4
 const face=new T.Scene(),group=new T.Scene(),sphereMat=shader(0),digitMat=shader(1),shadow=shader(3)
 const sphere=new T.Mesh(new T.SphereGeometry(1,96,64),sphereMat)
 face.add(sphere)
 const rows=Array.from({length:10},()=>[digitMat,shadow].map(material=>{let m=new T.Mesh(digits[0],material);group.add(m);return m}))
 return (c,sequence,t,i,type=false)=>{
  if(type){
   digitMat.uniforms.time.value=t
   rows.forEach(([obj,dim],j)=>{
    let v=sequence[j]
    obj.visible=dim.visible=!!(v&&v.size>.001)
    if(!obj.visible)return
    for(const o of [obj,dim]){
     const back=o===dim
     o.geometry=digits[v.id];o.rotation.y=v.angle
     o.position.set(v.x,v.y-(back?.037:0),v.z-(back?.051:0))
     o.scale.setScalar(v.size*(back?1.067:1))
    }
   })
   renderer.render(group,camera)
  }else{
   sphereMat.uniforms.time.value=t
   sphereMat.uniforms.tint.value.fromArray(colors[i]);sphere.rotation.y=-3.3*Math.max(0,1-t/.5)**3
   renderer.render(face,camera)
  }
  c.drawImage(canvas,-1.29,-1.29,2.58,2.58)
 }
}
