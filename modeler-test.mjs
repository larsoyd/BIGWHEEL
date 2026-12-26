// The modeler against its record, then whole solids, joints, poses and refusals
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Matrix4,Vector3} from 'three'
import {all,each,posed,witness} from './forge/cases.mjs'
import {digest} from './forge/digest.mjs'
import {mark as sources} from './forge/sources.mjs'
import {compile,hand,mark,model,words} from './src/modeler.js'
import {poses} from './src/poses.js'
const record=JSON.parse(readFileSync(new URL('forge/parity.json',import.meta.url)))
assert.equal(mark,sources(),'src/forge.js is older than its sources, run: node forge/build.mjs')
assert.equal(record.sources,mark,'the record is older than the modeler, run: node forge/record.mjs')
assert.deepEqual(Object.keys(record.cases),Object.keys(all),'the record holds every case')
assert(Object.values(record.cases).filter(c=>c.bob>0).length>=6,'solids compared with Bob')

// The same recipe gives the same bits, whatever was built before it and in whichever instance
const name=list=>{const {figures,packed}=words(list);return digest(figures,packed)}
for(const [key,{words:list}] of Object.entries(all))assert.equal(name(list),record.cases[key].digest,key+' is not the recorded solid')
for(const [key,{words:list}] of Object.entries(all).reverse())assert.equal(name(list),record.cases[key].digest,key+' depends on what was built before it')
const other=hand(new WebAssembly.Instance(compile()))(witness.words)
assert.equal(digest(other.figures,other.packed),record.cases.witness.digest)

const read=(m,mesh)=>{
 const row=m.packed.subarray(mesh.from/2,mesh.from/2+7*mesh.vertices),index=new Uint16Array(m.packed.buffer,mesh.from+14*mesh.vertices,mesh.indices)
 return {index,points:Array.from({length:mesh.vertices},(_,i)=>new Vector3(row[7*i],row[7*i+1],row[7*i+2])),
  normals:Array.from({length:mesh.vertices},(_,i)=>new Vector3(row[7*i+3],row[7*i+4],row[7*i+5])),inks:Array.from({length:mesh.vertices},(_,i)=>row[7*i+6])}
}
let triangles=0
for(const [key,{words:list}] of Object.entries(all)){
 const m=model(list)
 assert(!m.refused,key+' was refused: '+m.refused+' at '+m.at)
 assert.equal(m.mended,0,key+' lost a step')
 assert.equal(m.packed.length*2,m.meshes.reduce((sum,mesh)=>sum+14*mesh.vertices+2*mesh.indices,0),key+' has bytes that no mesh owns')
 for(const mesh of m.meshes){
  const {index,points,normals,inks}=read(m,mesh),edges=new Map
  assert(index.length%3===0&&index.length>0&&index.every(i=>i<mesh.vertices),key+' has a corner that does not exist')
  assert(mesh.vertices<mesh.indices,key+' shares no corners')
  assert.equal(new Set(index).size,mesh.vertices,key+' has corners that no triangle uses')
  assert(inks.every(ink=>ink===mesh.ink))
  const place=points.map(p=>p.toArray().join())
  let volume=0
  for(let i=0;i<index.length;i+=3){
   const t=[index[i],index[i+1],index[i+2]],[a,b,c]=t.map(k=>points[k])
   volume+=a.dot(b.clone().cross(c))/6/14000**3
   for(let e=0;e<3;e++){
    const [from,to]=[place[t[e]],place[t[(e+1)%3]]]
    if(from===to)continue
    const way=from<to?from+'|'+to:to+'|'+from
    edges.set(way,(edges.get(way)??0)+(from<to?1:-1))
   }
   // no corner is lit from the far side of its face
   const face=b.clone().sub(a).cross(c.clone().sub(a))
   if(face.length()>2e4)for(const k of t)assert(normals[k].dot(face)>0,key+' has a normal that points inwards')
  }
  assert([...edges.values()].every(n=>n===0),key+' has an open edge')
  assert(volume>0&&Math.abs(volume/mesh.volume-1)<.02,key+' has the volume '+volume+' and says '+mesh.volume)
  for(const n of normals)assert(Math.abs(n.length()/32000-1)<.001,key+' has a normal of length '+n.length()/32000)
  triangles+=index.length/3
 }
}

// The joints: where they say a part goes is where modeling the turned part puts it
const turned=(joint,share)=>{
 const by=joint.low+(joint.high-joint.low)*share,axis=new Vector3().setComponent(joint.axis,1),m=new Matrix4()
 if(joint.slides)return m.makeTranslation(axis.multiplyScalar(by))
 const p=new Vector3(...joint.pivot)
 return m.makeTranslation(p).multiply(new Matrix4().makeRotationAxis(axis,by)).multiply(new Matrix4().makeTranslation(p.negate()))
}
const pose=(m,joint,share)=>joint?pose(m,m.rig[joint-1].parent,share).multiply(turned(m.rig[joint-1],share)):new Matrix4()
const moving=model(witness.words),still=model(posed.words)
assert.deepEqual(moving.rig.map(j=>[j.parent,j.slides,j.axis]),[[0,false,2],[0,false,2],[1,true,2]])
assert(moving.rig[0].pivot.slice(0,2).every(x=>Math.abs(x)>.05),'the wheel turns off centre')
const placed=(m,k,matrix=new Matrix4())=>read(m,m.meshes[k]).points.map(p=>p.divideScalar(14000).applyMatrix4(matrix))
const box=list=>[0,1,2].map(c=>[Math.min(...list.map(p=>p.getComponent(c))),Math.max(...list.map(p=>p.getComponent(c)))])
// each model has a size of its own, so places are compared from the housing, which does not move
const home=box(placed(moving,0)),away=box(placed(still,0)),ratio=(home[0][1]-home[0][0])/(away[0][1]-away[0][0])
const corner=new Vector3(...home.map(side=>side[0])),from=new Vector3(...away.map(side=>side[0]))
for(const k of [2,3]){
 const start=placed(moving,k),end=placed(moving,k,pose(moving,moving.meshes[k].joint,1))
 const theirs=placed(still,k).map(p=>p.sub(from).multiplyScalar(ratio).add(corner))
 const gap=Math.max(...end.map(p=>Math.min(...theirs.map(q=>p.distanceTo(q)))))
 assert(gap<.001,'part '+k+' is off by '+gap+' at the end of its turn')
 assert(Math.max(...start.map(p=>Math.min(...theirs.map(q=>p.distanceTo(q)))))>.02,'part '+k+' does not move')
}

// Every pose of the loop stays inside the picture, by the poses of the game itself
for(const [key,{words:list,view}] of Object.entries({witness,...each})){
 const m=model(list),look=poses({tilt:view.tilt/10,yaw:view.yaw/10,roll:view.roll/10,sway:view.sway/10,lift:view.lift/1000})
 let far=0
 for(const mesh of m.meshes)for(const share of mesh.joint===0?[0]:[0,.25,.5,.75,1]){
  const own=pose(m,mesh.joint,share),{points}=read(m,mesh)
  for(const matrix of look){
   const all=new Matrix4().fromArray(matrix).multiply(own)
   for(const p of points){
    const q=p.clone().divideScalar(14000).applyMatrix4(all)
    far=Math.max(far,Math.abs(q.x),Math.abs(q.y))
   }
  }
 }
 assert(far<=.96&&far>.85,key+' fills '+far.toFixed(3)+' of its picture')
}

// A recipe that is damaged is refused, and the next one is built as if nothing had been
const good=each.box.words,at=(k,n)=>good.map((x,i)=>i===k?n:x),line=[1,0,0,0,0,0,1,1,0,1,6,8,0,0,0,0,200,1,0,38,0]
const wrong=[['nothing',[],1],['another version',at(0,2),1],['too much lift',at(5,201),1],['no solids',at(6,0),1],['a step that does not exist',at(9,22),1],['a step with a number too few',at(10,3),1],['a side of no length',at(11,0),1],
 ['a side that is too long',at(11,8001),1],['a missing word',good.slice(0,-1),1],['a word too many',[...good,0],1],['a part of no solid',at(15,0),1],['a part of a solid that does not exist',at(15,2),1],
 ['an ink that does not exist',at(16,17),1],['a joint that does not exist',at(18,1),1],['a number that would wrap',at(11,600+2**32),1],['a fraction',at(11,600.5),1],['no number',at(11,NaN),1],['less than nothing',at(11,-1),1],
 ['a line instead of a solid',line,2]]
assert.equal(model(good).refused,undefined)
for(const [what,list,why] of wrong){
 const {refused,meshes}=model(list)
 assert.deepEqual([refused,meshes],[why,undefined],what)
 assert.equal(name(witness.words),record.cases.witness.digest,'the modeler is damaged by '+what)
}
// a solid may only use earlier solids, and a joint only hang on an earlier joint
const own=[...each.cut.words],uses=own.length-6
assert.deepEqual(own.slice(uses,uses+2),[1,2])
for(const later of [3,4])assert.equal(model(own.map((x,i)=>i===uses+1?later:x)).refused,1,'a solid that uses solid '+later)
const joints=witness.words.length-3*8
for(const [k,parent] of [[0,1],[1,2],[2,3]])assert.equal(model(witness.words.map((x,i)=>i===joints+8*k?parent:x)).refused,1,'joint '+(k+1)+' that hangs on '+parent)
let cut=0
for(let k=0;k<witness.words.length;k++)cut+=model(witness.words.slice(0,k)).refused===1
assert.equal(cut,witness.words.length,'a recipe cut short was built')
console.log('[modeler] cases='+Object.keys(all).length+' triangles='+triangles+' refused='+(wrong.length+cut)+' sources='+mark)
