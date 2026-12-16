import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {newRun,skulls,targetFor,nums} from './src/run.js'

// Load the same binary and shaders as the browser without needing a GPU.
const bundle=await build({entryPoints:['src/numbers.js'],bundle:true,target:'es2022',write:false,
 format:'esm',loader:{'.bin':'binary','.vert':'text','.frag':'text'}})
const {attachNumbers}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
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
