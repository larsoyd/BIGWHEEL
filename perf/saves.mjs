// Real bundled UI and save format. Only the disposable test site gets a
// controlled clock, predetermined wheel outcomes and the failure injection.
import {inject,launch} from './transport.mjs'
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {newRun,evaluate} from '../src/run.js'
import {chainPlan} from '../src/chain.js'
const [base,build,out]=process.argv.slice(2)
await mkdir(out,{recursive:true})
const checks={}
for(const name of ['baseline','live','baselineSoft','soft','partial']){
 const original=name.startsWith('baseline'),soft=name.toLowerCase().endsWith('soft')
 const tmp=await mkdtemp(join(tmpdir(),'bw-bonus-')),site=join(tmp,'site')
 let b
 try{
  await cp(original?base:build,site,{recursive:true})
  const freeze=(await readFile('perf/freeze.js','utf8'))
   .replace('  cues\n','  cues,click,snap,settle,get seed(){return seed},draftSeed(){seed=8383},spin(){opening.stop(0,26);click("#spin")}\n')
  // Both builds go on with the same saved run, whose relics never change
  const fresh=JSON.stringify({started:true,state:newRun(),config:{enabled:true,music:true}})
  const failure=name==='partial'?`const copy=WebGL2RenderingContext.prototype.copyTexSubImage2D
   WebGL2RenderingContext.prototype.copyTexSubImage2D=function(...a){
    if(this.canvas.parentNode?.id==='wheel')throw Error('diagnostic copy rejected')
    return copy.apply(this,a)
   }\n`:''
  await inject(site,`localStorage.getItem('BigWheel.Neon.3')??localStorage.setItem('BigWheel.Neon.3',${JSON.stringify(fresh)});`+failure+';'+freeze)
  b=await launch('chromium',tmp,site,{width:1120,height:700,software:process.argv.includes('--software')})
  const {evaluate:ev,page}=b,errors=[]
  b.events.set('Runtime.exceptionThrown',e=>errors.push(e.exceptionDetails.exception?.description||e.exceptionDetails.text))
  await page('Runtime.enable')
  const record=checks[name]={}
  const click=sel=>ev('bench.click('+JSON.stringify(sel)+')')
  const advance=t=>ev('bench.snap('+t+')')
  const shot=async id=>writeFile(join(out,id+'.png'),Buffer.from((await page('Page.captureScreenshot',{format:'png'})).data,'base64'))
  const read=()=>ev('JSON.parse(localStorage.getItem("BigWheel.Neon.3")).state')
  await ev('bench.start()')
  if(soft)for(const sel of ['#settings','[data-action=effects]','[data-action=close]'])await click(sel)
  await ev('bench.spin()')
  record.commit=await read()
  assert.equal(record.commit.windfall.kind,'reroll')
  assert.equal(record.commit.bank,500)
  await advance(5562);await advance(5632)
  if(!original){
   const pose=()=>ev(`(()=>{const c=document.querySelector('#secret canvas');return [c.dataset.model,c.lastPaint,c.toDataURL()]})()`)
   const a=await pose()
   await advance(5900)
   const z=await pose()
   record.icon={id:a[0],a:a[1],b:z[1],moved:a[2]!==z[2]}
   assert.equal(a[0],'38')
   assert.equal(record.icon.moved,name!=='soft')
   if(name==='live')await shot('reroll')
  }else await advance(5900)
  await advance(7400);await advance(11000)
  record.seedBeforeDraft=await ev('bench.seed')
  record.renderer=await ev('JSON.parse(JSON.stringify(document.querySelector("#wheel").dataset))')
  await ev('bench.draftSeed()')
  await ev('window.dispatchEvent(new KeyboardEvent("keydown",{key:"f"}))')
  record.draft=(await read()).choices
  assert.equal(new Set(record.draft).size,3)
  await page('Page.reload',{ignoreCache:true})
  for(let k=0;k<100;k++){
   await new Promise(r=>setTimeout(r,100))
   if(await ev('!!document.querySelector("[data-door=resume]")&&!!window.bench'))break
  }
  await click('[data-door=resume]');await advance(1200)
  record.reloaded=(await read()).choices
  assert.deepEqual(record.reloaded,record.draft)
  if(name==='partial')assert.match(record.renderer.enhancement,/partial: diagnostic copy rejected/)
  assert.equal(record.renderer.renderer,'three')
  if(name==='live'){
   const state={...newRun(),floor:2,rel:['rise','gravity']}
   const plan=chainPlan(evaluate(state,0)),step=plan.steps.find(s=>s.id==='pair1')
   assert.equal(step.artifact,40)
   const saved=JSON.stringify({state,started:true,soft:false,fast:false,config:{enabled:true,music:true}})
   await ev('localStorage.setItem("BigWheel.Neon.3",'+JSON.stringify(saved)+')')
   await page('Page.reload',{ignoreCache:true})
   for(let k=0;k<100;k++){
    await new Promise(r=>setTimeout(r,100))
    if(await ev('!!document.querySelector("[data-door=resume]")&&!!window.bench'))break
   }
   await ev('bench.settle()');await click('[data-door=resume]');await advance(1400)
   await click('#relics');await click('[data-action=artifacts]');await advance(1560)
   assert.equal(await ev('document.querySelector(".artcase .found b").textContent'),'Black Hole')
   await shot('found')
   await click('[data-action=close]')
   await ev('bench.spin()');await advance(4130);await advance(4150)
   // each relic and the artifact come from a strip of their own, cut into cells of 160
   await ev(`window.parts=new Set();const draw=CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage=function(i,...args){
     if(this.canvas.id==='haul'&&args[2]===160)parts.add(i)
     return draw.call(this,i,...args)
    }`)
   await advance(4130+1000*(step.at+step.duration*.63))
   record.fusion=await ev('parts.size')
   await shot('fusion')
   assert.equal(record.fusion,3)
  }
  assert.deepEqual(errors,[])
  console.log(name,record.seedBeforeDraft,record.draft,record.icon,record.fusion||'')
 }finally{
  await b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})
  await writeFile(join(out,'saves.json'),JSON.stringify(checks,null,1))
 }
}
// Versions before dealt runs also noted two running figures of a playstyle beside the last payout
for(const {commit} of Object.values(checks)){
 delete commit.prev.cost;delete commit.prev.mask
 assert.deepEqual(commit,checks.baseline.commit)
}
assert.equal(checks.soft.seedBeforeDraft,checks.baselineSoft.seedBeforeDraft)
// Builds may draw random numbers in another order, but how things move never changes a pack
assert.deepEqual(checks.baselineSoft.draft,checks.baseline.draft)
for(const c of [checks.partial,checks.soft])assert.deepEqual(c.draft,checks.live.draft)
for(const c of [checks.live,checks.partial])assert.equal(c.seedBeforeDraft,checks.baseline.seedBeforeDraft)
console.log('Committed outcomes, presentation randomness, draft and reload agree. Isolated copy failure preserved play.')
