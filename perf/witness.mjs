// Plays a new run up to its first relics, reloads the page and compares what the player sees
import assert from 'node:assert/strict'
import {cp,mkdir,mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {inject,launch} from './transport.mjs'
const [build,engine='chromium',out,...flags]=process.argv.slice(2)
if(!out)throw Error('Usage: node perf/witness.mjs SITE_FOLDER chromium|electron OUT_FOLDER [--size=1920x1080] [--software]')
const [width,height]=(flags.find(f=>f.startsWith('--size='))?.slice(7)??'1920x1080').split('x').map(Number)
await mkdir(out,{recursive:true})
const tmp=await mkdtemp(join(tmpdir(),'bw-witness-')),site=join(tmp,'content'),pause=ms=>new Promise(done=>setTimeout(done,ms))
let b
try{
 await cp(build,site,{recursive:true})
 await inject(site,`bench={errors:[],blank:0};addEventListener('error',e=>bench.errors.push(e.message))
  new ResizeObserver(()=>{for(const c of document.querySelectorAll('.table canvas[data-model]'))if(c.lastPaint===undefined&&c.checkVisibility({opacityProperty:true,visibilityProperty:true}))bench.blank++}).observe(document.documentElement)`)
 b=await launch(engine,tmp,site,{width,height,software:flags.includes('--software')})
 const {evaluate,page}=b
 const until=async(test,ms=20000)=>{for(const end=Date.now()+ms;Date.now()<end;await pause(40))if(await evaluate('!!('+test+')').catch(()=>false))return;throw Error('never came: '+test+' phase='+(await state()).phase)}
 const state=()=>evaluate('JSON.parse(localStorage.getItem("BigWheel.Neon.3")??"{}").state??{}')
 const click=async at=>{await until(`document.querySelector('${at}')?.offsetParent`);await evaluate(`document.querySelector('${at}').click()`)}
 const shot=async name=>writeFile(join(out,engine+'-'+name+'.png'),Buffer.from((await page('Page.captureScreenshot',{format:'png'})).data,'base64'))
 // reduced effects hold every model in one pose, so that two pictures can be the same
 const seen=at=>evaluate(`[...document.querySelectorAll('${at}')].map(n=>({name:(n.querySelector('.name,h3,b')??n).textContent.trim(),art:[...n.querySelectorAll('canvas[data-model]')].slice(0,1).map(c=>[c.dataset.model,c.toDataURL()])[0]}))`)
 const bag=async()=>{await click('#relics');await until("document.querySelector('#sheet .tile canvas')?.lastPaint!==undefined");await pause(700);const told=await seen('#sheet .tile');return told}
 await until("performance.getEntriesByName('ready').length",60000)
 await evaluate('opening.begin()')
 await until("document.querySelector('#spin:enabled')")
 const packs=[]
 for(let floors=0,moves=0;floors<2;){
  if(++moves>40)throw Error('no way through the floor')
  await until("[...document.querySelectorAll('#spin:enabled,#cash:enabled')].some(n=>n.offsetParent)||document.querySelector('.table .hand.still')?.offsetParent")
  if(await evaluate("!!document.querySelector('.table .hand.still')?.offsetParent")){
   const {choices}=await state()
   packs.push({choices,cards:await seen('.table .face')});await shot('pack'+(floors+1))
   await click('.table .face:enabled');
   floors++;await pause(1500);continue
  }
  if(await evaluate("document.querySelector('#cash')?.offsetParent&&!document.querySelector('#cash').disabled"))await click('#cash')
  else{await evaluate('opening.stop(0)');await click('#spin')}
  await pause(1200)
 }
 await until("document.querySelector('#spin:enabled')")
 await click('#settings');await click('[data-action=effects]');await click('[data-action=close]');await pause(600)
 const before=await state(),old=await bag();await shot('bag')
 await page('Page.reload',{ignoreCache:true});await pause(800)
 await until("performance.getEntriesByName('ready').length",60000)
 await click('[data-door=resume]');await until("document.querySelector('#spin:enabled')")
 const after=await state(),now=await bag();await shot('bag-again')
 assert.equal(before.rules,4);assert.deepEqual(after.run,before.run)
 assert.equal(old.length,3,'a playstyle and two relics');assert.deepEqual(now.map(n=>n.name),old.map(n=>n.name))
 for(const [i,{art:[model,picture]}] of now.entries()){assert(+model>=1000,'model='+model);assert.equal(picture,old[i].art[1],now[i].name+' looks different after the reload')}
 assert.equal(new Set(now.map(n=>n.art[1])).size,3)
 const lab=await evaluate('bench');assert.deepEqual(lab,{errors:[],blank:0})
 console.log('[witness] ok engine='+engine+' size='+width+'x'+height+' packs='+packs.map(p=>p.cards.map(c=>c.name.replace(/\s+/g,' ').slice(0,60)).join('|')).join(' ; ')+' bag='+now.map(n=>n.name.slice(0,40)).join('|'))
}catch(e){
 await b?.page('Page.captureScreenshot',{format:'png'}).then(({data})=>writeFile(join(out,engine+'-stuck.png'),Buffer.from(data,'base64'))).catch(()=>{})
 console.log('[witness] FAILED engine='+engine+' '+e.message.slice(0,500));process.exitCode=1
}
finally{await b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
