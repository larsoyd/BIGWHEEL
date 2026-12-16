import assert from 'node:assert/strict'
import {isActive,startRun} from './src/session.js'
import {newRun,styles,earn,cost} from './src/run.js'

const saved = newRun(12345,2)
assert.equal(isActive(saved),false)
assert.equal(isActive(saved,true),true)
earn(saved,0)
assert.equal(isActive(saved),true)
for (const phase of ['ready','won','lost']) {
  const prior = {...saved,phase,rel:['hot'],reroll:0,heat:2,windfall:{kind:'nudge',turn:1}}
  const original = structuredClone(prior)
  assert.equal(isActive(prior,true),phase==='ready')
  for (const [i,style] of styles.entries()) {
    const next = startRun(prior,i)
    assert.deepEqual(next,{...newRun(12345,2),style:i})
    assert.equal(isActive(next,true),true)
    earn(next,1)
    assert.equal(next.left,style.name==='Burnout'?3:4)
    assert.equal(next.style,i)
    assert.equal(cost(next),style.name==='Burnout'?2:1)
    assert.deepEqual(prior,original)
  }
}
assert.throws(()=>startRun(saved,styles.length),/Style locked/)
console.log('New runs, resumes, win and loss resets, and all four playstyles passed')
