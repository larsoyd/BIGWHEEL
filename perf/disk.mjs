// Saves of the real page: storage off or full, a strange record, a second page, a page that dies
import {cp,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {inject,launch} from './transport.mjs'
import {aboard,relic,rule} from './staged.mjs'
const KEY='BigWheel.Neon.3',[site,out]=process.argv.slice(2)
if(!site)throw Error('usage: disk.mjs SITE [folder]')
if(out)await mkdir(out,{recursive:true})
const state=aboard(5,3,[relic(3,rule(6)),relic(12,rule(6))]),record=JSON.stringify({started:true,state,soft:true,fast:true,config:{enabled:false,music:false}})
const probe=(text,before)=>`if(!sessionStorage.staged){sessionStorage.staged=1;${text===null?'':`localStorage.setItem('${KEY}',${JSON.stringify(text)});`}${before}}
 ${before.includes('OFF')?"Object.defineProperty(window,'localStorage',{get(){throw new DOMException('off','SecurityError')}})":''}
 const pause=ms=>new Promise(go=>setTimeout(go,ms))
 window.bench={errors:[],pause,key(k){dispatchEvent(new KeyboardEvent('keydown',{key:k}))},
  read(){return JSON.parse(localStorage.getItem('${KEY}'))},note:()=>document.querySelector('[role=status].carry')?.textContent??'',
  async resume(w=window){w.document.querySelector('[data-door=resume]').click();await pause(60)},
  async spin(w=window){w.dispatchEvent(new w.KeyboardEvent('keydown',{key:' '}));await pause(80)}}
 addEventListener('error',e=>bench.errors.push(e.message));addEventListener('unhandledrejection',e=>bench.errors.push(String(e.reason)))`
const spins=ev=>ev('bench.read().state.spins'),cases={
 'an older record':[record,'',async ev=>{
  await ev('bench.resume()');await ev('bench.spin()')
  assert.equal(await spins(ev),state.spins+1);assert.equal(await ev(`Array.isArray(bench.read().seal)&&localStorage.getItem('${KEY}')===localStorage.getItem('${KEY}.spare')`),true)
 }],
 'storage is off':[null,'/*OFF*/',async ev=>{
  assert.match(await ev('bench.note()'),/can’t be saved here/)
  await ev(`document.querySelector('[data-door=choose]').click()`);await ev('bench.pause(2500)')
  await ev(`document.querySelector('#lobby .face').click();document.querySelector('.launch').click()`);await ev('bench.pause(300)');await ev('bench.spin()')
  assert.equal(await ev(`document.querySelector('#spin').disabled`),true,'play stops without storage')
 }],
 'storage is full':[record,`let k=1<<20;while(k>=1){try{localStorage.setItem('fill'+k+Math.random(),'x'.repeat(k))}catch{k=k>>1}}`,async ev=>{
  await ev('bench.resume()');await ev('bench.spin()')
  assert.equal(await spins(ev),state.spins,'the record of before has to stay');assert.equal(await ev('bench.read().seal===undefined'),true)
  await ev('bench.pause(4000)');await ev(`document.querySelector('#settings').click();document.querySelector('[data-action=home]').click()`);await ev('bench.pause(200)')
  assert.match(await ev('bench.note()'),/can’t be saved here/)
  await ev(`Object.keys(localStorage).filter(k=>k.startsWith('fill')).forEach(k=>localStorage.removeItem(k))`)
  await ev('bench.resume()');await ev('bench.pause(200)')
  assert.equal(await spins(ev),state.spins+1,'saved as soon as there is room')
 }],
 'a record from a later version':[record.replace('"rules":3','"rules":77'),'',async ev=>{
  assert.match(await ev('bench.note()'),/can’t be read. A copy of it is kept/)
  assert.equal(await ev(`Object.keys(localStorage).filter(k=>k.includes('.kept.')).map(k=>localStorage.getItem(k)).join()`),record.replace('"rules":3','"rules":77'))
 }],
 'a second page':[record,'',async ev=>{
  await ev('bench.resume()')
  await ev(`(async()=>{window.two=open(location.href);await bench.pause(6000);await bench.resume(two);await bench.spin(two)})()`)
  assert.equal(await spins(ev),state.spins+1)
  const before=await ev(`localStorage.getItem('${KEY}')`)
  await ev('window.marked=1;setTimeout(()=>bench.spin(),50);0');await new Promise(go=>setTimeout(go,4000))
  assert.equal(await ev('window.marked===undefined'),true,'the page that missed a spin goes on')
  assert.equal(await ev(`localStorage.getItem('${KEY}')`),before)
 }],
 'the page dies in the middle of a spin':[record,'',async(ev,b)=>{
  await ev('bench.resume()');await ev('bench.spin()')
  const kept=await ev('bench.read().state')
  b.page('Page.crash').catch(()=>{});await new Promise(go=>setTimeout(go,1500))
  await b.page('Page.reload',{});await new Promise(go=>setTimeout(go,5000))
  assert.deepEqual(await ev('bench.read().state'),kept);assert.equal(kept.spins,state.spins+1)
 }]
}
let failed=0
for(const [name,[text,before,play]] of Object.entries(cases)){
 const tmp=await mkdtemp(join(tmpdir(),'bw-disk-')),content=join(tmp,'site')
 let b
 try{
  await cp(site,content,{recursive:true});await inject(content,probe(text,before))
  b=await launch('chromium',tmp,content,{width:1920,height:1080})
  await play(b.evaluate,b)
  if(out)await writeFile(join(out,name.replaceAll(' ','-')+'.png'),Buffer.from((await b.page('Page.captureScreenshot',{format:'png'})).data,'base64'))
  assert.deepEqual(await b.evaluate('bench.errors'),[])
  console.log('[disk] result=ok case="'+name+'"')
 }catch(e){failed++;console.log('[disk] result=FAILED case="'+name+'" why="'+e.message.split('\n')[0]+'"')}
 finally{await b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})}
}
process.exitCode=failed?1:0
