import {sectorBatch} from './sectors.js'
import * as T from 'three'
import mesh from '../art/numbers.bin'
import meta from '../art/numbers.json'
import vertexShader from './bonus.vert'
import fragmentShader from './bonus.frag'
import {nums} from './run.js'
import {step} from './motion.js'
const digits=[]
export {digits as glyphs}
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
// A minus is the plus with its upright pushed in until both ends close the bar
const minus=digits.at(-1).clone(),upright=minus.attributes.position
for(let i=0;i<upright.count;i++){
 const y=upright.getY(i)
 if(Math.abs(y)>.3)upright.setY(i,y-Math.sign(y)*.252)
}
digits.push(minus)
function shader(mode){
 return new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{time:{value:0},tint:{value:new T.Vector3()},mode:{value:mode}},side:T.DoubleSide})
}
// Two indexed draws for the whole wheel. Store glyph-space height for the
// ivory shader and the inverse-transpose normals for the nonuniform extrusion.
export function attachNumbers(rotor,values=nums,materials=[]){
 const rows=values.map(value=>Array.from(String(value),Number))
 let vertices=0,count=0
 for(const row of rows)for(const k of row){
  vertices+=digits[k].attributes.position.count
  count+=digits[k].index.count
 }
 const heights=new T.BufferAttribute(new Float32Array(vertices),1)
 const layers=[false,true].map(shade=>{
  const geom=new T.BufferGeometry(),slot=shade?1:0
  if(!materials[slot]){
   materials[slot]=shader(shade?3:2)
   materials[slot].defines={WHEEL_DIGITS:1}
  }
  const material=materials[slot]
  const positions=new Float32Array(vertices*3),normals=new Float32Array(vertices*3)
  geom.setAttribute('position',new T.BufferAttribute(positions,3))
  geom.setAttribute('normal',new T.BufferAttribute(normals,3))
  geom.setAttribute('glyphY',heights)
  rotor.add(new T.Mesh(geom,material))
  return {geom,shade,positions,normals}
 })
 const batch=sectorBatch(layers.map(layer=>layer.geom),vertices,count)
 const vertex=new T.Vector3(),normal=new T.Vector3()
 const matrix=new T.Matrix4(),rotation=new T.Matrix4(),lighting=new T.Matrix3()
 let base=0
 for(const [i,symbols] of rows.entries()){
  const span=symbols.reduce((x,k)=>x+meta[k][1]+.051,0)-.051,f=Math.min(.536,.715/span)
  rotation.makeRotationZ(-i*step)
  let x=-span*.5
  for(const k of symbols){
   const w=meta[k][1],cx=f*(x+w*.5),g=digits[k]
   const {position,normal:direction}=g.attributes
   for(const {shade,positions,normals} of layers){
    matrix.makeScale(f*(shade?1.105:1),.489*(shade?1.1:1),shade?.29:.383)
    matrix.setPosition(cx,shade?2.215:2.245,shade?.068:.125).premultiply(rotation)
    lighting.getNormalMatrix(matrix)
    for(let j=0;j<position.count;j++){
     vertex.fromBufferAttribute(position,j)
     if(!shade)heights.array[base+j]=vertex.y
     vertex.applyMatrix4(matrix).toArray(positions,3*(base+j))
     normal.fromBufferAttribute(direction,j).applyMatrix3(lighting).toArray(normals,3*(base+j))
    }
   }
   batch.append(g.index.array,base)
   base+=position.count
   x+=w+.051
  }
  batch.close(i)
 }
 return batch.finish()
}
// The four suits and, for a loss, a ball that has gone out
const colors=[[1,.004,.191],[0,.55,1],[.48,.04,1],[1,.505,.005],[.27,.012,.02]]
export function globePass(){
 const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
 if(!gl)return null
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setSize(672,672,false);renderer.setClearColor(0,0)
 const camera=new T.OrthographicCamera(-1.29,1.29,1.29,-1.29,.1,10);camera.position.z=4
 const face=new T.Scene(),group=new T.Scene(),sphereMat=shader(0),digitMat=shader(1),shadow=shader(3)
 const sphere=new T.Mesh(new T.SphereGeometry(1,96,64),sphereMat)
 face.add(sphere)
 const rows=Array.from({length:16},()=>[digitMat,shadow].map(material=>{let m=new T.Mesh(digits[0],material);group.add(m);return m}))
 const paint=(c,sequence,t,i,type=false)=>{
  if(type){
   digitMat.uniforms.time.value=t;digitMat.uniforms.tint.value.setScalar(i)
   rows.forEach(([obj,dim],j)=>{
    let v=sequence[j]
    obj.visible=dim.visible=!!(v&&v.size>.001)
    if(!obj.visible)return
    for(let k=0;k<2;k++){
     const o=k?dim:obj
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
 paint.lost=()=>gl.isContextLost()
 return paint
}
