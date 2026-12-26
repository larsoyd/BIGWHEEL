// Random clicks, keys, sizes, hidden pages and less motion at any moment and rate. Once they rest,
// the page has to be the one that a fresh start shows for the same saved run
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {isDeepStrictEqual} from 'node:util'
import {dice} from '../../verified/flow/tapes.mjs'
import {recover,targetFor} from '../../src/run.js'
import {read,write} from '../../src/wire.js'
import {aboard,cleared,dealtRelic,lost} from '../staged.mjs'
import {inject,launch} from '../transport.mjs'
import {gaps} from './rates.mjs'
import {tracked} from './scenes.mjs'
const [site,out,...rest]=process.argv.slice(2),value=(name,other)=>rest.find(a=>a.startsWith(name+'='))?.slice(name.length+1)??other
if(!out)throw Error('Usage: node perf/flow/frantic.mjs SITE_FOLDER OUT_FOLDER [seeds=1-12] [moves=40]')
const [first,last=first]=value('seeds','1-12').split('-').map(Number),moves=+value('moves',40),KEY='BigWheel.Neon.3',width=1920,height=1080
const RATES=[24,60,144,240,'any','dropped'],KEYS=[' ',' ',' ','Enter','Escape','1','2','3','ArrowLeft','ArrowRight','a','d','f','i','s','m'],SIZES=[[1280,800],[3440,1440],[900,1300],[width,height]]
const some=n=>[3,8,12,20,30,36,40,55].slice(0,n).map(k=>dealtRelic(14,k))
// one spin away from the target, so that a floor ends under the random hands
function rich(s){
 const {play,...told}=read(s.run),bank=Math.ceil(targetFor(s)/25)-1
 return recover({state:{...s,run:write({...told,play:{...play,now:{...play.now,bank},before:{...play.before,bank}}})}})
}
const starts=[()=>aboard(14,3,some(3)),()=>rich(aboard(14,3,some(2))),()=>cleared(aboard(14,4,some(4))),()=>rich(aboard(14,8,some(6))),()=>lost(aboard(14,2,some(2))),()=>null,()=>aboard(14,10,some(8)),()=>cleared(aboard(14,6,some(5)))]
// Every number that the page draws hangs on the seed, so a seed that failed fails again
const lots=`
 (()=>{
  let n=+sessionStorage.seed|0
  const roll=()=>{n=n+0x6d2b79f5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return (t^t>>>14)>>>0}
  Math.random=()=>roll()/2**32;crypto.getRandomValues=a=>a.map((_,i)=>a[i]=roll())
 })();`
const still=['wheel','brand','left','right','tools','console','sheet','kept','card','slot','style','score'],pause=ms=>new Promise(done=>setTimeout(done,ms))
const temporary=await mkdtemp(join(tmpdir(),'bws-frantic-')),content=join(temporary,'content')
let browser,failed=0
await mkdir(out,{recursive:true})
try{
 await cp(site,content,{recursive:true})
 await inject(content,`if(sessionStorage.staged){localStorage.clear();if(sessionStorage.staged!=='none')localStorage.setItem('${KEY}',sessionStorage.staged);delete sessionStorage.staged};${lots}`+await readFile('perf/flow/clock.js','utf8'))
 browser=await launch('chromium',temporary,content,{width,height,software:false})
 const {evaluate,page,events}=browser,said=[]
 events.set('Runtime.exceptionThrown',p=>said.push('error '+(p.exceptionDetails.exception?.description??p.exceptionDetails.text)))
 await page('Runtime.enable')
 const heard=()=>evaluate('window.lab?.drawn()')
 const size=(w,h)=>page('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false}).then(heard)
 const calm=on=>page('Emulation.setEmulatedMedia',{features:on?[{name:'prefers-reduced-motion',value:'reduce'}]:[]}).then(heard)
 const open=async (save,seed)=>{
  await evaluate('sessionStorage.seed='+seed+';sessionStorage.staged='+JSON.stringify(save));await evaluate('delete window.lab;location.reload()');await pause(300)
  for(let i=0;!await evaluate("performance.getEntriesByName('ready').length&&!!window.lab").catch(()=>0);i++){if(i>600)throw Error('never ready');await pause(50)}
  await evaluate('lab.hold()')
 }
 const click=where=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(where)});e?.click();return !!e})()`)
 const text=()=>evaluate(`localStorage.getItem('${KEY}')`)
 for(let seed=first;seed<=last;seed++){
  const roll=dice(seed*7919),hz=RATES[seed%RATES.length],gap=gaps(hz),start=starts[seed%starts.length](),did=[]
  const blank={}
  let frames=0,why=''
  const run=async seconds=>{for(let left=1000*seconds;left>0;frames++){const ms=gap();await evaluate('lab.step('+ms+')');left-=ms;for(const name of await evaluate('lab.blank'))blank[name+' after '+did.length]=(blank[name+' after '+did.length]??0)+1}}
  // a player who only wants to see the cabinet closes what is open and goes on with the run
  const settle=async()=>{
   for(let i=0;i<8;i++){
    await run(3)
    if(await click('#modal:not([hidden]) .leaf:not(.past) [data-action=close]'))did.push('close')
    else if(await click('#lobby:not([hidden]) .leaf:not([inert]) [data-door=resume]'))did.push('resume')
    else if(await click('#lobby:not([hidden]) .leaf:not([inert]) [data-door=back]'))did.push('back')
    else return run(5)
   }
   throw Error('never comes to rest')
  }
  // which skulls the last spin woke is nowhere in the save, so a fresh page draws them asleep
  const shape=()=>evaluate(`(()=>{
   const {all}=lab.look(${JSON.stringify(tracked.filter(([name])=>still.includes(name)))}),words=node=>node?.innerText.replace(/\\s+/g,' ').trim()
   return {all,left:document.querySelectorAll('.carried,.awaited,.leaving,.past').length,score:words(document.querySelector('#stats')),spins:words(document.querySelector('#console'))?.replace(/spin for more|a spin wakes \\d+ more/i,''),
    page:document.querySelector('#modal').hidden?'':words(document.querySelector('#modalHeading')),shut:[...document.querySelectorAll('#console button')].map(b=>b.disabled).join(),lobby:!document.querySelector('#lobby').hidden}
  })()`)
  said.length=0
  try{
   await size(width,height);await calm(false)
   await open(start?JSON.stringify({started:true,state:start,choir:false,fast:false,soft:false,config:{enabled:true,music:false}}):'none',seed)
   await run(.2);await click(start?'[data-door=resume]':'[data-door=choose]')
   for(let n=0;n<moves;n++){
    await run([0,.03,.1,.3,.8,2][roll(6)])
    const lot=roll(20)
    if(lot<8){const k=KEYS[roll(KEYS.length)];did.push('key '+k);await evaluate(`(document.activeElement??document.body).dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(k)},bubbles:true,cancelable:true}))`)}
    else if(lot<17){
     const at=await evaluate(`(()=>{
      const free=[...document.querySelectorAll('button:enabled')].filter(b=>b.dataset.door!=='quit').map(b=>[b,b.getBoundingClientRect()]).filter(([b,r])=>r.width&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
      const one=free[${roll(1e6)}%free.length];return one&&{x:one[1].x+one[1].width/2,y:one[1].y+one[1].height/2,name:one[0].id||one[0].dataset.action||one[0].dataset.door||one[0].className}
     })()`)
     if(!at)continue
     did.push('click '+at.name)
     for(const type of ['mouseMoved','mousePressed','mouseReleased'])await page('Input.dispatchMouseEvent',{type,x:at.x,y:at.y,button:type==='mouseMoved'?'none':'left',clickCount:type==='mouseMoved'?0:1})
    }
    else if(lot===17){const [w,h]=SIZES[roll(4)];did.push('size '+w);await size(w,h)}
    else if(lot===18){did.push('away');await evaluate('lab.away('+(1+roll(9))*1000+')')}
    else{const on=!roll(2);did.push('calm '+on);await calm(on)}
    if(said.length)throw Error(said[0])
   }
   await size(width,height);await calm(false);await page('Input.dispatchMouseEvent',{type:'mouseMoved',x:3,y:3})
   await settle()
   const saved=await text(),own=await shape()
   if(said.length)throw Error(said[0])
   if(own.left)throw Error(own.left+' parts never went away')
   if(saved&&!own.lobby){
    const kept=JSON.parse(saved).state
    if(!isDeepStrictEqual(JSON.parse(JSON.stringify(recover(JSON.parse(saved)))),kept))throw Error('the rules read another run than the page saved')
    await open(saved,seed);await run(.2);await click('[data-door=resume]');await settle()
    const fresh=await shape()
    const again=JSON.parse(await text()),other=o=>Object.entries(o).filter(([k,v])=>!isDeepStrictEqual(v,k in JSON.parse(saved)?JSON.parse(saved)[k]:JSON.parse(saved).state[k])).map(([k,v])=>k+'='+JSON.stringify(v))
    const changed=[...other(again).filter(s=>!s.startsWith('state=')),...other(again.state)]
    if(changed.length)why+=' fresh saved '+changed.join(' ').slice(0,400)
    for(const key of ['score','spins','page','shut'])if(own[key]!==fresh[key])why+=' '+key+'="'+own[key]+'" fresh="'+fresh[key]+'"'
    for(const name of new Set([...Object.keys(own.all),...Object.keys(fresh.all)])){
     const [a,b]=[own,fresh].map(s=>s.all[name]?.seen>.03?s.all[name]:null)
     if(!a&&!b)continue
     const by=a&&b?Math.max(...['x','y','w','h'].map(k=>Math.abs(a[k]-b[k])),10*Math.abs(a.seen-b.seen)):Infinity
     if(by>.6)why+=' '+name+' '+(a?b?'off='+by.toFixed(2):'only before':'only fresh')
    }
   }
   for(const [name,times] of Object.entries(blank))why+=' blank='+name+' x'+times
  }catch(e){why=' '+e.message.slice(0,500)}
  if(why){
   failed++
   await writeFile(join(out,'seed-'+seed+'.jpg'),Buffer.from((await page('Page.captureScreenshot',{format:'jpeg',quality:84})).data,'base64'))
  }
  console.log('[frantic] seed='+seed+' hz='+hz+' start='+(start?.phase??'none')+' frames='+frames+' moves='+did.length+(why?' FAILED'+why.slice(0,900)+'\n  '+did.join(', '):' ok'))
 }
}finally{await browser?.close();await rm(temporary,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
console.log('[frantic] seeds='+(last-first+1)+' failed='+failed)
process.exitCode=failed?1:0
