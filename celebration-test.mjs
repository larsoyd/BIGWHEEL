import assert from 'node:assert/strict'
import {newRun,resolveSpin,recover,draft} from './src/run.js'
import {example,chainPlan} from './src/chain.js'
import {tally} from './src/tally.js'
import {cascade} from './src/cascade.js'
import {awardCues} from './src/awardCues.js'

const timeline=(amount,i=0,loss=false,chain=[])=>{
 const events=[],cue=awardCues((...a)=>events.push(a),i,tally(amount),chain,loss)
 cue(.001);cue(.02);cue(.19);cue(.97);cue(4);cue(4)
 return events.map(e=>e[0])
}
assert.deepEqual(timeline(100,2),['wedge'])
assert.deepEqual(timeline(500),['gold'])
assert.deepEqual(timeline(3200,0,false,[]),['gather','nova'])
assert.deepEqual(timeline(2500,2),['gather','nova'])
assert.deepEqual(timeline(2499,3),['wedge'])
assert.deepEqual(timeline(500,0,true),[])
const steps=chainPlan(example()).steps
assert.deepEqual(timeline(900,1,false,steps),[...steps.map(()=>'step'),'final'])
assert.deepEqual(timeline(3000,0,true,steps),[])

const outcomes=[]
for(const hz of [60,120,180]){
 let contacts=0,flips=0,peak=0,last
 const sim=cascade((x,y)=>{assert.ok(Number.isFinite(x+y)&&Math.abs(x)<3.7&&Math.abs(y)<4);contacts++})
 sim.launch(18,321)
 const xx=[]
 for(let i=0;i<hz*2;i++){
  const dt=1/hz
  sim.tick(dt)
  peak=Math.max(peak,sim.count)
  if(sim.count){
   const {position,velocity}=sim.chips[0]
   if(last*velocity.x<0)flips++
   last=velocity.x
   for(let j=0;j<sim.count;j++)assert.ok(Math.abs(sim.chips[j].position.x)<352,'escaped rail')
   if((i+1)%(hz/10)===0)xx.push([position.x,position.y])
  }
 }
 assert.equal(peak,18);assert.ok(flips&&contacts)
 assert.equal(sim.count,0)
 const stopped=sim.steps
 sim.tick(8);assert.equal(sim.steps,stopped)
 sim.launch(14,12);sim.tick(7);assert.ok(sim.steps-stopped<=5)
 sim.clear();assert.equal(sim.count,0);sim.dispose()
 outcomes.push(xx)
 console.log(hz,'Hz',contacts,'glint cues',flips,'rebounds on chip 1')
}
assert.deepEqual(outcomes[1],outcomes[0]);assert.deepEqual(outcomes[2],outcomes[0])
const sim=cascade(()=>{})
for(let pass=0;pass<100;pass++){
 sim.launch(18,pass)
 for(let i=0;i<121;i++)sim.tick(1/60)
 assert.equal(sim.count,0)
 assert.equal(sim.engine.world.bodies.filter(b=>!b.isStatic).length,0)
 assert.equal(sim.engine.events.collisionStart.length,1)
 assert.equal(sim.engine.pairs.list.length,0)
}
sim.dispose();assert.ok(!sim.engine.events.collisionStart?.length)
const rng=()=>{let s=772;return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/2**32)}
for(let style=0;style<4;style++){
 const a={...newRun(),style},b=resolveSpin(a,0,false,255)
 const c=recover(JSON.parse(JSON.stringify({state:b})))
 assert.deepEqual(c,b)
 for(const x of [b,c]){x.phase='clear';draft(x,rng())}
 assert.deepEqual(c,b)
}
console.log('Cue boundaries, fixed steps, replay and 100 clean cascades passed')

// Check for stale registrations and simulate the full burst, contacts and
// both Quarks batches without a browser. GPU checks live in perf/celebration.
import {Group,Scene} from 'three'
import {sparks} from './src/sparks.js'
import {chipView} from './src/chipView.js'
const scene=new Scene(),root=new Group()
scene.add(root)
const q=sparks(scene,root),view=chipView(root)
let flashes=0,maxDots=0,maxChips=0
const world=cascade((x,y)=>{
 const before=q.count
 q.contact(x,y)
 if(q.count>before)flashes++
})
const batches=q.batch.batches.map(b=>b.geometry)
let t=0
for(let n=0;n<100;n++){
 const hz=[60,120,180][n%3]
 for(let i=0;i<20;i++){
  q.tick(1/hz,t+=.08,.86,n%4,3)
  assert.ok(q.count>0)
 }
 assert.ok(batches[1].drawRange.count>0)
 q.cue('gather');q.cue('nova');world.launch(18,n)
 for(let i=0;i<hz*2.2;i++){
  world.tick(1/hz);view.draw(world)
  if(q.count)q.tick(1/hz,t,0,-1,0)
  maxDots=Math.max(maxDots,q.count);maxChips=Math.max(maxChips,world.count)
 }
 assert.equal(q.count,0);assert.equal(view.mesh.visible,false);assert.equal(q.batch.visible,false)
 assert.equal(q.batch.systemToBatchIndex.size,2)
 assert.equal(q.batch.batches.length,2)
 batches.forEach((b,i)=>assert.equal(b,q.batch.batches[i].geometry))
 q.reset();world.clear()
}
assert.ok(flashes>0&&maxDots<192&&maxChips===18)
q.dispose();world.dispose();view.dispose()
assert.equal(root.children.length,0);assert.equal(scene.children.length,1)
assert.equal(q.batch.systemToBatchIndex.size,0)
console.log('100 combined cleanups',{maxDots,maxChips,flashes})

import {readFileSync} from 'node:fs'
import {fusions} from './src/run.js'
const art=JSON.parse(readFileSync('art/artifacts.json'))
const rig=JSON.parse(readFileSync('art/rig.json'))
assert.deepEqual(rig.pal,art.pal)
assert.deepEqual(art.names,['Nudge','Spin','Reroll',...fusions.map(x=>x[2])])
const crew=art.names.indexOf('Skeleton Crew')
const crewParts=art.meshes.filter(([id])=>id===crew)
assert(crewParts.some(([,name])=>name==='Captain relief'))
assert(crewParts.some(([,name])=>name==='Eight spoke helm'))
assert.deepEqual(rig.meshes.filter(([id])=>id===rig.names.indexOf('Skeleton Key')).map(m=>m[1]),['Skeleton Key'])
const vertices=readFileSync('art/artifacts.bin')
let pos=0
for(const [id,name,n,len,poses] of art.meshes){
 assert.equal(poses.length,48)
 assert.ok(poses.every(m=>m.length===16&&m.every(Number.isFinite)))
 assert.notDeepEqual(poses[1],poses[17],name)
 for(let i=0;i<n;i++)assert.ok(vertices.readUInt16LE(pos+i*14+12)<art.pal.length)
 pos+=n*14
 for(let i=0;i<len;i++)assert.ok(vertices.readUInt16LE(pos+i*2)<n)
 pos+=len*2
}
assert.equal(pos,vertices.length)
assert.equal(new Set(art.meshes.map(m=>m[0])).size,9)
for(let i=0;i<9;i++)assert.equal(readFileSync('art/artifact0'+i+'.webp').toString('ascii',8,12),'WEBP')
console.log('Nine artifacts, all poses, palettes, mesh indexes and offline sheets passed.')
