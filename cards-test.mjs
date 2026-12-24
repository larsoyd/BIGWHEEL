// What a card and the window beside it say, for the cards that real seeds deal
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bundled} from './bundled.mjs'
globalThis.document={getElementById:()=>null}
const {aboard,cleared,explain,known,face,pocket,chances,foremost,ledger,strongest,dealt,run,read,write,foresight,ask,names}=await bundled(`
 export {aboard,cleared} from './perf/staged.mjs'
 export {explain} from './src/explain.js'
 export {face,pocket,chances} from './src/cards.js'
 export {foremost,ledger,strongest} from './src/synergy.js'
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

// a long text makes its row taller, three equal rows would let it run over the edge
const tables=[...readFileSync(new URL('src/cards.css',import.meta.url),'utf8').matchAll(/\.synergy ol\{[^}]*grid-template-rows:([^;}]+)/g)].map(m=>m[1])
assert.deepEqual(tables,['repeat(3,minmax(auto,1fr))','repeat(3,minmax(17.6em,auto))'])

// the window names the three relics that matter most to a card, and marks every relic of the run
const mind={seek:words=>ask(words)},eye=foresight(mind)
// A wheel shift turns a miss into a match and activates the low-number bank bonus.
{
 const s=dealt.deal(1),pack=dealt.pack(s,1)
 dealt.take(s,s.choices[0])
 const r=read(s.run),full=dealt.settle({...s},write({...r,build:[...r.build,...pack],entry:{...r.entry,site:3}}))
 const {ties}=eye.insight(full,full.style)
 const row=ledger(full,full.style,ties).rows.find(e=>e.value===200)
 const saved=JSON.stringify(full),why=strip(explain(full,full.style,row))
 for(const part of ['Frosted Impostor','10 wedges','Diamonds count as a match','Wheel 75 (miss)','Match ×2 → 100','Humble Cocktail','60% of 300','+175','275 − 75 = +200'])assert(why.includes(part),why)
 assert.equal(JSON.stringify(full),saved)
}
// Every candidate occupies the next slot in its own projection, even in a four-card pack.
{
 const s=cleared(aboard(1,3,dealt.pack(dealt.deal(1),1)))
 dealt.offer(s,dealt.pack(s))
 const saved=JSON.stringify(s)
 assert.equal(s.choices.length,4)
 for(const id of s.choices){
  const {ties}=eye.insight(s,id)
  const rows=ledger(s,id,ties).rows.filter(e=>e.landing)
  assert(rows.length)
  for(const row of rows){
   const why=strip(explain(s,id,row))
   assert(why.includes('Full build change')&&why.includes(row.big+' chips'),why)
   assert(!/NaN|undefined/.test(why),why)
  }
  assert.equal(JSON.stringify(s),saved)
 }
}
let windows=0,rows=0,harms=0,idle=0,squeezed=0
for(let seed=3;seed<24;seed+=4){
 const s=dealt.deal(seed*31)
 dealt.take(s,s.choices[0])
 const r=read(s.run)
 // five relics from later packs join by hand, which is all that the window needs to know of a run
 const more=[7,12,20,31,45].map(k=>ask(4,dealt.base(),seed*31,k)).filter(w=>w.length)
 const build=more.reduce((list,w)=>{const [k,rank,face,...rest]=w;return [...list,{k,rank,face,parts:[0,1,2,3].map(i=>({needs:rest[4*i],counts:rest[4*i+1],does:rest[4*i+2],size:rest[4*i+3]})).filter(p=>p.does)}]},r.build)
 const full=dealt.settle({...s},write({...r,build,entry:{...r.entry,site:5}}))
 for(const id of [...full.cards,dealt.file(seed*31,build[0].k===2?build[1]:{k:2,rank:0,face:2,parts:[{needs:1,counts:0,does:1,size:1}]})]){
  const {ties}=eye.insight(full,id),{rows:list,marks}=ledger(full,id,ties),others=full.cards.filter(c=>c!==id)
  // every other relic has its mark, in the order of the run
  assert.deepEqual(marks.map(m=>m.id),others);assert(marks.every(m=>['gain','cost',''].includes(m.way)))
  const good=marks.filter(m=>m.way==='gain'),bad=marks.filter(m=>m.way==='cost'),values=list.map(e=>e.value)
  assert.equal(list.length,Math.min(3,good.length+bad.length));assert.deepEqual(values,values.toSorted((a,b)=>b-a),'best first')
  for(const e of list){assert.equal(marks.find(m=>m.id===e.id).way,e.way);assert.equal(e.value>0,e.way==='gain');rows++}
  // what hurts is never left out, and nothing is said twice
  if(bad.length){assert.equal(list.at(-1).way,'cost');harms++;squeezed+=good.length+bad.length>3}
  assert.equal(new Set(list.map(e=>e.id)).size,list.length)
  idle+=marks.length-good.length-bad.length;windows++
  // while nobody knows, no relic is judged
  const early=ledger(full,id,undefined)
  assert.equal(early.rows,null);assert.deepEqual(early.marks,others.map(id=>({id,way:''})))
 }
 // a relic that silences the pick before it says so in both windows
 const last=known(full.cards.at(-1)),hush={k:33,rank:0,face:33,parts:[{needs:1,counts:0,does:1,size:4},{needs:2**29,counts:0,does:72,size:1}]}
 const quiet=dealt.settle({...s},write({...r,build:[...build,hush],entry:{...r.entry,site:5}})),[before,mute]=quiet.cards.slice(-2)
 // on its own with each other, so that no better relic takes the place
 const row=(id,other)=>{const {ties}=eye.insight(quiet,id);return ledger(quiet,id,ties.filter(t=>quiet.cards[t.i]===other)).rows[0]?.effect}
 assert.equal(last.k,known(before).k);assert.equal(row(mute,before),'Stops working');assert.equal(row(before,mute),'Keeps this card from working')
 // the strongest pairs of a run carry the models of the older pairs
 const top=strongest(full,id=>eye.insight(full,id).ties)
 assert(top.length<=6&&top.every((p,i)=>p.gain>=5000&&(!i||p.gain<=top[i-1].gain)&&full.cards.includes(p.a)&&full.cards.includes(p.b)&&p.a!==p.b))
 assert.equal(new Set(top.map(p=>p.name)).size,top.length);assert.equal(new Set(top.map(p=>[p.a,p.b].sort().join())).size,top.length)
 assert(top.every(p=>names.includes(p.name)))
}
// of many relics the best and the worst are the ones to read, and what hurts keeps its place
for(const [all,told] of [[[5,4,3,2],[5,4,3]],[[2,5,-1,4,3],[5,4,-1]],[[-9,5,-1,-2],[5,-2,-9]],[[-1,-9,-3,-2],[-2,-3,-9]],[[-1,2],[2,-1]],[[],[]]])
 assert.deepEqual(foremost(all.map(value=>({value}))).map(e=>e.value),told)
assert(rows>60&&idle>0&&harms>8&&squeezed>0,'rows='+rows+' idle='+idle+' harms='+harms+' squeezed='+squeezed)
console.log('[cards] ok cards='+cards+' windows='+windows+' rows='+rows+' harms='+harms+' idle='+idle)
