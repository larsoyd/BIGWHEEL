// Hash the live Quarks batches at fixed intervals. Keep readbacks and
// validation separate from the CPU timing of a burst.
import {Group,Scene} from 'three'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {dirname,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [output='perf-results/sparks.json',reference,source='src']=process.argv.slice(2)
const {sparks}=await import(pathToFileURL(resolve(source,'sparks.js')))
const scene=new Scene(),root=new Group()
scene.add(root)
const q=sparks(scene,root)
const checks=[]
for(const hz of [60,120,180]){
 const hash=createHash('sha256')
 for(let style=0;style<4;style++){
  for(let i=0;i<hz*2;i++){
   if(i===hz/2){q.cue('gather');q.cue('nova');q.cue('gold')}
   if(i===hz/2+1){q.cue('nova');assert.equal(q.count,192)}
   if(i===hz){q.cue('step',3);q.contact(.83,1.4)}
   q.tick(1/hz,i*.06,.86,i<hz/2?style:-1,3)
   hash.update(String(q.count))
   if(!q.count||i%3)continue
   for(const {geometry} of q.batch.batches){
    hash.update(JSON.stringify([geometry.instanceCount,geometry.drawRange]))
    for(const attr of Object.values(geometry.attributes))hash.update(attr.array)
    if(geometry.index)hash.update(geometry.index.array)
   }
  }
  assert.equal(q.count,0)
  q.reset()
 }
 checks.push([hz,hash.digest('hex')])
}
if(reference)assert.deepEqual(checks,JSON.parse(await readFile(reference,'utf8')).checks)
const samples=[]
for(let i=0;i<110;i++){
 const start=performance.now()
 for(let j=0;j<100;j++){q.cue('gather');q.cue('nova');q.reset()}
 if(i>=10)samples.push((performance.now()-start)*10)
}
q.dispose()
samples.sort((a,b)=>a-b)
const summary={medianUs:samples[50],p95Us:samples[94]}
console.log(summary)
await mkdir(dirname(output),{recursive:true})
await writeFile(output,JSON.stringify({checks,summary,samples},null,1))
