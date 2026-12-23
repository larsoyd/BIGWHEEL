import assert from 'node:assert/strict'
import {newRun,earn,preview,canNudge,wrap,gifts,styles,setStyle,resolveSpin,recover,boostMult,combos} from './src/run.js'
let trap=newRun();trap.bank=250;trap.left=1
earn(trap,3);assert.equal(trap.phase,'chance')
assert(!preview(trap,-1).valid&&preview(trap,1).valid)
assert.throws(()=>earn(trap,2,true))
earn(trap,4,true);assert.equal(trap.phase,'clear');assert.equal(trap.bank,500)
let surged=newRun();assert.equal(earn(surged,1).flash,'');assert.equal(boostMult(surged),3)
const hot=earn(surged,1);assert.equal(hot.points,150);assert.equal(hot.flash,'Overdrive')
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
