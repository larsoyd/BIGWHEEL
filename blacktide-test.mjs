import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {newRun,earn,resolveSpin,preview,canNudge,cashOut,secured,evaluate,draft,pick,skulls,wrap,
 targetFor,faces,guarantee,rarity,recover,collection} from './src/run.js'
import {treasures,charts,markAt} from './src/blacktide.js'
import {piece,chainPlan,chainCues} from './src/chain.js'
import {isActive,startRun} from './src/session.js'
import {deal} from './src/dealt.js'

const load=s=>recover(JSON.parse(JSON.stringify({state:s})))
const resume=s=>assert.deepEqual(load(s),s)
const casino=['echo','hunt','key','extra','scarab']
const last=()=>({...newRun(0,3),floor:5,rel:[...casino],left:6,nudges:2,total:12130})
let seed=17
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
assert.equal(new Set(collection.map(x=>x[0])).size,45)
assert.equal(new Set(charts.map(x=>x.values.join())).size,6)
let old=last()
delete old.stage
earn(old,0)
assert.deepEqual(load(old),{stage:1,...old})
old.phase='won'
assert.equal(load(old).wins,3)
assert.equal(isActive(load(old),true),true)
assert.equal(load(old).phase,'passage')
resume(load(old))
const carried=load(old)
draft(carried,rng);pick(carried,carried.choices[0])
assert.equal(carried.wins,3)
assert.equal(carried.total,old.total+old.bank)
resume(carried)
// A fortune is a legal score. Only totals that a double can't hold exactly start over.
for(const chips of [1e9,45_619_350_000,Number.MAX_SAFE_INTEGER]){
 const rich={...newRun(chips,2),floor:3,rel:casino.slice(0,3),total:chips-700,bank:700,spins:14}
 assert.equal(load(rich).total,rich.total,'total='+rich.total+' was lost on reload')
 resume(rich)
}
for(const chips of [2**53,1e300,-1,.5])assert.equal(load({...newRun(),floor:1,rel:['echo'],total:chips}).floor,0,'total='+chips+' was accepted')
// Complete through either exit. The passage itself and the boarding draft
// must both be resumable, with no way to bank the sixth floor twice.
for(const early of [true,false]){
 let s=last()
 for(let i=0;i<7;i++){
  do{
   s=resolveSpin(s,0)
   resume(s)
   if(early&&secured(s))cashOut(s)
  }while(s.phase==='ready')
  resume(s)
  assert.equal(s.phase,i===0?'passage':i===6?'won':'clear')
  assert.throws(()=>cashOut(s))
  assert.throws(()=>earn(s,0))
  assert.equal(s.wins,i===6?4:3)
  if(i===6)break
  assert(isActive(s,true))
  const total=s.total+s.bank
  draft(s,rng);resume(s)
  if(!i){
   const hand=[...s.choices]
   assert(s.choices.every(id=>treasures.some(t=>t[0]===id)))
   draft(s,rng)
   assert(s.choices.every(id=>!hand.includes(id)))
   resume(s)
  }
  s=load(s);pick(s,s.choices[0]);resume(s)
  assert.equal(s.stage,2);assert.equal(s.floor,i)
  assert.equal(s.rel.length,6+i);assert.deepEqual(s.rel.slice(0,5),casino)
  assert.equal(s.total,total);assert.equal(s.left,6);assert.equal(s.nudges,2)
  assert.equal(s.bank,s.rel.includes('vip')?150:0)
  assert.equal(s.prev,null);assert.equal(s.turn,0)
 }
 assert(!isActive(s,true));assert.throws(()=>draft(s))
 const next=deal(7),again=startRun(s,next.run,next.choices[0])
 assert.deepEqual([again.stage,again.floor,again.total,again.bank,again.best,again.wins,again.rel.length],[1,0,0,0,s.best,4,0]);assert(isActive(again,true))
}
const sea=floor=>({...last(),stage:2,floor,rel:[...casino,...treasures.slice(0,floor+1).map(x=>x[0])]})
const clips=JSON.parse(read('art/chain.json'))
const fired=new Set()
for(const [floor,chart] of charts.entries()){
 const s=sea(floor)
 assert(targetFor(s)>(charts[floor-1]?.goal??3250))
 assert.equal(faces(s).length,16)
 const marks=chart.cannon.concat(chart.cache,chart.saber)
 assert.equal(new Set(marks).size,marks.length)
 assert(!marks.some(i=>skulls(s).includes(i)))
 for(const overtime of [false,true])for(let idx=0;idx<16;idx++){
  const t={...s,idx,bank:overtime?targetFor(s):0}
  const reef=skulls(t)
  assert.equal(reef.length,chart.n+(overtime?2:0))
  assert(!reef.includes(0))
  for(const i of reef)assert(!reef.includes(wrap(i+1)))
  for(let i=0;i<16;i++){
   const next=resolveSpin(t,i,false,255)
   assert.equal(!!next.prev.skull,reef.includes(i))
   resume(next)
   if(next.prev.skull)assert.equal(next.phase,'escape')
   else assert.equal(next.prev.n,chart.values[i])
   if(canNudge(next))for(const dir of [-1,1]){
    const p=preview(next,dir)
    if(p.valid){
     const moved=resolveSpin(next,p.i,true)
     assert.equal(moved.bank,p.bank)
     resume(moved)
    }else assert.throws(()=>resolveSpin(next,p.i,true))
   }
  }
 }
 for(let i=0;i<16;i++)for(let boost=0;boost<3;boost++)for(const [id] of treasures){
  const r=evaluate({...s,rel:[id],turn:1,left:1,boost,last:0},i,true)
  const plan=chainPlan(r)
  if(plan.length)assert.equal(plan.steps.at(-1).total,r.points)
  for(const step of plan.steps)fired.add(step.id)
  for(const cue of chainCues(plan))assert(clips[cue.sample])
 }
 for(const i of marks)assert(markAt(chart,i))
 if(floor===5)continue
 for(let j=0;j<240;j++){
  const t={...s,phase:'clear',bank:targetFor(s)*(1+j%3),reroll:4}
  for(let pass=0;pass<5;pass++){
   const before=t.choices
   draft(t,rng)
   assert.equal(new Set(t.choices).size,3)
   assert(!t.choices.some(id=>before.includes(id)||t.rel.includes(id)))
   assert(Math.max(...t.choices.map(rarity))>=guarantee(t))
  }
 }
}
for(const id of [...treasures.map(x=>x[0]),'cache','cannon','saber'])assert(fired.has(id),id)
const sample=floor=>({...sea(floor),rel:[]})
assert.equal(evaluate(sample(0),1).bonus,250)
assert.equal(evaluate(sample(1),8).base,850)
assert.equal(evaluate(sample(2),1).mult,4)
assert.equal(evaluate({...sample(2),boost:2},1).mult,1)
assert.equal(evaluate(sample(4),3).base,75)
assert.equal(evaluate({...sample(4),idx:2,bank:12000},3).base,25)
const bad=sea(0);bad.stage=3
assert.equal(load(bad).floor,0);assert.equal(load(bad).stage,1)
const art=JSON.parse(read('art/treasures.json'))
assert.deepEqual(art.names,treasures.map(t=>t[1]))
assert.deepEqual(art.pal,JSON.parse(read('art/rig.json')).pal)
const data=read('art/treasures.bin')
let offset=0
for(const [id,name,n,len,poses] of art.meshes){
 assert.equal(poses.length,48)
 assert(poses.every(m=>m.length===16&&m.every(Number.isFinite)))
 assert.notDeepEqual(poses[0],poses[17],name)
 assert.equal(piece(treasures[id][0]),45+id)
 for(let j=0;j<n;j++)assert(data.readUInt16LE(offset+j*14+12)<art.pal.length)
 offset+=n*14
 for(let j=0;j<len;j++)assert(data.readUInt16LE(offset+j*2)<n)
 offset+=len*2
}
assert.equal(offset,data.length)
for(let j=0;j<9;j++)assert.equal(read('art/treasure0'+j+'.webp').toString('ascii',8,12),'WEBP')
console.log('Both crossings, all six pirate dials, rescues, 6,000 loot drafts, nine rigs, final win and reset passed.')

import {practiceRun} from './src/session.js'
for(let i=0;i<6;i++){
 const trial=practiceRun(i)
 resume(trial)
 assert.equal(trial.stage,2)
 assert.equal(trial.floor,i)
 assert.equal(trial.left,6)
 assert.equal(trial.nudges,2)
 assert.equal(trial.rel.length,i+6)
 const again=practiceRun(i)
 trial.rel.pop()
 assert.equal(again.rel.length,i+6)
}
assert.throws(()=>practiceRun(6))
assert.throws(()=>practiceRun(-1))

const crest=read('art/corsair.bin')
const count=crest.readUInt32LE(0),indexCount=crest.readUInt32LE(4)
assert(count>1000&&count<65536&&indexCount%3===0)
assert.equal(crest.length,8+14*count+2*indexCount)
for(let i=0;i<indexCount;i++)assert(crest.readUInt16LE(8+14*count+i*2)<count)
const captain=JSON.parse(read('art/captain.json'))
const ivory=read('art/captain.bin')
assert.equal(captain.meshes.length,5)
assert.deepEqual(captain.pal,art.pal)
let at=0
for(const [id,name,n,len] of captain.meshes){
 assert.equal(name,captain.names[id])
 assert(n>0&&len>0&&len%3===0)
 for(let j=0;j<n;j++)assert(ivory.readUInt16LE(at+j*14+12)<art.pal.length)
 at+=14*n
 for(let j=0;j<len;j++)assert(ivory.readUInt16LE(at+2*j)<n)
 at+=2*len
}
assert.equal(at,ivory.length)
for(const id of ['captain','corsair','inlay','blacktide','kraken']){
 assert.equal(read('art/'+id+'.webp').toString('ascii',8,12),'WEBP')
}
console.log('All six debug starts, pirate crest, 3D captain and suit meshes passed.')

// Every imported mesh uses the same vertex layout. Offsets are shared by
// both the offline edition and the desktop bundle.
const harbour=read('art/anchorage.bin')
const models=JSON.parse(read('art/anchorage.json'))
let cursor=0
for(const [name,[vertices,indices]] of Object.entries(models)){
 assert(vertices>0&&vertices<65536&&indices>0&&indices%3===0,name)
 for(let i=0;i<vertices;i++){
  const off=cursor+i*14
  assert(harbour[off+12]<=8&&harbour[off+13]>=64,name)
 }
 cursor+=vertices*14
 for(let i=0;i<indices;i++)assert(harbour.readUInt16LE(cursor+2*i)<vertices,name)
 cursor+=indices*2
}
assert.equal(cursor,harbour.length)
for(const name of ['Ship_Large','Enemy_Tentacle','Prop_Chest_Gold','tower-complete-large'])assert(name in models)
const foley=JSON.parse(read('art/boarding.json'))
const sounds=['landfall','hoist','helm','broadside','cache','draw','saber','danger','wreck','kraken','eight','watch']
assert.deepEqual(Object.keys(foley),sounds)
let end=0
for(const [start,duration] of Object.values(foley)){
 assert(start>=end+.05&&duration>.2&&duration<=4)
 end=start+duration
}
assert(read('art/boarding.mp3').length>=end*192000/8)
console.log('Harbour geometry, material flags and 12 pirate audio cues passed.')
