// What a card and the window beside it say, for the cards that real seeds deal
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
globalThis.document={getElementById:()=>null}
const {known,face,pocket,chances,ledger,strongest,dealt,run,read,write,foresight,ask,names}=await bundled(`
 export {face,pocket,chances} from './src/cards.js'
 export {ledger,strongest} from './src/synergy.js'
 export * as dealt from './src/dealt.js'
 export {known} from './src/dealt.js'
 export * as run from './src/run.js'
 export {read,write} from './src/wire.js'
 export {foresight} from './src/foresight.js'
 export {ask} from './src/engine.js'
 export {names} from './src/prizes.js'`)
const strip=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
const at=(html,text)=>{const i=strip(html).indexOf(text);assert(i>=0,'"'+text+'" is not on the card: '+strip(html));return i}

let cards=0
const signs={1:['gain','+'],0:['twist','±'],[-1]:['cost','−']},met={gain:0,twist:0,cost:0}
for(let seed=1;seed<60;seed++){
 let s=dealt.deal(seed*977)
 const styles=[...s.choices]
 dealt.take(s,styles[seed%3])
 const ids=[...styles,...dealt.pack({...s,run:s.run},0,0).map(c=>dealt.file(seed*977,c))]
 for(const id of ids){
  const {name,lines,rank,model}=run.card(id),html=face(id,{badge:'2',goal:'Clear next floor',odds:{now:620000,after:710000}})
  const kind=run.tiers[rank]+(styles.includes(id)?' playstyle':' relic')
  // name, then rarity and type, then a line for each effect, then what the card does to the odds
  let last=at(html,name)
  for(const text of [kind,...lines.map(l=>signs[l.sign][1]+' '+l.text),'Clear next floor 62% → 71%']){
   const now=at(html,text);assert(now>last,text+' comes too early');last=now
  }
  assert.equal(html.match(/class="effect /g).length,lines.length)
  for(const {sign} of lines){const [css]=signs[sign];assert(html.includes('class="effect '+css+'"'));met[css]++}
  if(rank===3)assert(lines.every(l=>l.sign===1),name+' is Legendary and has a cost')
  // a playstyle has no pick before it, so what it does to a relic is said of the first one
  const deck=known(id).parts.findIndex(p=>[55,56,57,72].includes(p.does))
  if(deck>=0){assert.match(lines[deck].text,styles.includes(id)?/first relic/:/pick before it/);met.deck=(met.deck??0)+1}
  assert(html.includes('data-model="'+names.indexOf(model)+'"')&&names.includes(model));assert(html.includes('class="face grade g'+rank+'"'))
  cards++
 }
}
assert(met.gain>200&&met.cost>100&&met.twist>5&&met.deck>20,JSON.stringify(met))
// a card of an older run has one line and the pairs that it completes
const old=pocket('key',{key:1,more:[{sign:1,text:'Skeleton Crew with Loaded Dice: Nudges add 100 chips.'}]})
assert.match(strip(old),/^Skeleton Key Rare relic \+ Get a second nudge on each floor\. \+ Skeleton Crew with Loaded Dice/)
assert.match(old,/<button class="face grade g1" data-action="take-key" aria-keyshortcuts="1" disabled aria-hidden="true"/);assert(!old.includes('Clear'))

// figures that are not there yet, that nobody can tell, better, worse and the same
const seen=odds=>[strip(chances(odds)),chances(odds).match(/<b class="(\w+)"/)[1]]
assert.deepEqual(seen({now:undefined,after:undefined}),['… → …','even']);assert.deepEqual(seen(),['… → …','even'])
assert.deepEqual(seen({now:500000,after:null}),['50% → ?','even'])
assert.deepEqual(seen({now:620000,after:710000}),['62% → 71%','gain']);assert.deepEqual(seen({now:620000,after:610000}),['62% → 61%','cost'])
assert.deepEqual(seen({now:620000,after:620400}),['62% → 62%','even'])

// the window has each thing in the run once, the best match first
const mind={seek:words=>ask(words)},eye=foresight(mind)
let windows=0,rows=0,apart=0,priced=0
for(let seed=3;seed<24;seed+=4){
 const s=dealt.deal(seed*31)
 dealt.take(s,s.choices[0])
 const r=read(s.run)
 // five relics from later packs join by hand, which is all that the window needs to know of a run
 const more=[7,12,20,31,45].map(k=>ask(4,dealt.base(),seed*31,k)).filter(w=>w.length)
 const build=more.reduce((list,w)=>{const [k,rank,face,...rest]=w;return [...list,{k,rank,face,parts:[0,1,2,3].map(i=>({needs:rest[4*i],counts:rest[4*i+1],does:rest[4*i+2],size:rest[4*i+3]})).filter(p=>p.does)}]},r.build)
 const full=dealt.settle({...s},write({...r,build,entry:{...r.entry,site:5}}))
 for(const id of [...full.cards,dealt.file(seed*31,build[0].k===2?build[1]:{k:2,rank:0,face:2,parts:[{needs:1,counts:0,does:1,size:1}]})]){
  const {ties}=eye.insight(full,id),list=ledger(full,id,ties),others=full.cards.filter(c=>c!==id)
  assert.deepEqual([...list.rows.map(e=>e.id),...list.apart].sort(),[...others].sort())
  const gains=list.rows.map(e=>e.gain)
  assert.deepEqual(gains.filter(n=>n!==null),gains.filter(n=>n!==null).sort((a,b)=>b-a),'best first')
  for(const e of list.rows){
   assert(e.text,'a row without a reason');assert.match(e.change,/^([+−](<0\.1|\d+(\.\d)?)%|0%|\?)$/)
   assert.equal(e.way,e.change==='0%'||e.change==='?'?'even':e.change[0]==='+'?'gain':'cost');rows++
   // a row with a sum also says how many chips the two bring beyond each alone
   assert.equal(!!e.sum,!!e.chips);if(e.chips){assert.match(e.chips,/^[+−]\d{1,3}(,\d{3})* chips$/);assert(e.gain===null||Math.abs(e.gain)<500||e.chips[0]===(e.gain>0?'+':'−'),e.change+' '+e.chips);priced++}
  }
  apart+=list.apart.length;windows++
  // while nobody knows, everything is listed in the order of the run
  const early=ledger(full,id,undefined)
  assert.deepEqual(early.rows.map(e=>[e.id,e.change,e.text]),others.map(id=>[id,'…','']));assert.equal(early.apart.length,0)
 }
 // a relic that silences the pick before it says so in both windows, whatever it does to the odds
 const last=known(full.cards.at(-1)),hush={k:33,rank:0,face:33,parts:[{needs:1,counts:0,does:1,size:4},{needs:2**29,counts:0,does:72,size:1}]}
 const quiet=dealt.settle({...s},write({...r,build:[...build,hush],entry:{...r.entry,site:5}})),[before,mute]=quiet.cards.slice(-2)
 const row=(id,other)=>ledger(quiet,id,eye.insight(quiet,id).ties).rows.find(e=>e.id===other)?.text
 assert.equal(last.k,known(before).k);assert.match(row(mute,before),/^Stops working/);assert.match(row(before,mute),/^Keeps it from working/)
 assert.match(ledger(full,dealt.file(seed*31,hush),eye.insight(full,dealt.file(seed*31,hush)).ties).rows.find(e=>e.id===before).text,/^Stops working/)
 // the strongest pairs of a run carry the models of the older pairs
 const top=strongest(full,id=>eye.insight(full,id).ties)
 assert(top.length<=6&&top.every((p,i)=>p.gain>=5000&&(!i||p.gain<=top[i-1].gain)&&full.cards.includes(p.a)&&full.cards.includes(p.b)&&p.a!==p.b))
 assert.equal(new Set(top.map(p=>p.name)).size,top.length);assert.equal(new Set(top.map(p=>[p.a,p.b].sort().join())).size,top.length)
 assert(top.every(p=>names.includes(p.name)))
}
assert(rows>60&&apart>0&&priced>40,'rows='+rows+' apart='+apart)
console.log('[cards] ok cards='+cards+' windows='+windows+' rows='+rows+' apart='+apart)
