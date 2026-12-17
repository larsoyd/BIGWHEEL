// Fixed inputs and pixels, separate from the live Chromium/Electron timing runs.
// Run with the same harness against either source tree. No reading pixels during play.
import {createCanvas,GlobalFonts,loadImage} from '@napi-rs/canvas'
import {createHash} from 'node:crypto'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const [dest='perf-results/parity',original,source='src']=process.argv.slice(2)
await mkdir(dest,{recursive:true})
const src=name=>import(pathToFileURL(path.resolve(source,name+'.js')))
let seed=773
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {makeFX}=await src('fx'),{drawGlobe}=await src('globeFx'),{drawSurge,punch}=await src('surge')
const {drawChain}=await src('chainFx'),{chainPlan,example}=await src('chain')
const {stampPrize,warmCoins,drawFlight}=await src('flight')
const {tally,readout}=await src('tally'),{payoutCues}=await src('payoutSound')
const {newRun,resolveSpin}=await src('run')
const {milestones}=await src('milestones')
GlobalFonts.registerFromPath('art/Anton.ttf','Head')
GlobalFonts.registerFromPath('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff','Tall')
const w=1600,h=900,body=createCanvas(w,h),c=body.getContext('2d')
const bg=createCanvas(w,h),fg=createCanvas(w,h),globe=createCanvas(1000,1000),stamp=createCanvas(768,768)
const wheel={getBoundingClientRect:()=>({top:-9,width:792,height:792}),dataset:{renderer:'three'}}
Object.assign(globalThis,{innerWidth:w,innerHeight:h,addEventListener:()=>{},document:{createElement:()=>createCanvas(100,100),querySelector:key=>({'#skyFX':bg,'#effects':fg,'#wheel':wheel}[key])}})
const chart=await Promise.all(Array.from({length:36},(_,i)=>loadImage('art/relic'+String(i).padStart(2,'0')+'.webp')))
const file=name=>loadImage('art/'+name+'.webp')
const assets={orbs:await file('globes'),numerals:await file('numeric'),charms:[10,11,12,8].map(i=>chart[i])}
const origin={x:800,y:396,r:648/3.35},panel={x:215,y:275}
const fx=makeFX(),calls={},shots={},paths={},audit={shots,paths,game:[],sound:[],particles:[]}
function track(ctx,key){
 for(const prop of ['fillRect','drawImage','stroke','save','createLinearGradient','createRadialGradient','fill','fillText','rotate','translate','scale','setTransform']){
  const fn=ctx[prop]
  ctx[prop]=function(...args){
   // Count confetti by the actual particle primitives. A diamond lamp
   // glint also uses fillRect, and the 48 light sprites are not coins.
   if(key==='confetti'&&((prop==='fillRect'&&args[2]===.92&&args[3]===1.5)||
      (prop==='drawImage'&&args[3]===3&&args[4]===3)))calls.tokens=(calls.tokens||0)+1
   const id=key+'.'+prop
   calls[id]=(calls[id]||0)+1
   return fn.apply(ctx,args)
  }
 }
}
track(c,'surface');track(fg.getContext('2d'),'confetti');track(bg.getContext('2d'),'beams');track(globe.getContext('2d'),'globe')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const digest=canvas=>hash(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data)
let game=newRun()
for(const i of [2,0,2]){
 const old=game.bank
 game=resolveSpin(game,i,false,255)
 const plan=tally(game.bank-old)
 audit.game.push({plan,marks:milestones(old,500,plan),state:game})
}
assert.equal(game.bank,700)
const before=k=>calls[k]||0
const delta=k=>{const base=before(k);return ()=>before(k)-base}
warmCoins(chart[1],1,fn=>fn())
for(const [id,n,suit] of [['ordinary',100,1],['jackpot',500,3],['supernova',3200,0]]){
 const plan=tally(n)
 const result={suit,value:'+'+n,headline:id==='supernova'?'Supernova!':id==='jackpot'?'Jackpot!':'Chips!',sub:n+' × 1',noDigits:true}
 const effect={kind:'royal',style:1,icons:[8,1],tag:'Gold star',plan}
 stampPrize(stamp.getContext('2d'),assets,result)
 audit.sound.push(payoutCues(plan,chainPlan({}),{kind:n>=500?'royal':'',big:n>=500,jackpot:n>=500,choir:true}))
 for(const age of [.12,.42,.865,1.21,1.66,1.98]){
  c.clearRect(0,0,w,h)
  const t=(plan.hold+.77*plan.flight)*age/2.05
  const ctr=readout(plan,t)
  const dots=delta('surface.fillRect'),strokes=delta('surface.stroke')
  drawSurge(c,chart,{...effect,charge:ctr},age,w,h)
  const sparks=dots()-2
  if(age===1.21)assert.equal(sparks,252)
  paths[id+age]=[sparks,strokes(),punch(age,'royal')]
  shots[id+'-fire-'+age]=digest(body)
  drawGlobe(globe.getContext('2d'),assets,result,age,null)
  shots[id+'-globe-'+age]=digest(globe)
  drawFlight(c,stamp,chart[1],origin,panel,plan,ctr)
  shots[id+'-flight-'+age]=digest(body)
 }
 for(const time of [plan.hold+.1,plan.arrive,plan.end-.14,plan.end+.1]){
  c.clearRect(0,0,w,h)
  drawFlight(c,stamp,chart[1],origin,panel,plan,readout(plan,time))
  shots[id+'-coins-'+time]=digest(body)
 }
}
const chain=chainPlan(example())
audit.sound.push(payoutCues(tally(example().points),chain,{kind:'royal',big:true,choir:true}))
for(const t of [.09,.35,.72,1.32,1.87,2.1]){
 c.clearRect(0,0,w,h)
 drawChain(c,chart,origin,chain,t,false,[{x:58,y:520},{x:169,y:520},{x:222,y:520}])
 shots['chain-'+t]=digest(body)
}
for(let i=0;i<165;i++){
 if(i===0||i===33||i===146)fx.burst(i/60,4,false)
 const emitted=delta('tokens')
 fx.paint(i/60,1/60,.36,.19,false)
 audit.particles.push(emitted())
 if([0,21,34,76,108,149,164].includes(i)){
  shots['flash-'+i]=digest(fg);shots['lights-'+i]=digest(bg)
 }
}
assert.equal(audit.particles[0],172);assert.equal(audit.particles[33],344)
await writeFile(path.join(dest,'counts.json'),JSON.stringify(calls,null,2))
await writeFile(path.join(dest,'audit.json'),JSON.stringify(audit))
console.log(Object.keys(shots).length,'frames checked;',Math.max(...audit.particles),'simultaneous particles')
if(original){
 const expected=JSON.parse(await readFile(path.join(original,'audit.json')))
 const changes=Object.keys(shots).filter(k=>expected.shots[k]!==shots[k])
 console.log('Changed frames:',changes)
 assert.deepEqual(JSON.parse(JSON.stringify(audit)),expected)
}
