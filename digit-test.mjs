import {bundled} from './bundled.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {newRun,skulls,targetFor,nums} from './src/run.js'

// Load the same binary and shaders as the browser without needing a GPU.
const {attachNumbers,glyphs,layout}=await bundled("export {attachNumbers,glyphs} from './src/numbers.js';export {layout} from './src/globeFx.js'")
const meshes=[]
const mask=attachNumbers({add:m=>meshes.push(m)})
assert.equal(meshes.length,2)
const metrics=JSON.parse(readFileSync('art/numbers.json'))
const counts=nums.map(n=>[...String(n)].reduce((sum,d)=>sum+metrics[Number(d)][3],0))
const original=meshes[0].geometry.index.array.slice()
assert.equal(original.length,counts.reduce((sum,n)=>sum+n,0))
for(const obj of meshes){
 const {position,normal,glyphY}=obj.geometry.attributes
 assert.equal(position.count,normal.count)
 assert.equal(position.count,glyphY.count)
 for(const attr of [position,normal,glyphY])assert(attr.array.every(Number.isFinite))
}
for(let floor=0;floor<6;floor++)for(let idx=0;idx<16;idx++)for(const cleared of [true,false]){
 const s={...newRun(),floor,idx}
 if(cleared)s.bank=targetFor(s)
 const hidden=skulls(s)
 mask(hidden)
 for(const {geometry:g} of meshes){
  let start=0,out=0
  for(const [wedge,n] of counts.entries()){
   if(!hidden.includes(wedge)){
    assert.deepEqual(g.index.array.subarray(out,out+n),original.subarray(start,start+n))
    out+=n
   }
   start+=n
  }
  assert.equal(g.drawRange.count,out)
 }
}
mask([])
for(const {geometry:g} of meshes)assert.deepEqual(g.index.array,original)
console.log('Both digit finishes passed 192 skull layouts and a full wheel restoration.')

// Awards can be losses, so the globe needs a minus. It is the bar of the plus and nothing more
const box=(g,axis)=>{const {array,count}=g.attributes.position,all=Array.from({length:count},(_,i)=>array[3*i+axis]);return [Math.min(...all),Math.max(...all)]}
const [plus,minus]=glyphs.slice(-2)
assert.equal(glyphs.length,12);assert.deepEqual(box(minus,0),box(plus,0));assert.deepEqual(box(minus,2),box(plus,2))
const [low,high]=box(minus,1),bar=Math.max(...Array.from({length:plus.attributes.position.count},(_,i)=>i).filter(i=>plus.attributes.position.getX(i)>.4).map(i=>plus.attributes.position.getY(i)))
assert(Math.abs(high-bar)<1e-3&&Math.abs(low+bar)<1e-3,'the upright of the plus is gone')
for(const [text,ids] of [['+50',[10,5,0]],['−1250',[11,1,2,5,0]],['+1000000000000',[10,1,...Array(12).fill(0)]]]){
 const row=layout(text,1.3)
 assert.deepEqual(row.map(d=>d.id),ids);assert(row.every(d=>[d.x,d.y,d.z,d.angle,d.size].every(Number.isFinite)&&glyphs[d.id]))
 assert(row.every(d=>Math.abs(d.x)+d.size*.3<.95),text+' leaves the globe')
}
console.log('Gains and losses of any size fit the globe.')
