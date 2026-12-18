// Run from the project root. An optional second argument compares a previous
// checkout's geometry and hidden sectors byte for byte, outside the timer.
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import {writeFile,readFile,mkdir} from 'node:fs/promises'
import {resolve,dirname} from 'node:path'
import assert from 'node:assert/strict'
const [output='perf-results/dials.json',reference,source='src']=process.argv.slice(2)
const bundle=await build({
 stdin:{resolveDir:resolve(source),contents:`
 export {Group} from 'three'
 export {charts} from './blacktide.js'
 export {attachNumbers} from './numbers.js'
 export {inlay} from './seaDial.js'`},
 nodePaths:[resolve('node_modules')],target:'node22',write:false,platform:'node',bundle:true,format:'cjs',
 loader:{'.bin':'binary','.vert':'text','.frag':'text','.webp':'empty'}
})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url))
const {Group,charts,attachNumbers,inlay}=mod.exports
const hashes=[],times={digits:[],inlay:[]}
for(let round=0;round<10;round++){
 for(const chart of [null,...charts]){
  for(const kind of chart?['digits','inlay']:['digits']){
   const root=new Group()
   const t=performance.now()
   const show=kind==='digits'?attachNumbers(root,chart?.values):inlay(root,chart)
   const ms=performance.now()-t
   if(round>1)times[kind].push(ms)
   if(round)continue
   const hash=createHash('sha256')
   assert.equal(root.children.length,2)
   for(const obj of root.children){
    for(const [key,attr] of Object.entries(obj.geometry.attributes)){
     hash.update(key).update(attr.array)
    }
   }
   for(const mask of [[],[0,4,10],chart?.reefs.slice(0,chart.n)??[1,15],chart?.reefs??[5,6,8,11,14],[]]){
    show(mask)
    for(const obj of root.children){
     const {index,drawRange}=obj.geometry
     assert(drawRange.count>0&&drawRange.count<=index.count)
     hash.update(index.array.subarray(0,drawRange.count))
    }
   }
   hashes.push([chart?.name??'Neon',kind,hash.digest('hex')])
  }
 }
}
if(reference)assert.deepEqual(hashes,JSON.parse(await readFile(reference,'utf8')).hashes)
const summary={}
for(const [kind,values] of Object.entries(times)){
 values.sort((a,b)=>a-b)
 summary[kind]={samples:values.length,median:values[Math.floor(values.length*.5)],p95:values[Math.ceil(values.length*.95)-1]}
}
console.log(summary)
await mkdir(dirname(output),{recursive:true})
await writeFile(output,JSON.stringify({hashes,summary,times},null,1))
