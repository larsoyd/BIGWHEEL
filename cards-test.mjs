// What a card and the window beside it say, for the cards that real seeds deal
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
globalThis.document={getElementById:()=>null}
const {aboard,cleared,known,face,pocket,chances,effect,tray,bondOf,gauge,strongest,signed,dealt,run,read,write,foresight,ask,names,glyph,lines,lens}=await bundled(`
 export {aboard,cleared} from './perf/staged.mjs'
 export {face,pocket,chances,effect,tray} from './src/cards.js'
 export {bondOf,gauge,strongest} from './src/synergy.js'
 export {signed} from './src/worth.js'
 export {glyph} from './src/glyphs.js'
 export {lines} from './src/words.js'
 export * as lens from './src/lens.js'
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

// only what says how much stands out, never a number that names a wedge or a spin
const bold=text=>[...effect({sign:1,icon:'',text}).matchAll(/<b>(.*?)<\/b>/g)].map(m=>m[1])
for(const [text,...told] of [['Misses pay ×3','×3'],['Matches cost 100 chips','100'],['Spades add 1½ to the multiplier','1½'],['Nudged spins cost 10% of this floor’s chips','10%'],
 ['Numbers up to 50 pay 75 more','75'],['Every second spin pays ×2','×2'],['Numbers from 100 up come up twice as often'],['All numbers move 12 wedges on, suits stay','12']])assert.deepEqual(bold(text),told,text)

// every number on the wheel fits its wedge and stays as large as it can be
for(const [text,wide] of [['+5',.849],['−25',1.299],['+1,225',2.404],['+12.5k',2.397]]){
 // the widths of the display face as the browser measures them
 for(const room of [12,25,40]){const size=+lens.sized(text,room,20);assert(size<=20&&size*wide<=room+.2&&(size===20||size*wide>room-.4),text+' at '+size+' in '+room)}
}

// the window and the cards show the same sums, and they add up
const mind={seek:words=>ask(words)},eye=foresight(mind),number=text=>+text.replace('−','-').replace('+','').replaceAll(',','')
let windows=0,mates=0,harms=0,bars=0
for(let seed=3;seed<24;seed+=4){
 const s=dealt.deal(seed*31)
 dealt.take(s,s.choices[0])
 const r=read(s.run)
 // five relics from later packs join by hand, which is all that the window needs to know of a run
 const more=[7,12,20,31,45].map(k=>ask(4,dealt.base(),seed*31,k)).filter(w=>w.length)
 const build=more.reduce((list,w)=>{const [k,rank,face,...rest]=w;return [...list,{k,rank,face,parts:[0,1,2,3].map(i=>({needs:rest[4*i],counts:rest[4*i+1],does:rest[4*i+2],size:rest[4*i+3]})).filter(p=>p.does)}]},r.build)
 const full=dealt.settle({...s},write({...r,build,entry:{...r.entry,site:5}})),goal=run.sheet(full).goal
 for(const id of [...full.cards,dealt.file(seed*31,build[0].k===2?build[1]:{k:2,rank:0,face:2,parts:[{needs:1,counts:0,does:1,size:1}]})]){
  const told=bondOf(full,id,eye.insight(full,id)),text=strip(tray(told)),shown=[...text.matchAll(/[+−][\d,]+|\b0\b/g)].map(m=>number(m[0]))
  // the three that matter most, the strongest first, each once and never the card itself
  assert.equal(shown[0],told.brings);assert.deepEqual(shown.slice(1),told.mates.slice(0,3).map(m=>m.value))
  assert(told.mates.every((m,i,all)=>full.cards.includes(m.id)&&m.id!==id&&(!i||Math.abs(m.value)<=Math.abs(all[i-1].value))))
  assert.equal(new Set(told.mates.map(m=>m.id)).size,told.mates.length)
  assert(text.startsWith(told.text));assert.equal(tray(told).split('class="mate ').length-1,Math.min(3,told.mates.length))
  // the bar never leaves its frame, and what it says adds up
  const html=gauge(told,goal),said=strip(html),widths=[...html.matchAll(/width:([\d.]+)%/g)].map(m=>+m[1]),[all,alone,combos]=[...said.matchAll(/([+−]?[\d,]+) (?=chips a floor|on its own|with your relics)/g)].map(m=>number(m[1]))
  assert.equal(all,told.brings);assert.equal(alone+combos,all,said);assert(widths.every(n=>n>=0)&&widths.reduce((a,b)=>a+b)<=100.2,html);bars++
  const [before,after]=/Average floor ([\d,]+) → ([\d,]+)/.exec(said).slice(1).map(number);assert.equal(after-before,all)
  mates+=told.mates.length;harms+=told.mates.filter(m=>m.value<0).length;windows++
  assert(!/undefined|NaN/.test(html+tray(told)))
 }
 assert.match(tray(undefined),/Checking your relics/);assert.match(tray(null),/Nobody can tell/)
 // every line of a card has a picture that is there
 for(const id of full.cards)for(const l of lines(known(id).parts,known(id).k>99))assert(l.icon&&glyph(l.icon),l.text)
 // the strongest pairs of a run carry the models of the older pairs
 const top=strongest(full,id=>eye.ties(full,id,0))
 assert(top.length<=6&&top.every((p,i)=>p.gain>=5000&&(!i||p.gain<=top[i-1].gain)&&full.cards.includes(p.a)&&full.cards.includes(p.b)&&p.a!==p.b))
 assert.equal(new Set(top.map(p=>p.name)).size,top.length);assert.equal(new Set(top.map(p=>[p.a,p.b].sort().join())).size,top.length)
 assert(top.every(p=>names.includes(p.name)))
}
// in a pack each candidate takes the next place of its own build, also the fourth
{
 const s=cleared(aboard(1,3,dealt.pack(dealt.deal(1),1)))
 dealt.offer(s,dealt.pack(s));assert.equal(s.choices.length,4)
 for(const id of s.choices)assert(bondOf(s,id,eye.insight(s,id)).mates.every(m=>s.cards.includes(m.id)))
}
assert(mates>60&&harms>8,'mates='+mates+' harms='+harms)
console.log('[cards] ok cards='+cards+' windows='+windows+' mates='+mates+' harms='+harms+' bars='+bars)
