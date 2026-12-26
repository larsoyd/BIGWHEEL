import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {newRun,evaluate,fusions,gifts} from './src/run.js'
import {treasures} from './src/blacktide.js'
import {chainPlan,plates} from './src/chain.js'

// whatever a payout can show has to be on the list that is unpacked before the spin
const next=(seed=>()=>(seed=Math.imul(seed^seed>>>15,seed|1)+0x6d2b79f5>>>0)/2**32)(71)
const pick=n=>Math.floor(next()*n),land=gifts.map(r=>r[0]),afloat=treasures.map(r=>r[0])
const shown=new Set(),paired=new Set()
let payouts=0
for(let i=0;i<24000;i++){
 const sea=i%2===1,pair=fusions[i%fusions.length].slice(0,2)
 const rel=[...new Set([...(i%3?pair:[]),...Array.from({length:4},()=>land[pick(land.length)])])].slice(0,5)
 if(sea)rel.push(...[...new Set(Array.from({length:3},()=>afloat[pick(afloat.length)]))])
 const run={...newRun(),floor:pick(6),stage:sea?2:1,rel,turn:pick(5),hit:!!pick(2),last:pick(4),mask:pick(7),heat:pick(3),left:1+pick(5),landed:1,style:pick(4),nudges:pick(3)}
 const plan=chainPlan(evaluate(run,pick(16),!!pick(2))),ready=new Set(plates(rel,sea))
 for(const step of plan.steps)for(const id of [...step.icon,...step.artifact===undefined?[]:[step.artifact]]){
  assert.ok(ready.has(id),'picture='+id+' step='+step.name+' is not unpacked ahead rel=['+rel+'] sea='+sea)
  shown.add(id);if(step.artifact===id)paired.add(id)
 }
 payouts++
}
assert.equal(paired.size,fusions.length,'some pair never fired')
assert.ok(shown.size>=20,'pictures='+shown.size)

// the element that a payout shakes on every frame has to be a layer of its own
const css=(await Promise.all(['ui','lobby','deco'].map(f=>readFile('src/'+f+'.css','utf8')))).join('\n')
const shaken=[...(await readFile('src/show.js','utf8')).matchAll(/(\w+)\.style\.transform=(?:\w+\?)?'translate/g)].map(m=>m[1])
assert.deepEqual(shaken,['game'])
for(const id of shaken)assert.match(css,new RegExp('(^|\\n)#'+id+'\\{[^}]*will-change:transform'),'#'+id+' is redrawn on every frame of the shake')
// a glow that follows the spin is painted again on every frame, unless it is a layer of its own
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,sel,body])=>({parts:sel.trim().split(/,(?![^(]*\))/).map(s=>s.trim().split(/[ >]+/).at(-1)),body}))
const glowing=new Set(rules.filter(r=>/opacity:[^;]*var\(--(heat|beat|impact|pop)/.test(r.body)).flatMap(r=>r.parts))
assert.deepEqual([...glowing].sort(),['#lights:after','#wheel:after','#wheel:before','.rays','.ring'])
for(const id of glowing){
 const own=rules.filter(r=>r.parts.includes(id)).map(r=>r.body).join(';')
 assert.match(own,/will-change:[^;]*opacity|animation:rotate/,id+' is painted again on every frame of its fade')
}
console.log('[stock] ok payouts='+payouts+' pictures='+shown.size)
