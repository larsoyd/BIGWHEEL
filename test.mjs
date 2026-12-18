import './session-test.mjs'
import './tempo-test.mjs'
import './desktop/runtime-test.mjs'
import './windfall-test.mjs'
import './digit-test.mjs'
import './milestone-test.mjs'
import './impact-test.mjs'
import './danger-test.mjs'
import './pack-test.mjs'
import './overtime-test.mjs'
import './sequence-test.mjs'
import {newRun,evaluate,earn,preview,canNudge,goals,pick,draft,wrap,nums,gifts} from './src/run.js'
import assert from 'node:assert/strict'
for(let i=0;i<16;i++){
 let s=newRun()
 earn(s,i)
 assert.equal(s.bank,i===13?0:nums[i]*(i%3===1?2:1))
 if(canNudge(s)){
 let n=preview(s,-1); if(!n.valid){assert.throws(()=>earn(s,wrap(i-1),true));continue} earn(s,wrap(i-1),true)
 assert.equal(n.bank,s.bank);assert.equal(s.left,4);assert(!canNudge(s))
 }
}
// 5 × 500 alone cannot clear floor six. Freeze the draft stream and choose
// a gold-compatible build for this intentional win scenario.
let demo=newRun(),demoSeed=88
const offer=()=>((demoSeed=Math.imul(demoSeed,1664525)+1013904223>>>0)/4294967296)
for(let i=0;i<6;i++){
 while(demo.phase==='ready')earn(demo,0)
 if(i===5)break
 draft(demo,offer); if(!i){let prev=demo.choices;draft(demo,offer);assert(!demo.choices.some(c=>prev.includes(c)))}
 pick(demo,demo.choices.find(id=>['hunt','scarab','echo','extra','end','clover','rise','oracle','drum'].includes(id))??demo.choices[0])
}
assert.equal(demo.phase,'passage')
const plain={...newRun(),floor:5,rel:['hot','velvet','blue','purple','cherry']}
for(let spin=0;spin<5;spin++)earn(plain,0)
assert.equal(plain.bank,2500)
assert.equal(plain.phase,'lost')
let seed=12345678,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
for(const strategy of ['casual','strategic']){
 const survived=goals.map(()=>0)
 const N=20000
 for(let run=0;run<N;run++){
 const s=newRun()
 s.style=run%4
 for(let n=0;n<60;n++){
 if(s.phase==='clear'||s.phase==='passage'){
 survived[s.floor]++
 if(s.phase==='passage')break
 draft(s,rand)
 let priority='scarab oracle slide magnet gravity double elixir house extra drum echo end small moon rise blue top sand velvet seven key hunt purple hot wild vip change twin switch storm replay rainbow clover cherry loop eclipse'.split(' ')
 let choices=[...s.choices].sort((a,b)=>priority.indexOf(a)-priority.indexOf(b))
 pick(s,strategy==='casual'?s.choices[0]:choices[0])
 }
 if(s.phase==='lost')break
 if(strategy==='strategic'){
 s.boost=s.rel.includes('velvet')?0:s.rel.includes('blue')?1:s.rel.includes('change')?(s.boost+1)%3:1
 }
 earn(s,Math.floor(rand()*16))
 if(canNudge(s)){
 let d=preview(s,1).delta>preview(s,-1).delta?1:-1,t=preview(s,d)
 if(s.phase==='escape'||t.valid&&(t.bank>=goals[s.floor]||t.delta>=(strategy==='casual'?1:s.left<s.nudges?1:115)))earn(s,t.i,true)
 }
 if(n===59)throw Error('stuck')
 }
 }
 console.log(strategy,survived.map(v=>(v*100/N).toFixed(2)+'%'))
}
import {motion,ease} from './src/motion.js'
import {readFileSync as read} from 'node:fs'
const assets=JSON.parse(read('art/rig.json'))
assert.deepEqual(assets.names,gifts.map(x=>x[1]))
assert.equal(assets.meshes.reduce((sum,[i,n,verts,inds,keys])=>{assert.equal(keys.length,48);assert(verts<65536);return sum+14*verts+2*inds},0),read('art/relics.bin').length)
for(let start=0;start<16;start++)for(let end=0;end<16;end++){
 let m=motion(start,end)
 assert.equal((start+m.span)%16,end)
 assert(m.ticks.every((t,i)=>Math.abs(ease(t/m.duration)*m.span-(i+.5))<.001))
}
let final=newRun();final.bank=300;final.left=1
earn(final,1);assert.equal(final.phase,'chance')
earn(final,0,true);assert.equal(final.phase,'clear');assert.equal(final.bank,800)
let lose=newRun();lose.left=1;earn(lose,5);assert.equal(lose.phase,'lost')
assert.throws(()=>earn(lose,0))
for(let boost=0;boost<3;boost++)for(let i=0;i<16;i++)for(let id of gifts.map(x=>x[0]))for(let d of [-1,1]){
 let s=newRun();s.floor=5;s.rel=[id];s.boost=boost
 earn(s,i)
 if(canNudge(s)){
 let after=preview(s,d),start=s.bank
 if(!after.valid){assert.throws(()=>earn(s,wrap(s.idx+d),true));continue}
 s.boost=(boost+1)%3
 earn(s,wrap(s.idx+d),true)
 assert.equal(s.bank,after.bank)
 assert.equal(s.bank-start,after.delta)
 assert.equal(s.spins,1)
 assert.equal(s.left,4)
 }
}
console.log('All 256 angular transitions, 36 rigs, nudge previews, loss, last-spin rescue and six-floor passage passed.')
import {layout} from './src/globeFx.js'
const digits=JSON.parse(read('art/numbers.json'))
assert.equal(digits.length,11)
assert.equal(digits.reduce((a,[c,w,n,l])=>a+12*n+2*l,0),read('art/numbers.bin').length)
for(let value of [25,50,75,100,150,225,500,1250,5200,27250,125000]){
 const award=layout('+'+value,1)
 assert.equal(award.length,String(value).length+1)
 for(const glyph of award)assert(Math.abs(glyph.x)+glyph.size*digits[glyph.id][1]/2<.87)
}
console.log('Payout glyphs and placement passed.')

import {styles,setStyle,resolveSpin,recover,boostMult,combos} from './src/run.js'
let trap=newRun();trap.bank=250;trap.left=1
earn(trap,3);assert.equal(trap.phase,'chance')
assert(!preview(trap,-1).valid&&preview(trap,1).valid)
assert.throws(()=>earn(trap,2,true))
earn(trap,4,true);assert.equal(trap.phase,'clear');assert.equal(trap.bank,500)
let surged=newRun();earn(surged,1);assert.equal(boostMult(surged),3)
assert.equal(earn(surged,1).points,150)
let prism=newRun();setStyle(prism,1);earn(prism,1);earn(prism,2)
assert.equal(earn(prism,3).bonus,110);assert.equal(prism.mask,0)
let mirror=newRun();setStyle(mirror,3);earn(mirror,3);mirror.boost=1
assert.equal(earn(mirror,2).bonus,200)
let burn=newRun();setStyle(burn,2);earn(burn,5);assert.equal(burn.left,3);earn(burn,5);earn(burn,5);assert.equal(burn.left,0)
const fuse=newRun();fuse.rel=['key','slide'];assert.equal(combos(fuse)[0][2],'Skeleton Crew')
let current=newRun();let frozen=resolveSpin(current,2);assert.equal(current.left,5);assert.equal(frozen.left,4)
assert.throws(()=>setStyle(frozen,3));assert.throws(()=>earn(frozen,16))
assert.equal(recover({state:{...current,boost:-2}}).boost,0)
const roundtrip=s=>recover(JSON.parse(JSON.stringify({state:s})))
for(let j=0;j<4;j++)for(let id of gifts.map(g=>g[0]))for(let i=0;i<16;i++){
 let s=newRun();s.floor=1;s.rel=[id];s.style=j;s.left=id==='extra'?6:5
 for(let roll=0;roll<4&&s.phase==='ready';roll++){
  const prior=structuredClone(s)
  s=resolveSpin(s,wrap(i+roll))
  assert.deepEqual(roundtrip(s),s)
  if(canNudge(s))for(let d of [-1,1]){
   const p=preview(s,d)
   if(!p.valid){assert.throws(()=>resolveSpin(s,p.i,true));continue}
   const moved=resolveSpin(s,p.i,true)
   assert.equal(moved.bank,p.bank);assert.equal(moved.left,s.left);assert.equal(moved.turn,s.turn);assert(!canNudge(moved))
   assert.equal(moved.heat,prior.heat+Number(p.hit))
   assert.equal(moved.seen,prior.seen|(1<<moved.landed))
   assert.deepEqual(roundtrip(moved),moved)
  }
  s.boost=(s.boost+1)%3
 }
}
console.log('All 4 styles, 36 relics, both nudge paths, save recovery and last chance guard passed.')
import {tally,sounds,readout} from './src/tally.js'
import {scoreLight,exitDuration} from './src/chain.js'
import {tier,punch} from './src/surge.js'
for(const fast of [true,false])for(const soft of [true,false])for(const amount of [1,8,25,50,100,150,300,500,1000,2500,10000000]){
 const plan=tally(amount,fast,soft)
 assert.equal(readout(plan,-.1).value,0)
 assert(plan.hold>0&&plan.arrive>plan.hold&&plan.end>plan.arrive)
 assert.equal(plan.amount,amount)
 assert.equal(readout(plan,0).phase,'reveal')
 assert.equal(readout(plan,plan.hold+.0001).phase,'flight')
 assert.equal(readout(plan,plan.arrive-.00001).value,0)
 assert.equal(readout(plan,plan.arrive-.00001).impact,0)
 assert.equal(readout(plan,plan.arrive).impact,soft?0:1)
 assert.ok(readout(plan,plan.end+.5).impact<.01)
 for(const preview of [false,true]){
  const room=exitDuration(fast,preview)
  const light=t=>scoreLight(plan,readout(plan,t),room)
  assert.equal(light(plan.hold),0)
  const near=light(plan.hold+plan.flight*.8)
  assert(near>0&&near<1)
  assert.equal(light(plan.arrive),1)
  assert.equal(light(plan.end),1)
  assert(light(plan.end+room*.25)<1)
  for(let t=plan.end;t<plan.end+room;t+=1/60){
   const change=light(t)-light(t+1/60)
   assert(change>=0&&change<.08)
  }
  assert.equal(light(plan.end+room),0)
 }
 assert.equal(plan.ticks[0].at,plan.arrive)
 let prev=0
 for(const evt of plan.ticks){
  assert(evt.at>prev)
  assert.equal(readout(plan,evt.at).value,evt.value)
  prev=evt.at
 }
 assert.equal(readout(plan,plan.end).value,amount)
 assert(plan.end<(fast?1.58:2.63))
 assert.equal(readout(plan,plan.end+.2).phase,'landed')
 assert.equal(plan.ticks.length,new Set(plan.ticks.map(e=>e.value)).size)
 const hits=sounds(plan).filter(e=>e.sample<8)
 assert.deepEqual(hits.map(e=>e.at),plan.ticks.map(e=>e.at))
 assert(sounds(plan).every(e=>e.at>=plan.arrive||[13,22,23].includes(e.sample)))
 assert(sounds(plan).every(e=>e.sample>=0&&e.sample<=25&&e.rate>0))
 assert(sounds(plan).length<100)
}
const [vertCount,inds]=new Uint32Array(read('art/logo.bin').slice(0,8).buffer.slice(0,8))
assert.equal(8+vertCount*14+inds*2,read('art/logo.bin').length)
assert.equal(tier({i:0},false,false),'royal')
for(let i=0;i<206;i++)assert(punch(i/100,'royal').scale<1.3)
console.log('Tally ladder, cue timing, camera and Blender logo buffers passed.')
import {path as flightPath} from './src/flight.js'
const samples=JSON.parse(read('art/counter.json'))
assert.equal(samples.length,26)
for(const [start,len] of samples)assert(start>=0&&len>0)
for(const target of [{x:160,y:350},{x:390,y:120}]){
 const origin={x:390,y:420,r:145}
 const start=flightPath(origin,target,0),end=flightPath(origin,target,1)
 assert.equal(start.x,origin.x);assert.equal(start.y,origin.y)
 assert(Math.hypot(end.x-target.x,end.y-target.y)<1e-8)
 const remaining=t=>{
  const p=flightPath(origin,target,t)
  return Math.hypot(p.x-target.x,p.y-target.y)
 }
 assert(remaining(.95)<remaining(.9)/2)
}
const jackpot=tally(3200)
assert.equal(jackpot.ticks.length,38)
assert.equal(200+readout(jackpot,jackpot.hold+.06).value,200)
assert.equal(200+readout(jackpot,jackpot.end).value,3400)
const sec=tally(500)
assert.equal(sec.ticks.length,25)
assert(sec.ticks[1].at-sec.arrive>sec.end-sec.ticks.at(-2).at)
assert.equal(200+readout(sec,sec.end).value,700)
const before=resolveSpin(newRun(),5),nudge=resolveSpin(before,4,true)
const diff=nudge.bank-before.bank,extra=tally(diff)
assert.equal(25+readout(extra,extra.end).value,nudge.bank)
assert.equal(diff,225)
import {makeFX} from './src/fx.js'
import {createCanvas} from '@napi-rs/canvas'
const dummy=()=>createCanvas(150,150)
Object.assign(globalThis,{innerWidth:390,innerHeight:844,addEventListener:()=>{},document:{createElement:dummy,querySelector:id=>id==='#wheel'?{dataset:{renderer:'blender'},getBoundingClientRect:()=>({width:372,height:372,top:211})}:dummy()}})
const late=makeFX()
late.burst(1.34,1.3,false);late.paint(1,.03,0,0,false);late.paint(1.42,.09,0,0,false)
console.log('Payout hold, flight, 38-hit count, nudge delta and delayed pickup frame passed.')
import {pace} from './src/motion.js'
// At rest with the music playing, the wheel must not redraw on every 180 Hz frame
{
 const due=pace(),kick=t=>Math.exp(-9*(t%(60/128)))
 let draws=0
 for(let f=0;f<360;f++)if(due(f/180,1.2,0,0,kick(f/180)+.004*Math.sin(f*7.3),false))draws++
 assert(draws>=60&&draws<=120,'wheel redraws '+draws+' times in 2 s at rest')
 const fresh=pace();fresh(0,1.2,0,0,.1,false)
 assert(fresh(1/180,1.2,0,0,.95,false),'a kick redraws the lamps at once')
 for(let f=1;f<30;f++)assert(fresh(1/180+f/180,1.2+f*.01,0,0,.95,false),'a turning wheel redraws every frame')
}
// Paths on the full-screen layers multisample the whole canvas every frame
{
 const paths=[]
 const layer=name=>{
  const canvas=createCanvas(390,844),ctx=canvas.getContext('2d')
  for(const k of ['stroke','fill'])ctx[k]=(...a)=>{paths.push(name+'.'+k)}
  return {get width(){return canvas.width},set width(v){canvas.width=v},get height(){return canvas.height},set height(v){canvas.height=v},getContext:()=>ctx}
 }
 const layers={'#skyFX':layer('sky'),'#effects':layer('front')}
 const query=document.querySelector
 document.querySelector=id=>layers[id]??query(id)
 const fx=makeFX()
 for(const [t,heat,beat] of [[3.1,0,0],[7.37,0,.9],[11.2,.6,.35],[19.9,1,1],[23.45,.25,.05]])for(let f=0;f<40;f++)fx.paint(t+f/60,1/60,heat,beat,false)
 assert.deepEqual([...new Set(paths)],[],'path draws on full-screen layers')
}
console.log('Wheel redraw pacing and full-screen effect layers passed.')

// Live renderer, including the expanding payout ring.
{
 const {cabinetWave}=await import('./src/fx.js')
 cabinetWave({canvas:{width:1,height:1},createRadialGradient:()=>assert.fail('subpixel payout ring')},.5,.4,.056,.012)
 const query=document.querySelector
 const layers={}
 for(const id of ['#skyFX','#effects']){
  const target=createCanvas(390,844),ctx=target.getContext('2d')
  ctx.fill=ctx.stroke=()=>assert.fail('live path on '+id)
  layers[id]=target
 }
 document.querySelector=id=>layers[id]??query(id)
 const live=makeFX(cabinetWave)
 live.burst(1,4,false)
 for(let i=0;i<120;i++)live.paint(1+i/120,1/120,.25,.19,false)
 document.querySelector=query
}
