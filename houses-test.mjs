// The routes between floors and the dealers: a model for each, with a name that fits it
import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {SPARE} from './src/foundry.js'
import {model} from './src/modeler.js'
import {nameWords,orders,readCards,seenWords,shapeWords} from './src/wire.js'
import {adrift} from './solids.mjs'
import {absent,dealers,routes,sights} from './names.mjs'
const PART=Number(process.argv[2]??0),RUNS=5,FLOORS=11,HOUSE=112,letters=name=>name.toLowerCase().replace(/[^a-z]/g,'')
const base=ask(orders.base),marks=(low,high)=>sights.filter((_,i)=>[low,high][i>>5]/2**(i%32)%2>=1)
const call=(seed,card)=>String.fromCharCode(...ask(nameWords(seed,card)))
const relics=[0,5,11,20,33,40,47,58,66,71,100,101].map(k=>[k,ask(orders.card,...base,41,k)]).filter(([,w])=>w.length).map(([,w])=>readCards([1,...w])[0])
// brown and the two dark inks, which no face may have
const DARK=[2,9,16],shapes=new Set,names=[],spent=[],built=[],things=new Set
const inked=words=>{const end=words.length-8*words[8]-4*words[7];return Array.from({length:words[7]},(_,i)=>({ink:words[end+4*i+1],joint:words[end+4*i+3]}))}
let named=0
// without the rules for names 9014 has two of one name, and a floor of 9015 two that end alike
for(const seed of [...Array.from({length:RUNS},(_,i)=>9100+RUNS*PART+i),9014+PART]){
 const run=new Map(relics.map(card=>[letters(call(seed,card)),'relic '+card.k]))
 for(let site=1;site<=FLOORS;site++){
  const cards=readCards(ask(orders.routes,seed,site)),boss=site===5||site===11,ends=[]
  for(const lead of cards.filter(card=>card.k%4===0)){
   const card={...lead,k:128*site+lead.k},at='seed='+seed+' site='+site+' k='+lead.k
   assert.equal(lead.k>=120,boss,at)
   const began=performance.now(),name=call(seed,card);spent.push(performance.now()-began)
   assert(/^[A-Z][A-Za-z '-]*[a-z]$/.test(name)&&name.length<=22,at+' name='+name)
   assert(!run.has(letters(name)),at+' is called '+name+' like '+run.get(letters(name)))
   run.set(letters(name),at);names.push(name);ends.push(name.split(' ').at(-1))
   const seen=ask(seenWords(seed,card)),there=[...marks(seen[0],seen[1]),...marks(seen[2],seen[3])],read=(boss?dealers:routes)(name)
   assert(read.length,at+' '+name+' is no name for a '+(boss?'dealer':'route'))
   assert(read.some(way=>!absent(way,there).length),at+' '+name+' speaks of what is not on '+there)
   named+=read.some(way=>way.words.some(word=>word.shows.length))
   marks(seen[0],seen[1]).forEach(mark=>things.add(mark))
   const words=ask(shapeWords(seed,card)),from=performance.now(),m=model(words);built.push(performance.now()-from)
   assert.notDeepEqual(words,SPARE,at);assert.deepEqual(ask(shapeWords(seed,card)),words,at)
   assert(!m.refused,at+' refused='+m.refused+' solid='+m.at);assert.equal(m.mended,0,at)
   assert.deepEqual(adrift(m),[],at+' has parts that float')
   assert(m.meshes.reduce((n,mesh)=>n+mesh.vertices,0)<16000,at+' corners='+m.meshes.reduce((n,mesh)=>n+mesh.vertices,0))
   const rig=m.rig.map(j=>({parent:j.parent,axis:j.axis,slides:!!j.slides,way:Math.sign(j.high-j.low)})),hung=n=>m.meshes.some(mesh=>mesh.joint===n)
   if(boss){
    // the cabinet plays every dealer by the same six joints
    assert.deepEqual(rig.slice(0,6).map(j=>j.parent),[0,1,1,3,1,5],at)
    assert.deepEqual(rig.slice(0,6).map(j=>j.axis),[2,1,0,0,0,0],at)
    assert(rig.slice(0,6).every(j=>!j.slides)&&[1,2,3,4,5,6].every(hung),at)
    // a lantern has no face, and its foot comes first
    assert(there.includes('LANTERN')||!DARK.includes(inked(words).find(part=>part.joint===2).ink),at+' has a dark face')
   }else{
    // both leaves of a gate open to the front
    assert.deepEqual(rig.slice(0,2),[{parent:0,axis:1,slides:false,way:-1},{parent:0,axis:1,slides:false,way:1}].map((j,i)=>({...j,way:i?-1:1})),at)
    assert(hung(1)&&hung(2),at)
   }
   shapes.add(words.slice(9).join())
  }
  assert.equal(ends.length,boss?1:2,'seed='+seed+' site='+site)
  assert.equal(new Set(ends).size,ends.length,'seed='+seed+' site='+site+' has two ways that end alike: '+ends)
 }
}
// a relic that is a mask has no dark face either
let masks=0
for(let k=0,seed=500+60*PART;seed<560+60*PART;seed++)for(const card of relics){
 const [low,high]=ask(seenWords(seed,card))
 if(!marks(low,high).includes('MASK'))continue
 masks++;assert(!DARK.includes(inked(ask(shapeWords(seed,card)))[0].ink),'seed='+seed+' card='+card.k+' is a mask with a dark face')
}
assert(masks>4,'masks='+masks)
assert.equal(shapes.size,names.length,'two of them share a shape')
assert(new Set(names).size>names.length*.97,'names='+new Set(names).size)
assert(named>names.length*.3,'names that speak of the model='+named)
assert(things.size>20,'things='+things.size)
const lead=readCards(ask(orders.routes,9100,1))[0]
assert.equal(ask(nameWords(9100,{...lead,k:4096+HOUSE})).length,0,'a floor that no number has')
for(const list of [spent,built])list.sort((a,b)=>a-b)
const late=list=>list[list.length>>1].toFixed(1)+'/'+list.at(-1).toFixed(1)
console.log('[houses] part='+PART+' names='+names.length+' speak='+named+' things='+things.size+' masks='+masks+' name_ms='+late(spent)+' model_ms='+late(built))
