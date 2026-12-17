import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {payoutCues} from './src/payoutSound.js'
import {chainPlan,example} from './src/chain.js'
import {awardCues} from './src/awardCues.js'
import {tally} from './src/tally.js'
import {thresholds} from './src/milestones.js'

const clips=JSON.parse(readFileSync('art/impact.json'))
let end=0
for(const [at,duration] of Object.values(clips)){
 assert(at>=end && duration>.1)
 end=at+duration
}
for(const [i] of thresholds.entries())assert(clips['diamond'+i])
for(const name of ['key','punch','vault','nova','clear'])assert(clips[name])
for(const fast of [true,false])for(const soft of [true,false]){
 const chain=chainPlan(example(),fast)
 for(const amount of [25,300,500,2499,2500,3200]){
  const plan=tally(amount,fast,soft)
  const mix=show=>payoutCues(plan,chain,show).filter(e=>e.bank==='impact')
  const hits=mix({kind:'royal',big:true,jackpot:true,choir:true})
  assert.deepEqual(hits,mix({kind:'royal',big:true,jackpot:true,choir:false}))
  assert.deepEqual(mix({kind:'out',big:true}),[])
  for(const hit of hits)assert(clips[hit.sample]&&hit.gain>0&&hit.rate>0)
  const steps=hits.filter(e=>e.at<chain.length)
  assert.deepEqual(steps.map(e=>e.at),chain.steps.map(s=>s.at+s.duration*.156))
  assert(hits.some(e=>e.at===chain.length))
  const nova=hits.filter(e=>e.sample==='nova')
  assert.equal(nova.length,Number(amount>=2500))
  if(nova.length){
   const events=[],light=awardCues(id=>events.push(id),0,plan,chain.steps,false)
   light(nova[0].at-.001)
   assert(!events.includes('nova'))
   light(nova[0].at+.001)
   assert.equal(events.at(-1),'nova')
  }
  // Keep the impact voices independent of the number of score ticks.
  assert(hits.length<=chain.steps.length+3)
 }
}
console.log('Impact bank, chain strikes, choir independence and Supernova sync passed.')
