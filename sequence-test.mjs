import {newRun,evaluate,earn,preview,canNudge,gifts,turnCount,boostMult,targetFor} from './src/run.js'
import {chainPlan,chainCues,example,grants} from './src/chain.js'
import assert from 'node:assert/strict'
const demo=example()
assert.equal(demo.n,50)
assert.equal(demo.points,900)
const events=chainPlan(demo)
assert.deepEqual(events.steps.map(e=>e.id),['small','echo','hunt'])
assert.deepEqual(events.steps.map(e=>e.sign),['+100','×2','×3'])
assert.deepEqual(events.steps.map(e=>e.total),[150,300,900])
assert.equal(3,new Set(events.steps.map(s=>s.sample)).size)
assert(chainPlan(demo,true).length<events.length)
assert.equal(chainPlan(evaluate(newRun(),1)).length,0)
const grant=grants(['extra','key','vip','velvet'])
assert.deepEqual(grant.map(r=>r.sign),['+1 spin','+1 nudge','+150'])
const seen=new Set(grant.map(x=>x.id))
let amount=0
for(let idx=0;idx<6;idx++)for(let style=0;style<4;style++)for(let j=0;j<16;j++)for(let boost=0;boost<3;boost++){
 const pools=[['slide','key','house','wild','seven'],['gravity','rise','small','echo','end'],['hot','double','replay','storm','purple'],['velvet','change','switch','twin','hunt'],['rainbow','blue','end','echo','slide'],['cherry','loop','clover','sand','moon'],['top','magnet','scarab','elixir','drum'],['oracle','eclipse']]
 for(const rel of pools){
  const s={...newRun(),floor:5,rel,boost,style,turn:idx%5,hit:idx%3!==1,last:2,mask:6,heat:idx%3,left:1+idx%5,landed:1}
  const out=evaluate(s,j,!!(idx%2))
  const plan=chainPlan(out,idx%2===0)
  if(!plan.steps.length)continue
  let value=out.n,last=-1,rate=0
  for(const step of plan.steps){
   assert(step.at>last&&step.at<plan.length)
   assert.equal(step.from,value)
   value=step.op==='mul'?value*step.amount:value+step.amount
   if(step.round)value=Math.round(value)
   assert.equal(step.total,value)
   assert(step.rate>rate&&step.icon.length)
   last=step.at;rate=step.rate
   seen.add(step.id)
  }
  assert.equal(value,out.points)
  const cues=chainCues(plan)
  assert(cues.every(e=>e.at>=0&&e.at<=plan.length&&e.gain>0))
  assert.equal(cues.filter(e=>e.lead).length,plan.steps.length)
  amount++
 }
}
for(const [id] of gifts)assert(seen.has(id),id)
assert.equal([...seen].filter(id=>id.startsWith('pair')).length,6)
console.log(amount,'relic sequences verified, including all 36 relics, 6 fusions and every style')
import {readFileSync} from 'node:fs'
import {payoutCues,envelope} from './src/payoutSound.js'
import {tally,readout} from './src/tally.js'
const bank=JSON.parse(readFileSync(new URL('./art/chain.json',import.meta.url)))
assert.equal(bank.length,50)
for(const [i,[start,len]] of bank.entries()){
 assert(len>0 && (!i||start>=bank[i-1][0]+bank[i-1][1]))
}
for(const fast of [true,false])for(const soft of [true,false]){
 const plan=tally(demo.points,fast,soft),chain=chainPlan(demo,fast)
 const cues=payoutCues(plan,chain,{kind:'royal',choir:true})
 assert.deepEqual(cues.filter(c=>c.lead).map(c=>c.sample),[4,5,8])
 assert(cues.every((c,i)=>!i||c.at>=cues[i-1].at))
 assert.equal(cues.find(c=>c.bank==='anthem').at,chain.length)
 for(const cue of cues.filter(c=>c.bank==='chain')){
  assert(cue.at<chain.length)
  const length=bank[cue.sample][1]/cue.rate
  const {attack,fade}=envelope(length)
  assert(attack>0&&fade>0&&attack+fade<length)
 }
 assert.equal(cues.find(c=>c.bank==='meter'&&c.sample===14).at,chain.length+plan.arrive)
 assert.equal(readout(plan,plan.arrive-.0001).index,0)
 assert.equal(readout(plan,plan.arrive).index,1)
 assert.equal(readout(plan,plan.end).value,900)
}
console.log('Stereo bank, reveal, release and first-tick timing passed at both speeds and motion levels.')
