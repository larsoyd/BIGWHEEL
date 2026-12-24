import assert from 'node:assert/strict'
import {access,mkdir,mkdtemp,readFile,readdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {programs} from './programs.mjs'

const root=await mkdtemp(path.join(tmpdir(),'bw-programs-')),store=path.join(root,'store')
const profile=async(name,files={})=>{
 const dir=path.join(root,name)
 await mkdir(dir,{recursive:true})
 for(const [file,text] of Object.entries(files)){await mkdir(path.dirname(path.join(dir,file)),{recursive:true});await writeFile(path.join(dir,file),text)}
 return dir
}
const read=(dir,file)=>readFile(path.join(dir,file),'utf8'),missing=file=>access(file).then(()=>false,()=>true)
try{
 for(const [engine,own] of [['chromium','Default/GPUCache/data'],['electron','GPUCache/data']]){
  const first=await profile(engine+'-first'),lab=programs(store,engine,first)
  assert.equal(await lab.lend(),'none',engine+' starts without programs the first time')
  await profile(engine+'-first',{'GPUPersistentCache/a/cache.db':'one',[own]:'two','Default/Cookies':'private'})
  assert.equal(await lab.keep(),6,'the first run made everything')

  const second=await profile(engine+'-second'),next=programs(store,engine,second)
  assert.equal(await next.lend(),'kept')
  assert.equal(await read(second,'GPUPersistentCache/a/cache.db'),'one')
  assert.equal(await read(second,own),'two')
  assert(await missing(path.join(second,'Default/Cookies')),'only programs move between runs')

  await rm(path.join(second,'GPUPersistentCache/a'),{recursive:true})
  await profile(engine+'-second',{'GPUPersistentCache/b/cache.db':'three'})
  assert.equal(await next.keep(),2,'what was lent does not count as made')
  assert.deepEqual(await readdir(path.join(store,engine,'GPUPersistentCache')),['b'],'the last run replaces the one before')

  const cold=await profile(engine+'-cold',{}),alone=programs(null,engine,cold)
  assert.equal(await alone.lend(),'none','a cold start gets nothing')
  await profile(engine+'-cold',{'GPUPersistentCache/c/cache.db':'four'})
  await alone.keep()
  assert.deepEqual(await readdir(path.join(store,engine,'GPUPersistentCache')),['b'],'a cold start leaves nothing')
 }
 const many=await Promise.all(Array.from({length:8},(_,i)=>profile('many-'+i,{'GPUPersistentCache/run/cache.db':'run '+i})))
 await Promise.all(many.map(dir=>programs(store,'chromium',dir).keep()))
 assert.match(await read(path.join(store,'chromium'),'GPUPersistentCache/run/cache.db'),/^run \d$/)
 assert.deepEqual((await readdir(path.join(store,'chromium'))).sort(),['Default','GPUPersistentCache'],'runs side by side leave one whole store')
}finally{await rm(root,{recursive:true,force:true})}
console.log('Timed browsers start with the shader programs of the last run, and cold ones without')
