import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {move,orders,read,write} from '../src/wire.js'

// Every number of a run has a range, and a run outside of them counts as damaged.
// So no move may lead out of them, not even from their last value
const often=10**12,fortune=2**53-1,most=4e10
const always={needs:1,counts:0},opens={needs:2**29,counts:0}
const card=(k,...parts)=>({k,rank:0,face:k<100?k:72,parts})
const fresh=read(ask(orders.deal,77,ask(orders.base)))
const floor=(build,change=()=>{})=>{
 const run=structuredClone({...fresh,stage:2,picks:1,build:build.slice(0,-1),offers:build.slice(-1)})
 change(run)
 return read(move('take',write(run)))
}
const accepted=run=>ask(orders.sane,0,0,255,0,write(run)).length>0
const failed=[]
const check=(name,ok)=>{if(!ok)failed.push(name)}
const spins=run=>Array.from({length:16},(_,a)=>move('spin',write(run),{a})).filter(said=>said.length).map(read)

// The largest payout, rounded up by a relic to a multiple that the limit isn't
const huge=[card(100,{...always,does:1,size:65535},{...always,does:3,size:65535}),card(1,{...always,does:3,size:65535},{...always,does:15,size:3})]
const paid=spins(floor(huge))
assert(paid.some(run=>run.play.first>=most),'no payout reached the limit')
check('a payout above the limit',paid.every(run=>run.play.first<=most))
check('a save after the largest payout',paid.every(accepted))

// Everything that a run counts, one below its limit and at it
const plain=[card(100,{...always,does:1,size:1}),card(1,{...always,does:2,size:1})]
for(const less of [1,0]){
 let run=floor(plain,run=>{for(const name of ['golds','escapes','nudged','matches'])run[name]=often-less;run.spins=fortune-less})
 for(let n=0;n<4;n++){
  const next=spins(run)
  check('a spin with full counters',next.every(accepted))
  if(next.length)run=next.find(run=>run.play.now.left>0&&run.play.phase===0)||run
 }
}
// Older saves may hold more rerolls than a floor remembers
for(const rerolls of [9,10,24]){
 const run=floor(plain,run=>{run.entry.old=1;run.entry.aim=500;run.rerolls=rerolls})
 check('an older run with '+rerolls+' rerolls',run.stage===1&&accepted(run))
}

// What no spin leads to is refused by every question, not only when a save is loaded
const questions=['report','story','sane','next','spin','nudge']
const refused=(name,run)=>check(name,questions.every(q=>!move(q,write(run),{a:1,b:1}).length))
const start=floor(plain),after=spins(start).find(run=>run.play.rest===1&&run.play.now.left>0)
assert(after&&accepted(after))
const damaged=change=>{const run=structuredClone(after);change(run.play);return run}
refused('more spins than a floor can have',damaged(p=>{p.now.left=9;p.now.turn=9}))
refused('a landing without a spin',damaged(p=>{p.before.left=0}))
refused('a landing that took two turns',damaged(p=>{p.now.turn=5}))
refused('a nudge that nobody held',damaged(p=>{p.pushed=1;p.before.nudges=0}))

// A skull that a relic wards off never costs the spin
const skull=spins(start).find(run=>run.play.rest===2)
assert(skull&&accepted(skull))
const warded=structuredClone(skull);warded.play.before.ward=warded.play.now.ward=1
check('a skull that cost the spin in spite of a ward',!accepted(warded))

// A gain never makes the same spin pay less, also when a match brings a cost or a miss brings more
const steady=card(100,{...always,does:1,size:1}),counts=card(2,{...always,does:11,size:1})
const others={
 'a limit on matches':{needs:2,counts:0,does:28,size:6},
 'a wedge more on misses':{needs:4,counts:0,does:16,size:1},
 'another wedge on misses':{needs:4,counts:0,does:12,size:1},
 'a sum on misses':{needs:4,counts:0,does:4,size:3}
}
for(const [name,part] of Object.entries(others)){
 const without=spins(floor([steady,card(1,part)])),along=spins(floor([steady,card(1,part),counts]))
 const less=without.filter((run,i)=>along[i].play.first<run.play.first)
 check('misses that count as matches beside '+name+', '+less.length+' of '+without.length+' spins pay less',!less.length)
 check('nothing changed beside '+name,along.some((run,i)=>run.play.first>without[i].play.first))
}

assert.deepEqual(failed,[])
console.log('[limits] payouts='+paid.length+' questions='+questions.length)
