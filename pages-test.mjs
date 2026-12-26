// Every page of the game's dialog, for runs of both kinds and in every state that shows it
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
Object.assign(globalThis,{document:{getElementById:()=>null},location:{protocol:'file:'},ResizeObserver:class{}})
const {pages,looks,picker,front,dealt,run,practiceRun,names,FIRST,made,SPARE,aboard,cleared,relic,rule,underway,won,sill,tallies,threat,gauges,wire,named}=await bundled(`
 export {named} from './src/words.js'
 export {pages,looks} from './src/pages.js'
 export {picker,front} from './src/lobby.js'
 export * as dealt from './src/dealt.js'
 export * as run from './src/run.js'
 export {practiceRun} from './src/session.js'
 export {aboard,cleared,relic,rule,underway,won} from './perf/staged.mjs'
 export {sill,tallies,threat} from './src/ways.js'
 export {gauges} from './src/house.js'
 export * as wire from './src/wire.js'
 export {names} from './src/prizes.js'
 export {FIRST,made,SPARE} from './src/foundry.js'`)
const strip=html=>html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim(),count=(html,part)=>html.split(part).length-1
const dice=seed=>()=>{
 seed=seed+0x6d2b79f5|0
 let t=Math.imul(seed^seed>>>15,1|seed)
 t=t+Math.imul(t^t>>>7,61|t)^t
 return ((t^t>>>14)>>>0)/2**32
}
let shown=0
function open(what,s,more={}){
 const page=pages[what]({s,config:{enabled:true,music:true},choir:true,fast:false,soft:false,filter:-1,pairs:[],...more}),all=page.head+(page.sub??'')+page.body
 assert(page.head&&page.body,what)
 assert(!/undefined|NaN|\[object|null/.test(all),what+' shows '+/.{0,60}(undefined|NaN|\[object|null).{0,60}/.exec(all)?.[0])
 for(const [,i] of all.matchAll(/data-model="(-?\d+)"/g))assert(i>=FIRST?made(+i).words.length>SPARE.length:names[i],what+' shows a model that does not exist')
 for(const tag of ['div','button','span','p','b','em','ol','li','aside'])assert.equal(count(all,'<'+tag+'>')+count(all,'<'+tag+' '),count(all,'</'+tag+'>'),what+' leaves a '+tag+' open')
 // the width of a hand comes from the number of cards that its table names
 if(all.includes('class="table"'))assert.equal(+/class="table" style="--cards:(\d)"/.exec(all)?.[1],count(all,'class="pocket'),what+' does not say how many cards it holds')
 shown++
 return {...page,text:strip(page.body),all}
}
const fmt=new Intl.NumberFormat('en-US').format,told=n=>'<div class="value '+(n>0?'gain">+':n<0?'cost">−':'">')+fmt(Math.abs(n))+'</div>'
const rng=dice(5),random=n=>Math.floor(rng()*n),name=id=>run.card(id).name
// a dealt run, page by page
for(let seed=1;seed<14;seed++){
 let s=dealt.deal(seed*131)
 // the three playstyles before the run starts
 const lobby=picker(s.choices,true)
 assert.equal(count(lobby,'data-action="pick-'),3);for(const id of s.choices)assert(strip(lobby).includes(name(id)))
 assert.match(strip(lobby),/for the whole run/);assert.match(strip(lobby),/replaces your current run/);assert(!strip(picker(s.choices,false)).includes('replaces'))
 assert.equal(count(picker([],false),'pocket blank'),3)
 for(const dealt of [[],s.choices])assert.match(picker(dealt,false),/<button disabled[^>]*data-door="start"/,'a run starts with a playstyle')
 run.pick(s,s.choices[seed%3])
 assert(strip(front(s,true,'')).includes(name(s.style)))
 for(let floor=0;floor<5;floor++){
  for(let i=0;i<40&&['ready','chance','escape'].includes(s.phase);i++){
   if(s.phase!=='ready'){const d=[-1,1].find(d=>run.preview(s,d).valid);s=run.shove(s,d);continue}
   if(run.secured(s)){run.cashOut(s);break}
   if(run.sheet(s).veiled)s=run.glimpse(s,random)
   s=Array.from({length:20},()=>run.launch(s,random)).sort((a,b)=>(b.phase!=='lost')-(a.phase!=='lost')||b.bank-a.bank)[0]
   const stats=open('stats',s),r=s.prev
   if(!r.skull){
    assert(stats.text.includes(fmt(r.points)));assert(stats.body.includes(told(s.bank-r.before.bank)))
    for(const e of r.steps)assert(stats.text.includes(dealt.nameOf(e.id)+' '+e.sign),e.id+e.sign+' is missing in '+stats.text)
   }
  }
  const mine=open('relics',s)
  // the playstyle first, then each relic, and a full card with its window for the one looked at
  assert.deepEqual([...mine.body.matchAll(/data-action="look-([^"]+)"/g)].map(m=>m[1]),s.cards)
  const rows=mine.body.split('class="entry">').slice(1)
  assert.equal(rows.length,s.cards.length)
  rows.forEach((row,i)=>{
   const {name,lines}=run.card(s.cards[i]),entry=row.split('</button>')[0]
   assert(entry.includes('<b>'+name+'</b>'))
   assert(entry.includes('<small>'+(i?run.tiers[run.card(s.cards[i]).rank]:'Playstyle')+'</small>'))
   // a card that acts on another names it: the pick before, or the first relic for a playstyle
   const other=s.cards.length<2?'':run.card(s.cards[i?i-1:1]).name
   for(const {head,say} of lines){const told=[head,...say].map(t=>named(t,other,!i)).join(' ');assert(strip(entry).includes(told),told)}
   assert.equal(count(entry,'class="glyph"'),lines.length)
  })
  assert.equal(count(mine.body,'Clear odds'),1);assert.equal(count(mine.body,'class="face '),1);assert.equal(count(mine.body,'class="synergy"'),1);assert.equal(looks('relics',s,'',-1),s.style)
  if(s.rel[0]){
   assert.equal(looks('relics',s,s.rel[0],-1),s.rel[0])
   assert(open('relics',s,{looked:s.rel[0]}).body.includes('data-chance="'+s.rel[0]+'"'))
  }
  if(!['clear','passage'].includes(s.phase))break
  assert.match(open('draft',s,{pending:true}).body,/pocket blank/)
  dealt.offer(s,dealt.pack(s))
  const deal=open('draft',s)
  assert.deepEqual([...deal.body.matchAll(/data-bond="([^"]+)"/g)].map(m=>m[1]),s.choices)
  assert.equal(count(deal.body,'data-take'),1)
  assert.deepEqual([...deal.body.matchAll(/data-action="take-([^"]+)"/g)].map(m=>m[1]),s.choices)
  assert.equal(count(deal.body,'Clear odds'),s.choices.length);assert.equal(count(deal.body,'class="synergy"'),1);assert.equal(deal.back,false)
  const next=run.sheet(s).next
  if(s.reroll)assert(deal.text.includes('Reroll · '+s.reroll+' left'))
  const passed=s.choices.find(id=>!dealt.known(id).parts.some(p=>p.does===32||p.does===64)),left=s.choices.find(id=>id!==passed)
  run.pick(s,passed??s.choices[random(s.choices.length)])
  if(passed&&s.phase==='ready'){
   assert.equal(run.targetFor(s),next,'the pack told another target')
   assert.match(open('gallery',s,{looked:left}).text,/Passed on.*Clear odds/)
  }
  // the gallery has only what this run has offered, whether it was taken or not
  const gallery=open('gallery',s),listed=[...gallery.body.matchAll(/data-action="look-([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(listed.toSorted(),dealt.offered(s).toSorted());assert(s.rel.every(id=>listed.includes(id)))
  const rank=random(4),some=[...open('gallery',s,{filter:rank}).body.matchAll(/data-action="look-([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(some.toSorted(),dealt.offered(s).filter(id=>run.rarity(id)===rank).toSorted())
 }
 open('artifacts',s,{pairs:s.rel[0]?[{a:s.style,b:s.rel[0],gain:12000,name:'Supernova'}]:[]})
 if(s.rel[0])assert(strip(open('artifact-3',s,{pairs:[{a:s.style,b:s.rel[0],gain:12000,name:'Supernova'}]}).body).includes(name(s.rel[0])))
 for(const what of ['help','nudge','settings','credits','debug','ports'])open(what,s)
 for(const lives of [0,1]){
  const end=open('lost',{...s,phase:'lost',lives,prev:{...s.prev,skull:true}})
  assert.equal(end.body.includes('data-action="revive"'),!!lives);assert.equal(end.head,'Skull took the '+(lives?'floor':'run'))
 }
 assert.equal(open('lost',{...s,phase:'lost',prev:{...s.prev,skull:false}}).head,'Out of spins')
 // the pack says how many cards may still be taken
 const three=s.choices.length===3?s.choices:s.cards.concat(s.cards,s.cards).slice(0,3)
 for(const [picks,again,head,hint] of [[1,false,'Pick a relic','Pick one to keep · 1 / 2 / 3'],[2,false,'Pick two relics','Pick two to keep · 1 / 2 / 3'],[3,false,'Pick three relics','Pick three to keep · 1 / 2 / 3'],[1,true,'Pick one more','Pick one to keep · 1 / 2 / 3'],[2,true,'Pick two more','Pick two to keep · 1 / 2 / 3']]){
  const pack=open('draft',{...s,stage:1,floor:2,phase:'draft',picks,choices:three},{again})
  assert.equal(pack.head,head);assert.equal(pack.hint,hint)
 }
 const end=open('won',{...s,phase:'won',wins:3});assert.match(end.text,/Wins 3/);assert(end.body.includes('data-action="restart"'))
}
// packs of two and four lie on the table as wide before they are known as after
for(const [does,width] of [[69,2],[49,4]]){
 const s=cleared(aboard(14+width,3,[relic(4,rule(does,1))]))
 assert.equal(count(open('draft',s,{pending:true}).body,'pocket blank'),width)
 dealt.offer(s,dealt.pack(s));assert.equal(count(open('draft',s).body,'data-action="take-'),width)
}
// the ways to the next floor: each names its rules, its price and the floor that both lead to
const heads=html=>[...html.matchAll(/class="act">(.*?)<\/span> <small>/g)].map(m=>strip(m[1])),lone=text=>text.replace(/^Floors are/,'This floor is')
for(const [floor,next] of [[3,'Floor 3'],[7,'Smuggler’s Bay']]){
 const s=underway(77,floor),at=open('route',s),cards=at.body.split('class="pocket"').slice(1)
 assert.equal(at.head,'Choose your way');assert.equal(at.back,false);assert.equal(at.hint,'Both ways lead to '+next);assert.equal(cards.length,2);assert.match(at.css,/^wide deck roads$/)
 cards.forEach((card,i)=>{
  const id=s.choices[i],there=structuredClone(s),text=strip(card)
  run.pick(there,id)
  assert(text.includes(name(id)));assert(text.includes(['Steady way','Bold way'][i]));assert(card.includes('data-action="take-'+id+'" aria-keyshortcuts="'+(i+1)+'" disabled'))
  assert(text.includes('Chips to clear Clear odds '+run.targetFor(there).toLocaleString('en-US')),text);assert(card.includes('data-chance="'+id+'"'));assert(card.includes('data-portal="'+id+'"'))
  assert.deepEqual(heads(card),dealt.known(id).lines.map(l=>strip(lone(l.head))))
  // the floor behind it shows the same rules without a price
  const inside=open('house',there);assert.equal(inside.head,'Rules of this floor');assert.deepEqual(heads(inside.body),heads(card));assert(!inside.body.includes('data-action="take-'))
  assert.equal(strip(sill(there)),['Steady way','Bold way'][i]+' '+name(id)+' '+heads(card)[0])
  // what counts is shown as it stands and out of how much
  const kept=gauges(there),bars=[...tallies(kept).matchAll(/<small>(\w+)<\/small>.*?aria-label="(\d) of (\d)"/g)].map(m=>m.slice(1).join())
  assert.deepEqual(bars,[['Contract','contract'],['Crates','crates']].filter(([,k])=>kept[k]).map(([word,k])=>[word,kept[k].n,kept[k].all].join()))
 })
 assert.equal(count(open('route',{...s,choices:[]},{pending:true}).body,'pocket blank'),2)
}
{
 const s=underway(77,6),[id]=s.choices,at=open('route',s),{parts}=dealt.known(id),size=does=>parts.find(p=>p.does===does)?.size??0,coins=html=>count(html,'<i></i>')
 assert.equal(at.head,'A dealer waits');assert.match(at.css,/ seat$/);assert.equal(s.choices.length,1);assert(at.text.includes('Take a seat'));assert(!at.text.includes('Go this way'))
 const [,crest,moves,helps]=/^(.*?)class="print">(.*?)class="print">(.*)$/s.exec(at.body),prices=[74,75,76].map(size).filter(Boolean)
 assert.equal(coins(crest),size(73));assert.equal(coins(moves),prices.reduce((a,b)=>a+b));assert.equal(count(moves,'class="move"'),prices.length)
 assert(!/effect (gain)/.test(moves),'a move that helps');assert(/effect gain/.test(helps));assert(!/effect (cost|twist)/.test(helps),'no way to beat a dealer')
 run.pick(s,id)
 const {tell,purse}=wire.read(s.run).play.now,inside=open('house',s),told=/class="move told"><small>Next<\/small>.*?class="act">(.*?)<\/span> <small>/s.exec(inside.body)
 assert(tell>0);assert.equal(inside.head,'The dealer');assert.equal(count(inside.body,'move told'),1)
 assert.equal(threat(s).split(', ')[0],'Next: '+strip(told[1]));assert.equal(count(sill(s),'<i></i>'),purse);assert(strip(sill(s)).startsWith(name(id)))
 const mind=now=>{const r=wire.read(s.run);Object.assign(r.play.now,now);return threat(dealt.settle({...s},wire.write(r)))}
 assert.equal(mind({tell:0,purse:0}),'Out of coins');assert.equal(mind({tell:0,purse:9}),'Bides their time')
 assert.equal(count(open('route',{...s,phase:'route',choices:[],floor:4},{pending:true}).body,'pocket blank'),1)
 assert.equal(threat(underway(77,3,0)),'')
}
// the pack says what comes next as soon as that is known
{
 const s=won(underway(77,3,0));dealt.offer(s,dealt.pack(s))
 const there=structuredClone(s)
 run.pick(there,there.choices[0]);dealt.lay(there);assert.equal(there.choices.length,2)
 assert(open('draft',s,{ahead:there.choices}).sub.endsWith(' · Next: '+there.choices.map(name).join(' or ')))
 assert(open('draft',s,{ahead:there.choices.slice(1)}).sub.endsWith(' · Next: '+name(there.choices[1])))
 for(const ahead of [undefined,[]])assert(!open('draft',s,{ahead}).sub.includes('Next'))
}
// what a relic takes from the floor's chips shows in the change and not in the payout
{
 let s=aboard(21,3,[relic(4,rule(23,5,1),rule(4,1,1))]),differ=0
 for(let i=0;i<4&&s.phase==='ready';i++){
  s=[0,3,5,7,9,11].map(w=>run.launch(s,n=>n===256?255:w%n)).sort((a,b)=>b.bank-a.bank)[0]
  if(s.prev.skull)break
  const change=s.bank-s.prev.before.bank
  assert(open('stats',s).body.includes(told(change)));differ+=change!==s.prev.points
 }
 assert(differ>0)
}
// an older run keeps its 45 relics, its pairs and its four playstyles
let s=run.newRun()
assert.match(open('relics',s).text,/first relic/)
s={...run.newRun(),floor:3,rel:['double','slide','vip'],phase:'draft',choices:['hot','key','echo']}
const draft=open('draft',s)
assert.match(draft.text,/Supernova with High Roller: Every match adds 150 chips/);assert.match(draft.text,/Skeleton Crew with Loaded Dice/);assert(!draft.body.includes('synergy'));assert(!draft.text.includes('Clear odds'))
const old=open('relics',{...s,rel:['double','hot','vip'],choices:[],phase:'ready'})
assert(old.text.includes(run.styles[s.style].name))
assert.match(old.text,/Supernova/);assert(!old.body.includes('synergy'));assert.equal(count(old.body,'data-action="look-'),3)
assert.equal(count(open('gallery',s).body,'data-action="look-'),45);assert.equal(count(open('style',s).body,'data-action="mode-'),4)
open('pairs',s);open('artifacts',s);open('stats',run.resolveSpin(run.newRun(),5));open('stats',run.newRun())
for(let i=0;i<9;i++)open('artifact-'+i,s)
assert.match(open('help',s,{older:true}).text,/Press S before the first spin/);assert.match(open('help',s).text,/three playstyles/)
const sample=open('sample',s);assert.equal(count(sample.body,'data-action="take-'),3);assert.match(sample.hint,/^Preview only/);assert.notEqual(sample.back,false)
for(let i=0;i<6;i++){const p=practiceRun(i);open('relics',p);open('lost',{...p,phase:'lost'},{practice:true})}
const boarding=open('draft',{...run.newRun(),floor:5,rel:['double','slide','vip','hot','key'],phase:'draft',choices:['coin','gun','anchor'],bank:3300})
assert.equal(boarding.hint,'Take one treasure to set sail');assert.match(boarding.body,/class="arrival"/);assert.equal(count(boarding.body,'class="claim"'),3)
console.log('[pages] ok shown='+shown)
