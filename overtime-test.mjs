import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {newRun,evaluate,earn,preview,canNudge,resolveSpin,pick,goals,secured,cashOut,guarantee,rarity,draft,gifts,tiers,recover} from './src/run.js'
import {energy,gains} from './src/energy.js'
import {chainPlan,piece} from './src/chain.js'
const reload=s=>recover(JSON.parse(JSON.stringify({state:s})))
const state=newRun()
assert.throws(()=>cashOut(state))
assert.equal(energy(state),0)
assert.deepEqual([399,400,1499,1500,3599,3600,7200].map(n=>energy(state,n)),[0,1,1,2,2,3,4])
assert.equal(gains.length,4)
earn(state,0)
assert.equal(secured(state),true)
assert.equal(state.left,4)
assert.throws(()=>draft(state))
assert.deepEqual(reload(state),state)
let second=resolveSpin(reload(state),3)
assert.equal(second.left,3)
assert.equal(second.bank,575)
assert(canNudge(second))
assert(preview(second,1).valid)
earn(second,4,true)
assert.equal(second.bank,750)
assert.equal(second.left,3)
assert.equal(guarantee(second),0)
cashOut(second)
assert(!secured(second))
assert.throws(()=>cashOut(second));assert.throws(()=>earn(second,5))
draft(second)
assert(second.choices.length===3&&second.choices.every(id=>tiers[rarity(id)]))
pick(second,second.choices[0])
assert.equal(second.total,750)
assert.equal(second.floor,1)
for(const early of [false,true]){
 let s={...newRun(),floor:5,bank:3210,total:20000,rel:['cherry','clover','eclipse','moon','top']}
 earn(s,0)
 assert(secured(s))
 assert.equal(s.wins,0)
 const scored=earn(s,2)
 assert(scored.steps.some(e=>e.id==='eclipse'&&e.amount===3))
 assert.equal(s.best,s.bank+s.total)
 s=reload(s)
 assert(secured(s))
 if(early)cashOut(s)
 else while(s.left>0)earn(s,1)
 assert.equal(s.phase,'passage')
 assert.equal(s.wins,0)
 assert.equal(reload(s).wins,0)
 assert.throws(()=>cashOut(s));assert.throws(()=>earn(s,1))
}
let seed=804721
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const histogram=tiers.map(()=>0)
for(let i=0;i<12000;i++){
 const min=i%3
 const s={...newRun(),phase:'clear',bank:[500,825,1125][min]}
 draft(s,rand)
 if(!min)for(const id of s.choices)histogram[rarity(id)]++
 const old=s.choices
 assert.equal(new Set(old).size,3)
 assert(Math.max(...old.map(rarity))>=min)
 draft(s,rand)
 assert(s.choices.every(id=>!old.includes(id)))
 assert(Math.max(...s.choices.map(rarity))>=min)
 assert.throws(()=>draft(s,rand))
}
assert(histogram.every((n,i)=>Math.abs(n/12000-[.51,.29,.15,.05][i])<.021))
assert.equal(new Set(gifts.map(([id])=>piece(id))).size,36)
for(const [id] of gifts)assert(tiers[rarity(id)])
const used=new Set()
for(const [id] of gifts.slice(24)){
 for(let i=0;i<16;i++)for(let turn=0;turn<5;turn++){
  const game={...newRun(),turn,left:5-turn,rel:[id],last:0,bank:turn*190}
  const out=evaluate(game,i)
  for(const entry of chainPlan(out).steps)if(entry.id===id){
   assert.deepEqual(entry.icon,[piece(id)]);assert.equal(entry.sample,piece(id));used.add(id)
  }
 }
}
assert.equal(used.size,12)
const ui=JSON.parse(file('art/feedback.json'))
assert.equal(Object.keys(ui).length,39)
for(const name of ['press','hover','wheel','toggleOn','toggleOff','hearts','diamonds','spades','rare','epic','legend','gallery','inspect','reroll','secure','win','bank'])assert(ui[name])
console.log('Overtime, early exit, save recovery, stage transition, 39 controls and 24,000 drafts passed.',histogram)
