// Quick taps, slow workers and dead ones on the real page, each from a saved run of its own
import {cp,mkdtemp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {inject,launch} from './transport.mjs'
import {aboard,cleared,relic,rule} from './staged.mjs'
import {offer,pack} from '../src/dealt.js'
import {recover,targetFor} from '../src/run.js'
import {read,write} from '../src/wire.js'
const KEY='BigWheel.Neon.3',sites=process.argv.slice(2)
if(!sites.length)throw Error('usage: taps.mjs SITE...')
const fresh=()=>aboard(5,3,[relic(3,rule(6)),relic(12,rule(6))])
const table=cleared(fresh());offer(table,pack(table))
// a floor whose target is met, so that one tap ends it
const told=read(fresh().run),bank=targetFor(fresh())/25
const rich=recover({state:{...fresh(),run:write({...told,play:{...told.play,now:{...told.play.now,bank},before:{...told.play.before,bank}}})}})
const saved=state=>JSON.stringify({started:true,state,soft:true,fast:true,config:{enabled:false,music:false}})
// A worker answers late by so many ms, or never
const probe=(state,delay)=>`if(!localStorage.getItem('${KEY}'))localStorage.setItem('${KEY}',${JSON.stringify(saved(state))})
 const Real=window.Worker,sent=[]
 window.Worker=class{
  constructor(url){this.real=new Real(url);sent.push(this);this.real.onmessage=e=>{if(this.gone)return;if(!this.up){this.up=true;return this.onmessage(e)};if(bench.delay!==null)setTimeout(()=>this.gone||this.onmessage(e),bench.delay)}}
  postMessage(d){this.real.postMessage(d)}
  terminate(){this.gone=true;this.real.terminate()}
 }
 const $=s=>document.querySelector(s),pause=ms=>new Promise(go=>setTimeout(go,ms))
 window.bench={delay:${JSON.stringify(delay)},errors:[],pause,
  key(k){dispatchEvent(new KeyboardEvent('keydown',{key:k}))},
  async until(what,ms=9000){for(const from=performance.now();performance.now()-from<ms;await pause(10))if(what())return Math.round(performance.now()-from);return null},
  read(){const {state}=JSON.parse(localStorage.getItem('${KEY}'));return {phase:state.phase,reroll:state.reroll,spins:state.spins,floor:state.floor,cards:state.cards.length,choices:state.choices.join()}},
  seen(){return {modal:!$('#modal').hidden,heading:$('#modalHeading')?.textContent??'',faces:document.querySelectorAll('#sheet .face').length,spin:$('#spin').disabled}},
  async resume(){$('[data-door=resume]').click();return this.until(()=>$('#lobby').hidden)},
  open(){return this.until(()=>{$('[data-action=skip]')?.click();const b=$('[data-action=reroll]');return b&&!b.disabled})}
 }
 addEventListener('error',e=>bench.errors.push(e.message));addEventListener('unhandledrejection',e=>bench.errors.push(String(e.reason)))`
const cases={
 'a card taken while the reroll is on its way':[table,700,async(ev,before)=>{
  await ev('bench.open()')
  await ev(`(async()=>{document.querySelector('[data-action=reroll]').click();await bench.pause(20);document.querySelector('#sheet .face').click()})()`)
  await ev('bench.pause(2600)')
  const [now,seen]=[await ev('bench.read()'),await ev('bench.seen()')]
  assert.equal(now.cards,before.cards+1);assert.equal(now.floor,before.floor+1);assert.equal(now.phase,'ready')
  assert.equal(seen.modal,false,'a page nobody can close: '+seen.heading)
 }],
 'five taps on the reroll':[table,300,async(ev,before)=>{
  await ev('bench.open()')
  await ev(`(async()=>{for(let i=0;i<5;i++){document.querySelector('[data-action=reroll]')?.click();await bench.pause(12)}})()`)
  await ev('bench.pause(2600)')
  const now=await ev('bench.read()')
  assert.equal(now.reroll,before.reroll-1);assert.notEqual(now.choices,before.choices);assert.equal(now.phase,'draft')
 }],
 'the page is loaded again while the reroll is on its way':[table,5000,async(ev,before,page)=>{
  await ev('bench.open()')
  await ev(`document.querySelector('[data-action=reroll]').click()`)
  await page('Page.reload',{});await new Promise(go=>setTimeout(go,2500))
  assert.deepEqual(await ev('bench.read()'),before)
 }],
 'home while the pack is on its way':[rich,300,async ev=>{
  await ev(`for(const key of ['#cash','#settings','[data-action=home]'])document.querySelector(key).click()`)
  await ev('bench.pause(2600)')
  const seen=await ev('bench.seen()')
  assert.equal(seen.modal,false,'a page over the lobby: '+seen.heading);assert.equal(await ev(`document.querySelector('#lobby').hidden`),false)
  assert.equal((await ev('bench.read()')).phase,'clear')
  await ev('bench.resume()')
  assert((await ev(`bench.until(()=>bench.read().phase==='draft'&&!!document.querySelector('[data-action^=take-]'))`))!==null,'no pack after coming back')
 }],
 'two taps on a card':[table,0,async(ev,before)=>{
  await ev('bench.open()')
  await ev(`bench.key('1');bench.key('1');bench.key('2')`)
  await ev('bench.pause(900)')
  const now=await ev('bench.read()')
  assert.equal(now.cards,before.cards+1);assert.equal(now.floor,before.floor+1)
 }],
 'ten taps on the wheel':[fresh(),0,async(ev,before)=>{
  await ev(`for(let i=0;i<6;i++)bench.key(' ');for(let i=0;i<4;i++)document.querySelector('#spin').click()`)
  await ev('bench.pause(60)')
  assert.equal((await ev('bench.read()')).spins,before.spins+1)
 }],
 'playstyles of a new run without any worker':[table,null,async ev=>{
  await ev(`document.querySelector('[data-door=choose]').click()`)
  const ms=await ev(`bench.until(()=>document.querySelectorAll('#lobby .face').length===3)`)
  assert(ms!==null,'no playstyles ever came')
  return 'after '+ms+' ms'
 },false],
 'workers that never answer':[rich,null,async ev=>{
  await ev(`document.querySelector('#cash').click()`)
  const ms=await ev(`bench.until(()=>bench.read().phase==='draft'&&!!document.querySelector('[data-action^=take-]'))`)
  assert(ms!==null,'no pack ever came: '+JSON.stringify(await ev('bench.seen()')))
  return 'pack after '+ms+' ms'
 }]
}
let failed=0
for(const site of sites)for(const [name,[state,delay,play,resume=true]] of Object.entries(cases)){
 const tmp=await mkdtemp(join(tmpdir(),'bw-taps-')),content=join(tmp,'site')
 let b,said
 try{
  await cp(site,content,{recursive:true})
  await inject(content,probe(state,delay))
  b=await launch('chromium',tmp,content,{width:1920,height:1080})
  if(resume)await b.evaluate('bench.resume()')
  const before=await b.evaluate('bench.read()')
  said=await play(b.evaluate,before,b.page)??'ok'
  assert.deepEqual(await b.evaluate('bench.errors'),[])
  console.log('[taps] result=ok site='+site.split('/').at(-1)+' case="'+name+'" said="'+said+'"')
 }catch(e){failed++;console.log('[taps] result=FAILED site='+site.split('/').at(-1)+' case="'+name+'" why="'+e.message.split('\n')[0]+'"')}
 finally{await b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})}
}
process.exitCode=failed?1:0
