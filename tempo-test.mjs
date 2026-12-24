import assert from 'node:assert/strict'
import {floorTempo,motion,ease} from './src/motion.js'
import {newRun,recover,targetFor,cashOut,draft,pick} from './src/run.js'
import {startRun,practiceRun} from './src/session.js'
import {deal} from './src/dealt.js'
const next=deal(7)
import {chainPlan,example} from './src/chain.js'
import {tally,readout,drawerTime} from './src/tally.js'
import {payoutCues} from './src/payoutSound.js'

const award=example()
for(const fast of [false,true]){
 const state=newRun(),first=floorTempo(state,fast)
 assert.deepEqual(first,{turns:fast?1:2,duration:fast?1.19:2.56,revealRate:1})
 let lastSpin=Infinity,lastUnlock=Infinity
 for(let i=0;i<12;i++){
  assert.equal(state.stage,i<6?1:2)
  assert.equal(state.floor,i%6)
  const tempo=floorTempo(state,fast)
  if(i>=6)assert.deepEqual(floorTempo(practiceRun(i-6),fast),tempo)
  if(i===6){
   assert.deepEqual(tempo,first,'Blacktide starts at opening speed')
   lastSpin=lastUnlock=Infinity
  }
  const {duration,turns,revealRate}=tempo
  assert.deepEqual(floorTempo(recover(JSON.parse(JSON.stringify({state}))),fast),tempo)
  assert.deepEqual(floorTempo(state,fast,true),{turns:0,duration:.61,revealRate:1})
  assert.equal(turns,first.turns)
  assert(duration<lastSpin&&duration>(fast?1:2))
  for(let from=0;from<16;from++)for(let to=0;to<16;to++){
   const roll=motion(from,to,turns,duration)
   assert.equal((from+roll.span)%16,to)
   assert.equal(roll.ticks.length,roll.span)
   assert(roll.ticks.every((t,j)=>Math.abs(ease(t/duration)*roll.span-(j+.5))<.001))
  }
  const chain=chainPlan(award,fast,revealRate)
  const plan=tally(award.points,fast,false,revealRate)
  const unlock=duration+chain.length+plan.arrive
  assert(unlock<lastUnlock)
  assert.deepEqual(chain.steps.map(s=>s.total),[150,300,900])
  const baseline=tally(award.points,fast)
  assert.deepEqual(plan.ticks.map(t=>t.value),baseline.ticks.map(t=>t.value))
  assert(Math.abs((plan.end-plan.arrive)-(baseline.end-baseline.arrive))<1e-9)
  assert.equal(readout(plan,plan.arrive).index,1)
  assert.equal(readout(plan,plan.end).value,900)
  const cues=payoutCues(plan,chain,{kind:'royal',choir:true})
  assert.equal(cues.find(c=>c.bank==='meter'&&c.sample===14).at,chain.length+plan.arrive)
  assert(cues.some(c=>c.bank==='meter'&&c.at===chain.length+drawerTime(plan)))
  assert.equal(cues.filter(c=>c.lead).length,chain.steps.length)
  if(state.floor===5){
   assert.equal(duration,first.duration/1.15)
   assert.equal(revealRate,1.075)
   assert(chain.length<chainPlan(award,fast).length)
   assert(plan.arrive<baseline.arrive)
   assert.deepEqual(floorTempo(startRun(state,next.run,next.choices[0]),fast),first)
  }
  lastSpin=duration;lastUnlock=unlock
  state.bank=targetFor(state)
  cashOut(state)
  if(i<11){
   draft(state,()=>.42)
   pick(state,state.choices[0])
  }
 }
 assert.equal(state.phase,'won')
}
console.log('Both stages, 6,144 wheel paths, reveal and audio timing, saves and restarts passed.')
