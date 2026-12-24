import assert from 'node:assert/strict'
import {milestones,announce} from './src/milestones.js'
import {goals,newRun,resolveSpin,targetFor} from './src/run.js'
import {readout,tally} from './src/tally.js'
import {readFileSync} from 'node:fs'
const clips=JSON.parse(readFileSync('art/milestones.json'))
assert.ok(clips.clear[0]+clips.clear[1]<clips.over[0]&&clips.over[1]>1)
let cases=0
for(const fast of [true,false])for(const soft of [true,false])for(const goal of goals){
 for(const [old,amount,kinds] of [
  [0,goal-1,[]],[0,goal,['clear']],[goal-1,1,['clear']],
  [goal-1,2,['clear','over']],[0,goal+2305,['clear','over']],
  [goal,35,['over']],[goal+17,160,['over']],[goal+100,0,[]]
 ]){
  const plan=tally(amount,fast,soft)
  assert.deepEqual(milestones(old,goal,plan,true),[])
  const marks=milestones(old,goal,plan)
  assert.deepEqual(marks.map(m=>m.kind),kinds)
  for(const cue of marks){
   if(cue.kind==='clear'){
    assert.ok(old+readout(plan,cue.at-1e-6).value<goal)
    assert.ok(old+readout(plan,cue.at).value>=goal)
   }else assert.equal(cue.excess,old+amount-goal)
  }
  for(const frames of [[0,plan.arrive,plan.end,plan.end,Infinity],[0,Infinity],[...plan.ticks.map(t=>t.at),plan.end,Infinity]]){
   const a={marks:marks.slice()},played=[]
   for(const time of frames)announce(a,time,time===Infinity?plan.end:time,(cue,delay)=>played.push([cue.kind,delay]))
   assert.deepEqual(played.map(([kind])=>kind),kinds)
   assert.ok(played.every(([,delay])=>Number.isFinite(delay)&&delay>=0))
   if(played.length===2&&frames.length===2)assert.ok(played[1][1]>=.46-1e-8)
   cases++
  }
 }
}
const s=newRun(),exact=resolveSpin(s,0,false)
assert.equal(exact.bank,targetFor(s))
assert.deepEqual(milestones(s.bank,targetFor(s),tally(exact.bank-s.bank)).map(c=>c.kind),['clear'])
console.log(cases,'floor cue timelines passed')

import {contacts,strike,thresholds} from './src/milestones.js'
for(const k of ['clear','over','pip','latch'])assert(clips[k][1]>.19)
let observed=0
for(const goal of goals)for(const fast of [true,false])for(const soft of [true,false]){
 for(const old of [0,goal*.24,goal*.5,goal*.88,goal-1,goal,goal+10]){
  for(const amount of [1,25,100,250,goal,goal+900,goal*60]){
   const plan=tally(amount,fast,soft),queue=contacts(old,goal,plan)
   const hit=milestones(old,goal,plan).find(e=>e.kind==='clear')
   let last=-1
   for(const cue of queue){
    const value=Math.ceil(goal*thresholds[cue.index])
    assert(old+readout(plan,cue.at-1e-6).value<value)
    assert(old+readout(plan,cue.at).value>=value)
    assert(cue.at-last>=.095)
    if(hit)assert(hit.at-cue.at>=.14)
    last=cue.at
   }
   const normal=[],skipped=[],copy=queue.slice(),expected=queue.map(q=>q.index)
   for(const tick of plan.ticks)strike(queue,tick.at,old+tick.value>=goal,i=>normal.push(i))
   assert.deepEqual(normal,expected)
   strike(copy,Infinity,old+amount>=goal,i=>skipped.push(i))
   assert(skipped.length<=(hit?0:1))
   assert.equal(queue.length,0)
   observed++
  }
 }
}
const first=resolveSpin(newRun(),1,false),nudged=resolveSpin(first,0,true)
assert.equal(first.bank,100)
assert.equal(nudged.bank,500)
assert.deepEqual(milestones(first.bank,500,tally(400)).map(x=>x.kind),['clear'])
console.log(observed,'meter sequences and a 400-chip nudge to the bell passed')

import {suitPositions} from './src/cabinet.js'
import {sheet,symbol,wrap} from './src/run.js'
const {kinds}=sheet(newRun())
for(let idx=0;idx<16;idx++)for(let suit=0;suit<3;suit++){
 for(const skulls of [[],[1,2,3,7,10,14]]){
  const marks=suitPositions(kinds,suit,idx,skulls)
  for(let offset=0;offset<16;offset++){
   const i=wrap(idx+offset)
   assert.equal(marks.includes(offset),symbol(i)===suit&&!skulls.includes(i))
  }
 }
}
// wedges that a relic has painted count too, gold among them
assert.deepEqual(suitPositions([2|1,...Array(14).fill(8),2|4],0,1,[]),[15,14]);assert.deepEqual(suitPositions([2|1,...Array(14).fill(8),2|4],1,15,[]),[0])
const sounds=['clear','floor2','floor3','floor4','floor5','floor6','over','pip','latch','risk','lock','brake','rescue','insert']
const samples=sounds.map(id=>clips[id]).sort(([a],[b])=>a-b)
let end=0
for(const [at,len] of samples){
 assert(at>=end&&len>.19)
 end=at+len
}
assert.equal(sounds.slice(0,goals.length).filter(k=>clips[k][1]>1.6).length,goals.length)
console.log('All 96 suit layouts and 14 separate cabinet samples passed')
