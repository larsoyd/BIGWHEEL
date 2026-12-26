import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {prizeFaces} from '../src/flight.js'
import {stats,frames,identify,traceStats,summary,alike} from './metrics.mjs'
import {example,chainPlan,activeSteps} from '../src/chain.js'
import {tally,readout} from '../src/tally.js'
import {milestones,announce} from '../src/milestones.js'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'

const features={'2d_canvas':'enabled',webgl:'enabled',rasterization:'enabled',gpu_compositing:'enabled'}
const probe=(renderer,mode='three',flags=features)=>identify({
 gpu:{featureStatus:flags},opt:{},meta:{renderer:mode,gl:Array.from({length:5},()=>({renderer,attributes:{powerPreference:'high-performance'}}))}
})
for(const r of ['SwiftShader','llvmpipe','lavapipe','Microsoft Basic Render Driver']){
 assert.match(probe(r).classification,/software/)
 assert(!probe(r).targetGPU)
}
for(const r of ['Mesa Intel(R) UHD Graphics','AMD Radeon(TM) Graphics (radeonsi, raphael)','AMD Radeon 780M']){
 assert.equal(probe(r).classification,'integrated')
}
assert(!probe('RTX 4070','blender').targetGPU)
assert(!probe('RTX 4070','three',{...features,'2d_canvas':'disabled_software'}).targetGPU)
assert(probe('ANGLE (NVIDIA, NVIDIA GeForce RTX 4070)').targetGPU)
assert.deepEqual(stats([]),{n:0})
assert.deepEqual(stats([2,4,1,3]),{n:4,mean:2.5,p50:2,p95:4,p99:4,worst:4})
assert.equal(frames([5.56,11.11,16.67].map(dt=>({dt,gpu:[]})),180).estimatedMissed,3)
const parsed=traceStats({traceEvents:[
 {name:'DisplayScheduler::BeginFrame',args:{args:{interval_us:5556}}},
 {name:'RasterTask',dur:1200,tdur:230},{name:'DroppedFrame'},
 {name:'AnimationFrame::Presentation',ts:6400},{name:'AnimationFrame::Presentation',ts:8400}
]})
assert.equal(parsed.droppedFrameEvents,1);assert.equal(parsed.presentationMs.p50,2)
assert.equal(parsed.events.RasterTask.threadCpuMs,.23)
assert(Math.abs(parsed.hz-180)<.1)
const plan=chainPlan(example())
for(let i=0;i<180*(plan.length+1);i++){
 const t=i/180
 const oracle=plan.steps.flatMap((step,i)=>{
  const progress=(t-step.at)/step.duration
  return progress>=0&&progress<1.17?[{step,i,progress}]:[]
 })
 assert.deepEqual(activeSteps(plan,t),oracle)
}
for(const amount of [100,500,3200]){
 const counter=tally(amount)
 const a={marks:milestones(100,500,counter)}
 const events=[]
 let unlocked=false,bank=100
 for(let f=0;f<=Math.ceil((counter.end+1)/.00555555);f++){
  const t=f/180,r=readout(counter,t)
  if(!unlocked&&r.index){unlocked=true;assert(t>=counter.arrive&&t<counter.arrive+1/180)}
  assert(100+r.value>=bank)
  bank=100+r.value
  announce(a,t,t,({kind})=>{assert(bank>=500);events.push(kind)})
 }
 assert.equal(bank,100+amount)
 assert.deepEqual(events,amount===100?[]:['clear','over'])
}

// An isolated Settings frame must not count as a 100 ms Supernova hitch.
// Feed the file reader a minimal cycle and verify the rendering-path guards.
const folder=await mkdtemp(path.join(tmpdir(),'bw-summary-'))
try{
 const meta={viewport:[3440,1440],dpr:1,renderer:'three',stems:5,gl:Array.from({length:5},()=>({
  renderer:'NVIDIA RTX 4070',size:[2,2],attributes:{powerPreference:'high-performance',antialias:true}
 }))}
 const info={gpu:{featureStatus:features},opt:{},meta}
 assert(identify(info).targetGPU)
 meta.gl[0].renderer='AMD Radeon(TM) Graphics (Raphael)'
 assert(!identify(info).targetGPU)
 meta.gl[0].renderer=meta.gl[1].renderer
 const cycle={meta,overlap:true,inputs:[],audio:[{state:'running',lead:4,ms:.1}],before:{},after:{},
  rows:['idle','idle','supernova','supernova','chain','chain'].map((phase,n)=>({
   phase,n,award:'',js:1,gpu:[],dt:n===0?null:n%2?5.5:100
  }))}
 const save=(k,r)=>writeFile(path.join(folder,'engine-'+k+'.json'),JSON.stringify(r))
 await save('info',info);await save('cold',{...cycle,i:0});await save('warm-1',{...cycle,i:1})
 const x=await summary(folder,'engine')
 assert.equal(x.cold.frameMs.worst,5.5)
 assert.equal(x.warm.menuSpanMs.n,2)
 assert.equal(x.warm.phases.supernova.frameMs.n,1)
 assert.equal(x.untracedWarm.phases.chain.occurrences,1)
 assert.equal(x.warm.audio.noLead,0)
 assert.equal(x.warm.webglElapsedMs.n,0)
 const first=/first start/
 assert(!x.issues.some(s=>first.test(s)))
 await save('info',{...info,programs:'kept'})
 const kept=await summary(folder,'engine')
 assert.equal(kept.programs,'kept');assert(!kept.issues.some(s=>first.test(s)))
 await save('info',{...info,programs:'none'})
 const none=await summary(folder,'engine')
 assert.equal(none.programs,'none');assert(none.issues.some(s=>first.test(s)))
 assert.throws(()=>alike(kept,none),/shader programs/);alike(kept,kept)
}finally{await rm(folder,{recursive:true,force:true})}
// A value can return after other payouts. Cache only the fixed digit pass.
let draws=0
globalThis.document={createElement:()=>createCanvas(1,1)}
try{
 const stamp=prizeFaces(createCanvas(100,100),{})
 const layer=(ctx,sequence,t,suit,type)=>{
  assert(type);assert.equal(t,1.3);assert(sequence.length>1)
  draws++;ctx.fillRect(-.2,-.2,.4,.4)
 }
 const face=(value,suit=0,ratio=1)=>stamp({value,suit},layer,ratio)
 const a=face('+12'),b=face('+21')
 face('+32');face('+43')
 assert.equal(face('+12',2),a)
 assert.equal(draws,4)
 assert.equal(face('+54'),b)
 assert.equal(face('+12',1,.75),a)
 assert.equal(draws,6)
 const surfaces=new Set()
 for(let i=100;i<120;i++)surfaces.add(face('+'+i))
 assert.equal(surfaces.size,4)
}finally{delete globalThis.document}
console.log('Renderer guard, cadence, trace units, summary, mesh cache and 180 Hz timeline checks passed')

// The two hidden layers must submit no commands after the initial clear.
// Compare the first frame back with an uninterrupted burst, then let it expire.
{
 const width=390,height=480,random=Math.random
 Object.assign(globalThis,{innerWidth:width,innerHeight:height,addEventListener:()=>{}})
 const wheel={dataset:{renderer:'three'},getBoundingClientRect:()=>({width:325,height:325,top:40})}
 async function run(hidden){
  let seed=71,calls=0
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32)
  const {makeFX}=await import('../src/fx.js?covered='+hidden)
  const layers={'#wheel':wheel}
  for(const key of ['#effects','#skyFX']){
   const layer=layers[key]=createCanvas(width,height),ctx=layer.getContext('2d')
   for(const fn of ['clearRect','drawImage','fillRect','stroke']){
    const original=ctx[fn].bind(ctx)
    ctx[fn]=(...args)=>{calls++;original(...args)}
   }
  }
  globalThis.document={createElement:()=>createCanvas(1,1),querySelector:key=>layers[key]}
  const fx=makeFX()
  fx.burst(0,4,false)
  const frames=[]
  for(let i=0;i<=130;i++){
   const covered=hidden&&i!==0&&i!==23&&i!==130
   calls=0
   fx.paint(i/60,1/60,.25,.5,false,covered)
   if(covered&&i!==1&&i!==24)assert.equal(calls,0)
   if(i===23||i===130)for(const id of ['#skyFX','#effects'])frames.push(Buffer.from(layers[id].data()))
  }
  return frames
 }
 try{assert.deepEqual(await run(true),await run(false))}
 finally{
  Math.random=random
  for(const k of ['document','innerWidth','innerHeight','addEventListener'])delete globalThis[k]
 }
}
console.log('Covered effects stay idle and return with the original particle positions')

// Full-screen flares are for gold reveals. Check when the deal can be
// claimed in normal, preview, boarding and reduced-motion modes.
{
 const {openPack}=await import('../src/pack.js')
 const {frame:look}=await import('../src/flow.js')
 const {dealPlan}=await import('../src/deal.js')
 const noop=()=>{}
 let began=performance.now()
 function testDeal(hand,{soft=false,preview=false,early=false}={}){
  const plan=dealPlan(hand,false,soft)
  let time=0,reads=0,clears=0,done=0
  const from=began+=1e5;look(from)
  const art={getBoundingClientRect(){reads++;return {left:20,top:10,width:68,height:68}}},turned=[]
  const buttons=hand.map(()=>({disabled:true,focus:noop,removeAttribute:noop}))
  const slots=buttons.map(button=>({
   classList:{add:noop},style:{setProperty:noop,removeProperty:noop},firstElementChild:{style:{}},
   querySelector:s=>s==='.art'?art:button
  }))
  const board={children:slots,classList:{add:noop}}
  const root={querySelector:s=>s==='.hand'?board:s==='.dealhint'?{parentElement:{children:[]}}:null}
  const veil=createCanvas(1,1),ctx=veil.getContext('2d')
  ctx.clearRect=()=>{clears++}
  Object.assign(globalThis,{innerWidth:300,innerHeight:160,devicePixelRatio:1,document:{getElementById:()=>veil}})
  const pack=openPack(root,hand,{start:()=>({deal:()=>0})},{soft,preview,early,turned:id=>turned.push(id),done:()=>done++})
  for(let frame=1;time<plan.unlock+.7;frame++){
   time=frame/30;look(from+1000*time)
   assert.equal(pack.ready,time>=plan.unlock);assert.equal(done,+pack.ready)
   for(const card of plan.cards){
    const open=early&&time>=card.stop
    assert.equal(buttons[card.i].disabled,preview||(!pack.ready&&!open))
   }
   assert(frame<360)
  }
  assert(veil.hidden&&pack.ready);assert.deepEqual(turned,hand)
  if(soft||plan.cards.every(c=>!c.gold)){
   assert.equal(reads,0);assert.equal(clears,0);assert.equal(veil.width,1)
  }else assert(clears>0&&clears<=reads)
 }
 try{
  testDeal(['cherry','elixir','extra'])
  testDeal(['cherry','elixir','scarab'],{preview:true})
  testDeal(['moon','oracle','scarab'],{soft:true})
  testDeal(['coin','gun','anchor'],{early:true})
  testDeal(['cherry','scarab'])
  testDeal(['cherry','elixir','extra','scarab'],{early:true})
 }finally{
  for(const k of ['document','innerWidth','innerHeight','devicePixelRatio'])delete globalThis[k]
 }
}
console.log('Card unlock timing and gold-only full-screen draws passed')
