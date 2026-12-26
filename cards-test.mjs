// What a card and the window beside it say, for the cards that real seeds deal
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
globalThis.document={getElementById:()=>null}
const {aboard,cleared,known,receipt,face,pocket,chances,effect,own,payout,rail,row,bondOf,gauge,strongest,signed,dealt,run,read,write,foresight,ask,names,glyph,lines,named,FIRST}=await bundled(`
 export {aboard,cleared} from './perf/staged.mjs'
 export {receipt} from './src/lens.js'
 export {face,pocket,chances,effect,own,payout,rail,row} from './src/cards.js'
 export {bondOf,gauge,strongest} from './src/synergy.js'
 export {signed} from './src/worth.js'
 export {glyph} from './src/glyphs.js'
 export {lines,named} from './src/words.js'
 export * as dealt from './src/dealt.js'
 export {known} from './src/dealt.js'
 export * as run from './src/run.js'
 export {read,write} from './src/wire.js'
 export {foresight} from './src/foresight.js'
 export {ask} from './src/engine.js'
 export {names} from './src/prizes.js'
 export {FIRST} from './src/foundry.js'`)
const strip=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
const at=(html,text)=>{const i=strip(html).indexOf(text);assert(i>=0,'"'+text+'" is not on the card: '+strip(html));return i}

let cards=0
const part=+(process.argv[2]??0)
const signs={1:['gain','+'],0:['twist','±'],[-1]:['cost','−']},met={gain:0,twist:0,cost:0}
for(let seed=1+part;seed<60;seed+=2){
 let s=dealt.deal(seed*977)
 const styles=[...s.choices]
 dealt.take(s,styles[seed%3])
 const ids=[...styles,...dealt.pack({...s,run:s.run},0,0).map(c=>dealt.file(seed*977,c))]
 for(const id of ids){
  const {name,lines,rank,model}=run.card(id),html=face(id,{prior:styles.includes(id)?'':'Lucky Star',badge:'2',goal:'Clear next floor',odds:{now:620000,after:710000}})
  const kind=run.tiers[rank]
  // the number of a key needs the room that the word for a playstyle takes
  assert.equal(face(id).includes(kind+' playstyle<'),styles.includes(id));assert(!html.includes('playstyle<'))
  // rarity and type, then the name, a line for each effect and what the card does to the odds
  let last=at(html,kind)
  for(const text of [name,...lines.map(l=>signs[l.sign][1]+' '+[l.head,...l.say].map(t=>named(t,styles.includes(id)?'':'Lucky Star',styles.includes(id))).join(' ')),'Clear next floor 62% → 71%']){
   const now=at(html,text);assert(now>last,text+' comes too early');last=now
  }
  assert.equal(html.match(/class="effect /g).length,lines.length)
  for(const {sign} of lines){const [css]=signs[sign];assert(html.includes('class="effect '+css+'"'));met[css]++}
  if(rank===3)assert(lines.every(l=>l.sign===1),name+' is Legendary and has a cost')
  // without a deck around it a playstyle speaks of the first relic and a relic of the one before it
  const deck=known(id).parts.findIndex(p=>[55,56,57,72].includes(p.does))
  if(deck>=0){assert.match(lines[deck].text,styles.includes(id)?/first relic/i:/relic before it/i);met.deck=(met.deck??0)+1}
  assert(html.includes('data-model="'+model+'"')&&model>=FIRST);assert(html.includes('class="face grade g'+rank+'"'))
  cards++
 }
}
assert(met.gain>100&&met.cost>50&&met.twist>2&&met.deck>10,JSON.stringify(met))
// a card of an older run has one line and the pairs that it completes
const old=pocket('key',{key:1,more:[{sign:1,text:'Skeleton Crew with Loaded Dice: Nudges add 100 chips.'}]})
assert.match(strip(old),/^1? ?Rare Skeleton Key \+ Get a second nudge on each floor\. \+ Skeleton Crew with Loaded Dice/)
assert.match(old,/<button class="face grade g1" data-action="take-key" aria-keyshortcuts="1" disabled aria-hidden="true"/);assert(!old.includes('Clear'))

// figures that are not there yet, that nobody can tell, better, worse and the same
const seen=odds=>[strip(chances(odds)),chances(odds).match(/<b class="(\w+)"/)[1]]
assert.deepEqual(seen({now:undefined,after:undefined}),['… → …','even']);assert.deepEqual(seen(),['… → …','even'])
assert.deepEqual(seen({now:500000,after:null}),['50% → ?','even'])
assert.deepEqual(seen({now:620000,after:710000}),['62% → 71%','gain']);assert.deepEqual(seen({now:620000,after:610000}),['62% → 61%','cost'])
assert.deepEqual(seen({now:620000,after:620400}),['62% → 62%','even'])

// only what says how much stands out, never a number that names a wedge or a spin
const bold=text=>[...effect({sign:1,icon:'',text}).matchAll(/<b>(.*?)<\/b>/g)].map(m=>m[1])
for(const [text,...told] of [['Misses pay ×3','×3'],['Matches cost 100 chips','100'],['Spades add 1½ to the multiplier','1½'],['Nudged spins cost 10% of your floor chips','10%'],['Targets 5% higher','5%'],
 ['Numbers up to 50 pay 75 more','75'],['Every second spin pays ×2','×2'],['Numbers from 100 up come up twice as often'],['All numbers move 12 wedges on, suits stay','12']])assert.deepEqual(bold(text),told,text)

// however large the numbers are, they fit beside each other, and what is left out is in the last one
for(const values of [[5],[-13650,900],[12,11,10,9],[12,11,10,9,8],[-13650,-12400,11800,-10300,9100],[-113650,112400,-111800,110300,-99100,5]]){
 const {cells,wide}=row(values.map(value=>({id:'key',value})))
 assert(wide<=12&&cells.length<=4&&cells.length>=Math.min(2,values.length),values+' '+wide)
 assert.equal(cells.reduce((sum,c)=>sum+c.value,0),values.reduce((sum,n)=>sum+n,0))
}

// the window and the cards show the same sums, and they add up
const mind={seek:words=>ask(words)},eye=foresight(mind),number=text=>+text.replace('−','-').replace('+','').replaceAll(',','')
let windows=0,mates=0,harms=0,boards=0
for(let seed=3+4*part;seed<24;seed+=8){
 const s=dealt.deal(seed*31)
 dealt.take(s,s.choices[0])
 const r=read(s.run)
 // five relics from later packs join by hand, which is all that the window needs to know of a run
 const more=[7,12,20,31,45].map(k=>ask(4,dealt.base(),seed*31,k)).filter(w=>w.length)
 const build=more.reduce((list,w)=>{const [k,rank,face,...rest]=w;return [...list,{k,rank,face,parts:[0,1,2,3].map(i=>({needs:rest[4*i],counts:rest[4*i+1],does:rest[4*i+2],size:rest[4*i+3]})).filter(p=>p.does)}]},r.build)
 const full=dealt.settle({...s},write({...r,build,entry:{...r.entry,site:5}})),goal=run.sheet(full).goal
 for(const id of [...full.cards,dealt.file(seed*31,build[0].k===2?build[1]:{k:2,rank:0,face:2,parts:[{needs:1,counts:0,does:1,size:1}]})]){
  const told=bondOf(full,id,eye.insight(full,id)),html=payout(told)+own(told)+rail(told),text=strip(html),shown=[...text.matchAll(/[+−][\d,]+|\b0\b/g)].map(m=>number(m[0]))
  // the three that matter most, the strongest first, each once and never the card itself
  const [brings,alone=0,combos=0,...each]=shown,add=list=>list.reduce((sum,n)=>sum+n,0)
  assert.equal(brings,told.brings);assert(each.length<=4&&(each.length===told.mates.length||/\d+ more/.test(text)),text)
  // a player who adds up what the card shows comes to the numbers that it shows
  if(told.mates.length){assert.equal(alone+combos,brings,text);assert.equal(add(each),combos,text)}
  const whole=each.length===told.mates.length?each:each.slice(0,-1);assert.deepEqual(whole,told.mates.slice(0,whole.length).map(m=>m.value))
  assert(told.mates.every((m,i,all)=>full.cards.includes(m.id)&&m.id!==id&&(!i||Math.abs(m.value)<=Math.abs(all[i-1].value))))
  assert.equal(new Set(told.mates.map(m=>m.id)).size,told.mates.length)
  assert(text.includes(told.text));assert.equal(html.split('class="mate ').length-1,each.length)
  // the floor grows by what the card says, and its target stands beside it
  const board=strip(gauge(told,goal)),[before,after,target]=/Floor without it ([\d,]+) Floor with it ([\d,]+) Target ([\d,]+)/.exec(board).slice(1).map(number)
  assert.equal(after-before,told.brings,board);assert.equal(target,goal);boards++
  mates+=told.mates.length;harms+=told.mates.filter(m=>m.value<0).length;windows++
  assert(!/undefined|NaN/.test(html+board))
 }
 // one floor has one number, whichever card of the pack or relic of the run is looked at
 const about=ids=>ids.map(id=>bondOf(full,id,eye.insight(full,id))),pack=dealt.pack({...s,run:s.run},0,0).map(c=>dealt.file(seed*31,c)).filter(id=>!full.cards.includes(id))
 assert(pack.length>1);assert.equal(new Set(about(pack).map(t=>t.floor-t.brings)).size,1);assert.equal(new Set(about(full.cards).map(t=>t.floor)).size,1)
 assert.match(payout(undefined),/Checking relics/);assert.match(payout(null),/Nobody can tell/);assert.equal(rail(null),'')
 // the place of the relics is held from the start, without a number to see
 assert.match(rail(),/^<span class="pending">.*class="mates"/)
 // every line of a card has a picture that is there
 for(const id of full.cards)for(const l of lines(known(id).parts,known(id).k>99))assert(l.icon&&glyph(l.icon),l.text)
 // the strongest pairs of a run carry the models of the older pairs
 const top=strongest(full,id=>eye.ties(full,id,0))
 assert(top.length<=6&&top.every((p,i)=>p.gain>=5000&&(!i||p.gain<=top[i-1].gain)&&full.cards.includes(p.a)&&full.cards.includes(p.b)&&p.a!==p.b))
 assert.equal(new Set(top.map(p=>p.name)).size,top.length);assert.equal(new Set(top.map(p=>[p.a,p.b].sort().join())).size,top.length)
 assert(top.every(p=>names.includes(p.name)))
}
// a long chain keeps the card itself and the largest steps that fit, and counts the others
{
 const chain=(n,long='')=>receipt({view:{turn:0,pick:0},face:100,steps:Array.from({length:n},(_,i)=>({id:'c'+i,sign:'+'+(i+1)+long,total:100+(i+1)*(i+2)/2})),pay:500,was:100,name:id=>id,mine:'c0'})
 const signs=html=>[...html.matchAll(/<b>\+(\d+)(?:,000)?<\/b>/g)].map(m=>+m[1])
 assert.deepEqual(signs(chain(7)),[1,2,3,4,5,6,7]);assert.doesNotMatch(chain(7),/more</)
 assert.deepEqual(signs(chain(10)),[1,4,5,6,7,8,9,10]);assert.match(chain(10),/>2 more</)
 assert.deepEqual(signs(chain(10,',000')),[1,8,9,10]);assert.match(chain(10,',000'),/>6 more</)
}
// in a pack each candidate takes the next place of its own build, also the fourth
{
 const s=cleared(aboard(1,3,dealt.pack(dealt.deal(1),1)))
 dealt.offer(s,dealt.pack(s));assert.equal(s.choices.length,4)
 for(const id of s.choices)assert(bondOf(s,id,eye.insight(s,id)).mates.every(m=>s.cards.includes(m.id)))
}
assert(mates>30&&harms>4,'mates='+mates+' harms='+harms)
console.log('[cards] ok part='+part+' cards='+cards+' windows='+windows+' mates='+mates+' harms='+harms+' boards='+boards)
