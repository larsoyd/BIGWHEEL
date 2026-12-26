// The shapes that the rules give to cards: built as written, in one piece, and as varied as the cards
import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {SPARE} from './src/foundry.js'
import {model} from './src/modeler.js'
import {cardWords,orders,readCards,seenWords,shapeWords} from './src/wire.js'
import {sights} from './names.mjs'
import {adrift} from './solids.mjs'
// The last two parts take the cards that newer runs invent
const base=ask(orders.base),CARDS=200,PART=Number(process.argv[2]??0),NEW=PART>2
// a few numbers of a run have no card, a deal passes them over
const deal=(seed,k)=>{
 const words=ask(NEW?orders.cast:orders.card,...base,seed,k)
 return words.length?readCards([1,...words])[0]:null
}
const card=deal(7,20),asked=shapeWords(7,card),said=ask(asked)
assert.deepEqual(ask(asked),said,'the same card gets the same shape')
assert.equal(asked.length,1+5+cardWords(card).length-3,'a question holds all four lines of a card')
// a question that makes no sense gets no answer, never a shape that looks like one
for(const [what,words] of Object.entries({short:asked.slice(0,-3),long:[...asked,0],rank:asked.with(3,4),card:asked.with(2,4096),effect:asked.with(8,128)}))assert.equal(ask(words).length,0,what)

// Pressure shows as gauges and valves, a hold as crates, and other cards have neither
const shows=(seed,parts,...marks)=>{const words=ask(seenWords(seed,{k:3,rank:1,parts}));return marks.some(mark=>{const at=sights.indexOf(mark);return [0,2].some(half=>words[half+(at>>5)]/2**(at%32)%2>=1)})}
const [MISS,VALVE,LOADED]=[4,2**44,2**47],line=(does,needs,counts=0)=>({needs,counts,does,size:2})
const share=(parts,...marks)=>Array.from({length:120},(_,i)=>shows(i+1,parts,...marks)).filter(Boolean).length/120
const vessel=[line(96,MISS),line(4,VALVE,27),line(20,16)],cargo=[line(97,MISS),line(4,LOADED,28),line(20,16)],plain=[line(3,MISS),line(4,2),line(20,16)]
const told=[share(vessel,'VALVE'),share(vessel,'GAUGE'),share(cargo,'CASE'),share(plain,'VALVE','GAUGE'),share(plain,'CASE'),share([line(3,LOADED),line(20,16)],'CASE')]
assert(told[0]>.75&&told[1]>.45&&told[2]>.3&&told[3]<.05&&told[4]<.2&&told[5]>.25,'pressure and freight that show='+told.map(n=>n.toFixed(2)))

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
 const loose=adrift(m)
 if(loose.length)few.push(name+' parts='+loose)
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
