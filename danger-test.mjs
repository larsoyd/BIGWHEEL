import assert from 'node:assert/strict'
import {newRun,earn,preview,canNudge,skulls,skullAt,secured,cashOut,resolveSpin,recover,goals,pick,draft} from './src/run.js'
const load=s=>recover(JSON.parse(JSON.stringify({state:s})))
for(let f=0;f<6;f++)for(let idx=0;idx<16;idx++)for(const extra of [false,true]){
 const s={...newRun(),floor:f,idx,bank:extra?goals[f]:0}
 const spots=skulls(s)
 assert.equal(spots.length,(f>=4?2:1)+(extra?(f>=3?2:1):0))
 assert(!spots.includes(0))
 for(const i of spots){
  assert(!spots.includes((i+1)%16))
  assert(skullAt(s,i))
 }
}
let s=newRun(),mark=skulls(s)[0]
let trap=resolveSpin(s,mark)
assert.equal(trap.phase,'escape');assert(!secured(trap))
assert.equal(trap.bank,0);assert.equal(trap.left,4)
assert.equal(trap.nudges,1);assert.equal(trap.prev.points,0)
assert.deepEqual(load(trap),trap)
assert.throws(()=>earn(trap,0));assert.throws(()=>cashOut(trap))
for(const d of [-1,1]){
 const q=preview(trap,d);assert(q.valid)
 const r=resolveSpin(trap,q.i,true)
 assert.equal(r.spins,1);assert.equal(r.turn,1);assert.equal(r.nudges,0);assert.equal(r.bank,q.bank)
 assert.deepEqual(load(r),r);assert(!canNudge(r))
 earn(r,mark);assert.equal(r.phase,'lost');assert.equal(r.bank,q.bank)
 assert.deepEqual(load(r),r);assert.throws(()=>earn(r,0))
}
let safe=newRun();earn(safe,0)
assert(secured(safe));assert.equal(skulls(safe).length,2)
const greedy=resolveSpin({...safe,nudges:0},skulls(safe)[1])
assert.equal(greedy.phase,'lost');assert(!secured(greedy));assert.throws(()=>cashOut(greedy))
assert.deepEqual(load(greedy),greedy)
cashOut(safe);draft(safe);pick(safe,safe.choices[0]);assert.equal(safe.nudges>=1,true)
const adjacent=resolveSpin(newRun(),mark-1)
assert(!preview(adjacent,1).valid);assert.throws(()=>earn(adjacent,mark,true))
const last=resolveSpin({...newRun(),left:1,bank:490},mark)
assert.equal(last.phase,'escape')
const save=resolveSpin(last,preview(last,-1).i,true)
assert.equal(save.phase,'clear');assert.equal(save.bank>=500,true)
assert.equal(resolveSpin({...newRun(),left:1},mark).phase,'lost')
const legacy=newRun();delete legacy.rules
const mid=load({...legacy,spins:1,bank:100});assert.equal(skulls(mid).length,0)
assert.equal(skulls(load(legacy)).length,1)
// Saves from before playstyles kept no more of a payout than its chips
const early={...legacy,spins:1,left:4,idx:1,bank:100,prev:{points:100,hit:true,before:{bank:0,left:5,boost:0,last:-1,hit:false}}};delete early.style
assert.equal(load(early).bank,100)
assert.equal(load({...early,bank:400}).bank,0)
console.log('Skull positions, escapes, saved outcomes, no double dips, overtime deaths and prior runs passed.')
import {evaluate} from './src/run.js'
const mirror={...newRun(),boost:1,last:0,style:3}
assert.equal(evaluate(mirror,5).bonus,100)
const magnet={...newRun(),floor:4,boost:2,rel:['magnet','vip']}
assert.equal(evaluate(magnet,6).base,125)
const gravity={...newRun(),floor:1,rel:['gravity']}
assert.equal(evaluate(gravity,5).base,150)
const opposite={...newRun(),turn:1,rel:['twin']}
assert.equal(evaluate(opposite,5).base,25)
console.log('Numbers under skulls do not pay secondary effects.')
// up to six skulls lie on a wheel, each with a badge of its own
import {bundled} from './bundled.mjs'
import {aboard,relic,rule} from './perf/staged.mjs'
import {read,write} from './src/wire.js'
const pen=new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})
Object.assign(globalThis,{document:{getElementById:()=>null,createElement:()=>({getContext:()=>pen})},location:{protocol:'file:'},ResizeObserver:class{}})
const {engrave,frame}=await bundled("export {engrave} from './src/skull.js';export {frame} from './src/flow.js'"),badges=[],show=engrave({add:g=>badges.push(g)},()=>{})
const deep=aboard(77,11,[relic(4,rule(65,2))]),run=read(deep.run),worst=recover({state:{...deep,run:write({...run,play:{...run.play,now:{...run.play.now,alert:1,bank:run.entry.aim}}})}})
assert.equal(skulls(worst).length,6)
let ms=performance.now()
for(const spots of [[],[3],skulls(worst).slice(1),skulls(worst)]){
 show(spots);for(let i=0;i<30;i++)frame(ms+=20)
 assert.deepEqual(badges.filter(g=>g.visible).map(g=>Math.round(-g.rotation.z*8/Math.PI)).sort((a,b)=>a-b),[...spots].sort((a,b)=>a-b))
}
console.log('Every skull on the wheel shows.')
