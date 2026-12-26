import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {orders} from './src/wire.js'
import {base,begin} from './src/dealt.js'
import {isActive,startRun} from './src/session.js'
import {newRun,earn,card,launch,sheet} from './src/run.js'

const saved = newRun(12345,2)
assert.equal(isActive(saved),false)
assert.equal(isActive(saved,true),true)
earn(saved,0)
assert.equal(isActive(saved),true)
// all that a finished or abandoned run could leave behind
const fresh = {rules:4,stage:1,floor:0,total:0,turn:0,heat:0,spins:0,last:-1,rel:[],choices:[],met:[],prev:null,hit:false,phase:'ready'}
const prior = {...saved,rel:['hot'],reroll:0,heat:2,windfall:{kind:'nudge',turn:1}},original = structuredClone(prior)
let started = 0
for (const phase of ['ready','won','lost']) assert.equal(isActive({...prior,phase},true),phase==='ready')
for (let seed = 0; seed < 40; seed++) {
  const words = ask(orders.deal,seed*7919,base())
  const styles = begin(words).choices
  assert.equal(styles.length,3)
  for (const style of styles) {
    const next = startRun(prior,words,style)
    for (const [name,value] of Object.entries(fresh)) assert.deepEqual(next[name],value,name)
    assert.deepEqual([next.style,next.best,next.wins],[style,12345,2])
    assert.equal(isActive(next,true),true)
    // spins and chips that the playstyle itself brings are the only head start
    const extra = does => card(style).parts.filter(p=>p.needs===2**29&&p.does===does).reduce((sum,p)=>sum+p.size,0)
    assert.equal(next.left,5+extra(6)-extra(25))
    assert.equal(next.bank,25*extra(4))
    if (!sheet(next).veiled) assert.equal(launch(next).turn,1)
    assert.deepEqual(prior,original)
    started++
  }
}
assert.throws(()=>startRun(saved,ask(orders.deal,1,base()),'k0_1'),/Unknown relic/)
console.log('New runs, resumes and resets passed for '+started+' dealt playstyles')
