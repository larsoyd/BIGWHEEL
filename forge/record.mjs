// Compares the modeler with a native build and with Bob itself, and records the results for the suite
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {mark,model,words as raw} from '../src/modeler.js'
import {all,twins} from './cases.mjs'
import {digest} from './digest.mjs'
import {mark as sources} from './sources.mjs'
const [,,native,bob]=process.argv
if(!native||!bob)throw Error('usage: node forge/record.mjs NATIVE_PROGRAM BOB_PROGRAM')
if(mark!==sources())throw Error('src/forge.js is older than its sources, run: node forge/build.mjs')
const names=Object.keys(all),real=new DataView(new ArrayBuffer(8))
const lines=execFileSync(native,{input:names.map(name=>all[name].words.join(' ')).join('\n')+'\n',encoding:'utf8',maxBuffer:2**28,timeout:120000}).trim().split('\n')
const cases={}
for(const [k,name] of names.entries()){
 const [figures,packed]=lines[k].split('|').map(part=>part?part.split(' '):[])
 const theirs=digest(figures.map(hex=>{real.setBigUint64(0,BigInt('0x'+hex));return real.getFloat64(0)}),packed.map(Number)),ours=raw(all[name].words)
 if(ours.figures[0])throw Error(name+' was refused: '+ours.figures.slice(0,2))
 const mine=digest(ours.figures,ours.packed)
 if(mine!==theirs)throw Error(name+' differs from the native build')
 cases[name]={digest:mine}
}
const work=mkdtempSync(join(tmpdir(),'wheel-bob-')),version=execFileSync(bob,['--version'],{encoding:'utf8'}).split('\n')[0]
// Triangles as Bob exports them, with y up, against the game's in whole steps of its packed numbers
function glb(file){
 const data=readFileSync(file),length=data.readUInt32LE(12),json=JSON.parse(data.subarray(20,20+length)),bin=data.subarray(28+length)
 const list=[]
 for(const {primitives:[{attributes:{POSITION,NORMAL},indices}]} of json.meshes){
  const read=(k,size,get)=>{const {bufferView,byteOffset=0,count}=json.accessors[k],view=json.bufferViews[bufferView];return Array.from({length:count*size},(_,i)=>get((view.byteOffset??0)+byteOffset+i*(view.byteStride?view.byteStride/size:json.accessors[k].componentType===5123?2:4)))}
  const p=read(POSITION,3,at=>bin.readFloatLE(at)),n=read(NORMAL,3,at=>bin.readFloatLE(at)),wide=json.accessors[indices].componentType===5125
  const index=read(indices,1,at=>wide?bin.readUInt32LE(at):bin.readUInt16LE(at)),up=(a,i)=>[a[3*i],-a[3*i+2],a[3*i+1]]
  for(let i=0;i<index.length;i+=3)list.push([0,1,2].map(c=>[up(p,index[i+c]),up(n,index[i+c])]))
 }
 return list
}
try{
 for(const [name,{script,recipe}] of Object.entries(twins)){
  writeFileSync(join(work,'a.pipe'),'a = '+script+'\n')
  execFileSync(bob,['eval','--out',join(work,'a.glb'),join(work,'a.pipe')],{stdio:['ignore','ignore','inherit'],timeout:30000})
  const {meshes:[mesh],packed,unit}=model(recipe.words),theirs=glb(join(work,'a.glb')),flat=theirs.flat().map(([p])=>p)
  const middle=[0,1,2].map(k=>(Math.min(...flat.map(p=>p[k]))+Math.max(...flat.map(p=>p[k])))/2)
  const index=new Uint16Array(packed.buffer,mesh.from+14*mesh.vertices,mesh.indices),corner=i=>[...packed.subarray(mesh.from/2+7*i,mesh.from/2+7*i+6)]
  const left=theirs.map(t=>t.map(([p,n])=>[...p.map((x,k)=>(x-middle[k])*unit*14000),...n.map(x=>x*32000)]))
  const near=(a,b)=>a.every((x,k)=>Math.abs(x-b[k])<=(k<3?1.02:2.5))
  let same=0
  for(let i=0;i<index.length;i+=3){
   const t=[0,1,2].map(c=>corner(index[i+c])),at=left.findIndex(o=>[0,1,2].some(turn=>t.every((c,k)=>near(c,o[(k+turn)%3]))))
   if(at>=0){left.splice(at,1);same++}
  }
  console.log('[bob] solid='+name+' triangles='+index.length/3+' bob='+theirs.length+' same='+same)
  if(same!==theirs.length||same!==index.length/3)throw Error(name+' is not the solid that Bob builds')
  cases['twin '+name].bob=same
 }
}finally{rmSync(work,{recursive:true,force:true})}
writeFileSync(new URL('parity.json',import.meta.url),JSON.stringify({sources:mark,bob:version,cases},null,1)+'\n')
console.log('[record] cases='+names.length+' twins='+Object.keys(twins).length+' bob="'+version+'" sources='+mark)
