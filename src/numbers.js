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
// Two indexed draws for the whole wheel. Store glyph-space height for the
// ivory shader and the inverse-transpose normals for the nonuniform extrusion.
function batch(rotor,shade,values){
 const positions=[],normals=[],heights=[],indices=[],ranges=[]
 const vertex=new T.Vector3(),normal=new T.Vector3()
 const matrix=new T.Matrix4(),rotation=new T.Matrix4(),lighting=new T.Matrix3()
 for(let i=0;i<values.length;i++){
  const start=indices.length
  const symbols=Array.from(String(values[i]),Number)
  const span=symbols.reduce((x,k)=>x+meta[k][1]+.051,0)-.051,f=Math.min(.536,.715/span)
  rotation.makeRotationZ(-i*step)
  let x=-span*.5
  for(const k of symbols){
   const w=meta[k][1],cx=f*(x+w*.5),g=digits[k],base=heights.length
   matrix.makeScale(f*(shade?1.105:1),.489*(shade?1.1:1),shade?.29:.383)
   matrix.setPosition(cx,shade?2.215:2.245,shade?.068:.125).premultiply(rotation)
   lighting.getNormalMatrix(matrix)
   for(let j=0;j<g.attributes.position.count;j++){
    vertex.fromBufferAttribute(g.attributes.position,j)
    heights.push(vertex.y)
    vertex.applyMatrix4(matrix).toArray(positions,positions.length)
    normal.fromBufferAttribute(g.attributes.normal,j).applyMatrix3(lighting).toArray(normals,normals.length)
   }
   for(const id of g.index.array)indices.push(base+id)
   x+=w+.051
  }
  ranges.push([start,indices.length])
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geom.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 geom.setAttribute('glyphY',new T.Float32BufferAttribute(heights,1))
 geom.setIndex(indices)
 const all=geom.index.array.slice(),material=shader(shade?3:2)
 material.defines={WHEEL_DIGITS:1}
 rotor.add(new T.Mesh(geom,material))
 // Change only the triangle list when a skull moves. Vertices stay on the GPU.
 return spots=>{
  let count=0
  for(const [i,[start,end]] of ranges.entries()){
   if(spots.includes(i))continue
   geom.index.array.set(all.subarray(start,end),count)
   count+=end-start
  }
  geom.setDrawRange(0,count)
  geom.index.needsUpdate=true
 }
}
export function attachNumbers(rotor,values=nums){
 const face=batch(rotor,false,values),rim=batch(rotor,true,values)
 return spots=>{face(spots);rim(spots)}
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
 const rows=Array.from({length:digits.length},()=>[digitMat,shadow].map(material=>{let m=new T.Mesh(digits[0],material);group.add(m);return m}))
 return (c,sequence,t,i,type=false)=>{
  if(type){
   digitMat.uniforms.time.value=t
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
}
