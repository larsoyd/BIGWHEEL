// Builds each model from its script and packs all of them for the game
// Models named on the command line are only checked, unless a place to write them is given
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Matrix4,Quaternion,Vector3} from 'three'
import {newcomers} from '../src/casts.js'
import {poses} from '../src/poses.js'
const here=name=>new URL(name,import.meta.url),read=name=>readFileSync(here(name),'utf8')
const only=process.argv.slice(2),wanted=only.length?only:newcomers
const moves=JSON.parse(read('moves.json')),palette=JSON.parse(readFileSync(here('../art/rig.json'))).pal
const colors=palette.map(h=>h.match(/../g).map(s=>parseInt(s,16)/255))
const scripts=new Set(readdirSync(here('.')).filter(f=>f.endsWith('.pipe')).map(f=>f.slice(0,-5)))
const missing=wanted.filter(name=>!scripts.has(name)||!moves[name])
if(missing.length)throw Error('No script or motion for '+missing.join(', '))

const room=mkdtempSync(join(tmpdir(),'models-'))
process.once('exit',()=>rmSync(room,{recursive:true,force:true}))
wanted.forEach((name,i)=>writeFileSync(join(room,i+'.pipe'),read('kit.pipe')+read(name+'.pipe')))
const report=[]
for(let i=0;i<wanted.length;i+=12){
 const batch=wanted.slice(i,i+12).map((_,k)=>join(room,i+k+'.pipe'))
 let said
 try{said=execFileSync('bob',['eval','--scene','--out-dir',room,...batch],{encoding:'utf8',timeout:60000,maxBuffer:1<<28})}
 catch(e){said=e.stdout+e.stderr}
 report.push(...said.trim().split('\n'))
}
const broken=report.map(l=>{try{return JSON.parse(l)}catch{return {error:l}}}).filter(r=>r.error)
if(broken.length)throw Error(broken.map(({script='',error})=>(wanted[parseInt(script.split('/').at(-1))]??'')+' '+error.replace(/^line (\d+)/,(_,n)=>'line '+(n-read('kit.pipe').split('\n').length+1))).join('\n'))
const srgb=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055
const nearest=(rgb,name)=>{
 const far=colors.map(c=>Math.hypot(...c.map((v,k)=>v-rgb[k]))),best=Math.min(...far)
 if(best>.02)throw Error(name+' uses a color outside the palette: '+rgb.map(v=>v.toFixed(2)))
 return far.indexOf(best)
}
function load(file,name){
 const data=readFileSync(file)
 const size=data.readUInt32LE(12),gltf=JSON.parse(data.subarray(20,20+size)),bin=data.subarray(28+size)
 const list=id=>{
  const a=gltf.accessors[id],v=gltf.bufferViews[a.bufferView],n=a.count*{SCALAR:1,VEC3:3}[a.type]
  const at=bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),Kind={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  return new Kind(bin.buffer.slice(at,at+n*Kind.BYTES_PER_ELEMENT))
 }
 const parts=new Map()
 function visit(id,above,group,pivot){
  const node=gltf.nodes[id],{translation=[0,0,0],rotation=[0,0,0,1],scale=[1,1,1]}=node
  const own=node.matrix?new Matrix4().fromArray(node.matrix)
   :new Matrix4().compose(new Vector3(...translation),new Quaternion(...rotation),new Vector3(...scale))
  const world=above.clone().multiply(own)
  if(node.mesh===undefined&&!group&&moves[name].parts?.[node.name]){group=node.name;pivot=new Vector3().setFromMatrixPosition(world)}
  if(node.mesh!==undefined)for(const p of gltf.meshes[node.mesh].primitives){
   const rgb=(gltf.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor??[1,1,1]).slice(0,3).map(srgb)
   const part=parts.get(group??'')??{pivot:pivot??new Vector3(),position:[],normal:[],tint:[],index:[]}
   parts.set(group??'',part)
   const color=nearest(rgb,name+' '+node.name),pos=list(p.attributes.POSITION),nor=list(p.attributes.NORMAL),base=part.tint.length
   for(let k=0;k<pos.length;k+=3){
    part.position.push(new Vector3(pos[k],pos[k+1],pos[k+2]).applyMatrix4(world))
    part.normal.push(new Vector3(nor[k],nor[k+1],nor[k+2]).transformDirection(world))
    part.tint.push(color)
   }
   for(const v of list(p.indices))part.index.push(base+v)
  }
  for(const child of node.children??[])visit(child,world,group,pivot)
 }
 for(const id of gltf.scenes[gltf.scene??0].nodes)visit(id,new Matrix4())
 const lost=Object.keys(moves[name].parts??{}).filter(g=>!parts.has(g))
 if(lost.length)throw Error(name+' has no moving part '+lost.join(', '))
 return parts
}
// Centers a model and sizes it so that it stays inside its picture in every pose
function fit(parts,look){
 const low=new Vector3(1/0,1/0,1/0),high=low.clone().negate()
 for(const {position} of parts.values())for(const p of position){low.min(p);high.max(p)}
 const center=low.add(high).multiplyScalar(.5)
 let far=0
 for(const [name,part] of parts){
  for(const p of part.position)p.sub(part.pivot)
  part.pivot.sub(center)
  const own=name?{...look.parts[name],pivot:part.pivot.toArray()}:{pivot:part.pivot.toArray()}
  for(const [f,m] of poses(look,own).entries()){
   if(f%4)continue
   const matrix=new Matrix4().fromArray(m)
   for(const p of part.position){const q=p.clone().applyMatrix4(matrix);far=Math.max(far,Math.abs(q.x),Math.abs(q.y))}
  }
 }
 const scale=(look.size??.94)/far
 for(const part of parts.values()){part.pivot.multiplyScalar(scale);for(const p of part.position)p.multiplyScalar(scale)}
}
const chunks=[],meshes=[],looks=[]
for(const [id,name] of wanted.entries()){
 const look=moves[name],parts=load(join(room,id+'.glb'),name)
 fit(parts,look)
 let vertices=0,triangles=0
 for(const [group,{pivot,position,normal,tint,index}] of parts){
  const seen=new Map(),rows=[],links=[]
  for(let i=0;i<index.length;i+=3){
   const face=[0,1,2].map(k=>{
    const v=index[i+k],row=[...position[v].toArray().map(x=>Math.round(x*14000)),...normal[v].toArray().map(x=>Math.round(x*32000)),tint[v]],key=row.join()
    if(!seen.has(key)){seen.set(key,rows.length);rows.push(row)}
    return seen.get(key)
   })
   if(new Set(face).size===3)links.push(...face)
  }
  if(rows.length>65535)throw Error(name+' has too many vertices: '+rows.length)
  chunks.push(Buffer.from(Int16Array.from(rows.flat()).buffer),Buffer.from(Uint16Array.from(links).buffer))
  meshes.push([id,group||name,rows.length,links.length,{...group?look.parts[group]:{},pivot:pivot.toArray().map(v=>+v.toFixed(4))}])
  vertices+=rows.length;triangles+=links.length/3
 }
 const {parts:_,size:__,...view}=look
 looks.push(view)
 console.log('[pack] model='+JSON.stringify(name)+' parts='+parts.size+' vertices='+vertices+' triangles='+triangles)
}
const data=Buffer.concat(chunks)
console.log('[pack] models='+wanted.length+' bytes='+data.length)
if(!only.length||process.env.PACK_OUT){
 const out=process.env.PACK_OUT??new URL('../art/newcomers',import.meta.url).pathname
 writeFileSync(out+'.bin',data)
 writeFileSync(out+'.json',JSON.stringify({names:wanted,looks,meshes})+'\n')
}
