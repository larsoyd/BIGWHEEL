import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {prizeFaces} from '../src/flight.js'
import {stats,frames,identify,traceStats,summary} from './metrics.mjs'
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
