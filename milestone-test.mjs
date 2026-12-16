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
