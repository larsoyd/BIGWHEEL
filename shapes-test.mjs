// The shapes that the rules give to cards: built as written, in one piece, and as varied as the cards
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {ask} from './src/engine.js'
import {SPARE} from './src/foundry.js'
import {model} from './src/modeler.js'
import {cardWords,orders,readCards,shapeWords} from './src/wire.js'
const base=ask(orders.base),CARDS=200,PART=Number(process.argv[2]??0)
// a few numbers of a run have no card, a deal passes them over
const deal=(seed,k)=>{
 const words=ask(orders.card,...base,seed,k)
 return words.length?readCards([1,...words])[0]:null
}
const card=deal(7,20),asked=shapeWords(7,card),said=ask(asked)
assert.deepEqual(ask(asked),said,'the same card gets the same shape')
assert.equal(asked.length,1+5+cardWords(card).length-3,'a question holds all four lines of a card')
// a question that makes no sense gets no answer, never a shape that looks like one
for(const [what,words] of Object.entries({short:asked.slice(0,-3),long:[...asked,0],rank:asked.with(3,4),card:asked.with(2,4096),effect:asked.with(8,128)}))assert.equal(ask(words).length,0,what)

const seen=new Map(),kinds=new Set(),times=[],few=[]
let joints=0,none=0
for(let i=0;i<CARDS;i++){
 const seed=1000+CARDS*PART+i,k=i%5===4?100+i%3:(i*37)%72,dealt=deal(seed,k),name='seed='+seed+' card='+k
 if(!dealt){none++;continue}
 const words=ask(shapeWords(seed,dealt))
 assert.notDeepEqual(words,SPARE,name+' has the spare shape instead of its own')
 const from=performance.now(),m=model(words)
 times.push(performance.now()-from)
 assert(!m.refused,name+' refused='+m.refused+' solid='+m.at)
 assert.equal(m.mended,0,name+' lost a step')
 assert(m.meshes.length>=2&&m.meshes.every(mesh=>mesh.volume>0),name+' parts='+m.meshes.length)
 assert(m.meshes.reduce((n,mesh)=>n+mesh.vertices,0)<9000,name+' is too fine for a card')
 // from the first part a chain of neighbours leads to every other, so nothing floats beside the model
 const boxes=m.meshes.map(mesh=>{
  const low=new Vector3(9,9,9),high=low.clone().negate(),row=m.packed.subarray(mesh.from/2,mesh.from/2+7*mesh.vertices)
  for(let v=0;v<row.length;v+=7){const p=new Vector3(row[v],row[v+1],row[v+2]).divideScalar(14000);low.min(p);high.max(p)}
  return {low,high}
 })
 const apart=(a,b)=>new Vector3(...[0,1,2].map(c=>Math.max(0,a.low.getComponent(c)-b.high.getComponent(c),b.low.getComponent(c)-a.high.getComponent(c)))).length()
 const held=new Set([0])
 for(const j of held)for(const n of boxes.keys())if(apart(boxes[j],boxes[n])<.05)held.add(n)
 if(held.size<boxes.length)few.push(name+' parts='+[...boxes.keys()].filter(n=>!held.has(n)))
 joints+=m.rig.length>0
 seen.set(words.slice(9).join(),name)
 kinds.add(words.slice(6,9).join())
}
assert.deepEqual(few,[],'parts that float')
assert(none<CARDS/50,'no card='+none)
assert.equal(seen.size,CARDS-none,'two cards share a shape')
assert(kinds.size>CARDS/3,'kinds='+kinds.size)
assert(joints>CARDS*.6,'moving='+joints)
times.sort((a,b)=>a-b)
console.log('[shapes] part='+PART+' cards='+CARDS+' none='+none+' kinds='+kinds.size+' moving='+joints+' middle_ms='+times[times.length>>1].toFixed(1)+' late_ms='+times[Math.floor(times.length*.99)].toFixed(1))
