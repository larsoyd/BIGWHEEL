import {newRun,canNudge,preview,resolveSpin,pick,cashOut,draft,recover,turnCount,skulls} from './src/run.js'
import assert from 'node:assert/strict'
const save=s=>recover(JSON.parse(JSON.stringify({state:s})))
const count={none:0,nudge:0,spin:0,reroll:0}
for(let die=0;die<256;die++){
 const s=resolveSpin(newRun(),5,false,die)
 count[s.windfall?.kind??'none']++
 assert.deepEqual(save(s),s)
}
assert.deepEqual(count,{none:224,nudge:18,spin:8,reroll:6})
for(const [die,kind] of [[0,'nudge'],[18,'spin'],[26,'reroll']]){
 const s=resolveSpin(newRun(),5,false,die)
 assert.equal(s.windfall.kind,kind)
 assert.equal(s.nudges,kind==='nudge'?2:1)
 assert.equal(s.left,kind==='spin'?5:4)
 assert.equal(s.reroll,kind==='reroll'?2:1)
 const p=preview(s,-1)
 const swapped=resolveSpin(save(s),4,true,0)
 assert.equal(swapped.bank,p.bank)
 assert.equal(swapped.nudges,s.nudges-1)
 assert.equal(swapped.left,s.left)
 assert.deepEqual(save(swapped),swapped)
 const again=resolveSpin(swapped,0,false,0)
 assert.deepEqual(again.windfall,s.windfall)
 assert.equal(again.nudges,swapped.nudges)
 assert.equal(again.left,s.left-1)
 assert.equal(again.reroll,s.reroll)
 cashOut(again);draft(again)
 if(kind==='reroll'){
  draft(again);assert.equal(again.reroll,1)
  draft(again);assert.equal(again.reroll,0)
  assert.throws(()=>draft(again))
 }
 pick(again,again.choices[0])
 assert(!again.windfall)
 assert.equal(again.nudges,1+Number(again.rel.includes('key')))
 assert.deepEqual(save(again),again)
}
for(const i of [0,18,26]){
 const trap=resolveSpin(newRun(),13,false,i)
 assert.equal(trap.phase,'escape')
 assert(!trap.windfall)
 const dodge=resolveSpin(trap,12,true,0)
 assert(!dodge.windfall)
 const last=resolveSpin({...newRun(),turn:4,left:1},0,false,i)
 assert.equal(last.windfall.kind,'spin')
 assert.equal(last.left,1)
 assert.equal(last.phase,'ready')
 assert.deepEqual(save(last),last)
}
const extra={...newRun(),floor:2,left:6,rel:['extra','echo']}
let s=resolveSpin(extra,0,false,18)
assert.equal(s.bank,1000)
assert.equal(s.left,6)
assert.equal(turnCount(s),7)
for(let i=0;i<6;i++){
 s=resolveSpin(save(s),0,false,0)
 assert.equal(s.prev.points,500)
}
assert.equal(s.phase,'clear')
assert.deepEqual(save(s),s)
for(let floor=0;floor<6;floor++)for(let style=0;style<4;style++)for(let i=0;i<16;i++)for(const die of [0,18,26,32]){
 const state={...newRun(),floor,rel:['key','echo','extra','slide','end'].slice(0,floor),style,nudges:floor?2:1,left:floor>=3?6:5}
 const out=resolveSpin(state,i,false,die)
 if(skulls(state).includes(i))assert(!out.windfall)
 if(floor===5)assert.notEqual(out.windfall?.kind,'reroll')
 assert.deepEqual(save(out),out)
 if(canNudge(out))for(const d of [-1,1]){
  const p=preview(out,d)
  if(!p.valid)continue
  const swap=resolveSpin(out,p.i,true,0)
  assert.equal(swap.bank,p.bank)
  assert.deepEqual(save(swap),swap)
 }
}
console.log('Hidden rewards passed all 256 rolls, 1,536 wheel cases, rerolls, bonus spins, reloads and nudge swaps.')
