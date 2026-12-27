// Asking ahead while a floor is played, and filling in the figures of an open page once they are known
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
class Node{
 matches(){return false}
 querySelector(){return null}
 querySelectorAll(){return []}
 removeAttribute(name){delete this[name]}
 setAttribute(name,value){this[name]=value}
 constructor(){this.children=[];this.dataset={};this.styles={};this.style={setProperty:(name,v)=>{this.styles[name]=v},removeProperty:name=>{delete this.styles[name]}};this.isConnected=true;this.writes=0;this.names=new Set;this.classList={toggle:(name,on)=>{this.names[on?'add':'delete'](name)}}}
 set innerHTML(html){this.html=html;this.writes++;this.children=html.startsWith('<canvas')?[new Node(),new Node(),new Node()]:[]}
 get innerHTML(){return this.html}
 get lastElementChild(){return this.last??=new Node()}
 replaceChildren(...list){this.children=list}
}
globalThis.document={getElementById:()=>null,createElement:()=>new Node()}
const {scout,flow,dealt,run,ask,aboard,relic,rule}=await bundled(`
 export {scout} from './src/scout.js'
 export * as flow from './src/flow.js'
 export * as dealt from './src/dealt.js'
 export * as run from './src/run.js'
 export {ask} from './src/engine.js'
 export {aboard,relic,rule} from './perf/staged.mjs'`)
let news,asked=[],known=new Map(),turns=[]
const hire=({told})=>{
 news=told
 return {
  seek(words){
   const key=words.join()
   if(!known.has(key)&&!asked.some(q=>q.key===key))asked.push({key,words})
   return known.get(key)
  },
  wait:async words=>known.get(words.join())??known.set(words.join(),ask(words)).get(words.join()),
  clear(){asked=[]}
 }
}
// answers what was asked, a few questions at a time, as the workers do
const answer=n=>{for(const {key,words} of asked.splice(0,n)){known.set(key,ask(words));news()}}
const turn=()=>{for(const run of turns.splice(0))run()}
const settle=()=>{let n=0;while(asked.length||turns.length){answer(5);turn();assert(++n<3000)}return n}
const guide=scout({hire,later:run=>turns.push(run)})

const s=dealt.deal(4711,0,0);run.pick(s,s.choices[0])
guide.watch(s)
assert.equal(asked.length,0,'nothing is asked in the middle of a frame')
assert.equal(turns.length,1);guide.watch(s);assert.equal(turns.length,1,'one look ahead at a time')
turn();assert(asked.length>0);assert(settle()>2,'what is found out leads to more questions')
assert.deepEqual(guide.pairs(s),[],'a playstyle alone has no pair')

// a page with a card's odds, its sums and the window
const page=id=>{
 const root=new Node(),panel=new Node(),figure=new Node(),sums=new Node(),button=new Node(),parts={}
 panel.querySelector=name=>parts[name.slice(1)]??=new Node()
 panel.children=['title','gauge','lens','receipt'].map(name=>parts[name]=new Node())
 figure.dataset.chance=sums.dataset.bond=id
 return Object.assign(root,{panel,parts,figure,sums,looks:0,button,querySelector:what=>what==='.synergy'?panel:button,querySelectorAll(what){root.looks++;return what==='[data-chance]'?[figure]:what==='[data-bond]'?[sums]:[]}})
}
// a cleared floor whose pack is on the table
const bank=run.targetFor(s)/dealt.coin
const {read,write}=await import('./src/wire.js'),told=read(s.run)
const rich=run.recover({state:{...s,run:write({...told,play:{...told.play,now:{...told.play.now,bank},before:{...told.play.before,bank}}})}})
run.cashOut(rich);assert.equal(rich.phase,'clear')
dealt.offer(rich,await guide.pack(rich));assert.equal(rich.phase,'draft')
const [id,other]=rich.choices,node=page(id)
guide.open(node,rich,'')
assert.match(node.figure.html,/%/,'the figures were worked out while the floor was played')
assert.match(node.sums.html,/chips a floor/)
assert.equal(node.parts.title?.html,undefined,'no card has turned over yet')
guide.point(id);assert.equal(guide.at,id)
assert.equal(node.parts.title?.html,undefined,'a row that comes after the models are drawn is blank for a frame')
guide.tick();assert.match(node.parts.title.html,new RegExp(run.card(id).name))
assert.equal(node.button.dataset.action,'take-'+id,'the button takes the card that the window shows')
// a pack that is dealt right away waits for all its first card shows, and for the others' odds
known=new Map();await guide.figures(rich)
for(const card of rich.choices){const quick=page(card);guide.open(quick,rich,'');for(const part of [quick.figure,quick.sums])assert.doesNotMatch(part.html,/…|[?]|Nobody/)}
const quick=page(id);guide.open(quick,rich,id)
assert.match(quick.parts.gauge.html,/without it.*with it.*Target/s)
// the target beside the averages is the one that the next floor really has with the card
const shown=(run,card)=>{const view=page(card);guide.open(view,run,card);return +/Target<.small><b class="(?:gain|cost|even)">([\d,]+)/.exec(view.parts.gauge.html)[1].replace(',','')}
let moved=0
for(let i=0;i<24;i++){
 const cards=dealt.pack(rich,0,i),at=structuredClone(rich);at.run=write({...read(rich.run),offers:cards});dealt.settle(at,at.run)
 for(const card of at.choices){
  const next=structuredClone(at);run.pick(next,card);const goal=run.targetFor(next)
  assert.equal(shown(at,card),goal);moved+=goal!==dealt.sheet(at).next
 }
}
assert(moved>3,'too few cards that move a target')
assert.match(quick.parts.dial.html,/class="disc"|Never touches the wheel/)
// figures that come later are filled in once a frame, and only when there is news
known=new Map();guide.point(other)
const blank=page(other);guide.open(blank,rich,other)
assert.match(blank.figure.html,/…/)
const before=blank.figure.writes
guide.tick();guide.tick();assert.equal(blank.figure.writes,before,'nothing new, nothing written')
const looks=blank.looks
guide.tick();assert.equal(blank.looks,looks,'a frame without news costs nothing')
answer(1);answer(Infinity);assert.equal(blank.figure.writes,before,'not between two frames')
guide.tick();assert.match(blank.figure.html,/%.*%/);assert.equal(blank.figure.writes,before+1)
// pointing at another card is news of its own
guide.point(id);guide.tick();assert.match(blank.parts.title.html,new RegExp(run.card(id).name));guide.point(other);guide.tick()
// a page that is written anew on its nodes is filled again. The last figures stay until the
// new ones are known, and a class tells that they are being worked out
{
 settle();known=new Map();await guide.figures(rich)
 const page2=page(other);guide.open(page2,rich,'');guide.point(other);guide.tick()
 const wipe=()=>{for(const node of [page2.figure,page2.sums,...Object.values(page2.parts)])node.html=''},{html}=page2.figure,sums=page2.sums.html,{gauge,dial}=page2.parts,said=gauge.html
 assert(!page2.names.has('counting'));assert.match(said,/Target/)
 known=new Map();wipe();guide.open(page2,rich,'');guide.point(other);guide.tick()
 assert.match(dial.html,/class="disc"|Never touches the wheel/,'the wheel stays away');assert.equal(page2.figure.html,html);assert.equal(page2.sums.html,sums);assert.equal(gauge.html,said);assert(page2.names.has('counting'))
 settle();guide.tick();assert(!page2.names.has('counting'));assert.equal(page2.figure.html,html)
 // another floor has figures of its own
 known=new Map();rich.floor++;guide.open(page2,rich,other);rich.floor--;assert.match(page2.figure.html,/…/)
}
// the window is empty until its first card has turned over, and its parts come up with it
{
 settle();known=new Map();await guide.figures(rich)
 const fresh=page(id),parts=fresh.panel.children,light=()=>parts.map(node=>+(node.styles.opacity??1));let ms=1e6;flow.frame(ms)
 guide.open(fresh,rich,'');assert.deepEqual(light(),[0,0,0,0]);guide.point(id);guide.tick();assert.deepEqual(light(),[0,0,0,0])
 flow.frame(ms+=100);assert(light().every(v=>v>.1&&v<.9));flow.frame(ms+=200);assert.deepEqual(light(),[1,1,1,1])
 // the next page of the same pack leaves them in sight, and an album shows them at once
 guide.open(fresh,rich,'');assert.deepEqual(light(),[1,1,1,1]);const album=page(id);guide.open(album,rich,id);assert(album.panel.children.every(node=>!('opacity' in node.styles)))
}
// the run moves on while the cards that were left behind still lie on the table
const kept=blank.figure.html
run.pick(rich,id);assert.equal(rich.phase,'ready')
news();guide.tick();assert.equal(blank.figure.html,kept,'a card that leaves keeps its figures')

// a run that is over asks nothing more, and older runs never do
settle();asked=[];known=new Map()
guide.watch({...rich,phase:'lost'},run.newRun(),null);turn();assert.equal(asked.length,0)
news();assert.equal(turns.length,0)
// the odds of the next floor are worked out ahead, unless a card counts what this floor leaves behind
for(const [counts,early] of [[0,true],[20,false],[22,false]]){
 const s=aboard(61+counts,2,[relic(4,{...rule(1,1,1),counts})]),{site}=read(s.run).entry
 known=new Map();asked=[];guide.watch(s);turn()
 for(let n=0;asked.length||turns.length;n++){answer(5);turn();assert(n<3000)}
 const sites=[...known.keys()].map(key=>key.split(',').map(Number)).filter(([kind])=>kind===3||kind===8).map(words=>words[1])
 assert(sites.includes(site));assert.equal(sites.includes(site+1),early,'counts '+counts)
}
// the playstyles of the next run are looked at too
const next=dealt.deal(99,0,0);guide.watch(null,next);turn()
assert.equal(asked.length,4);answer(9);turn();assert.equal(asked.length,0)
// Ways between the floors: asked for while the floor before them is played, and never a second time
{
 const {known:card,lay,offer,sail,settle:put}=dealt,{fields,listWords,move,orders}=await import('./src/wire.js'),{percent}=await bundled("export {percent} from './src/words.js'")
 const play=(s,site)=>{const r=read(s.run);Object.assign(r.entry,{site});r.play.now.bank=400;r.house=[];return put(s,write(r))}
 const ready=(seed,site)=>{const s=sail(seed,0,0);run.pick(s,s.choices[0]);return play(s,site)}
 const asks=kind=>asked.filter(({words})=>words[0]===kind).length,work=()=>{for(let n=0;asked.length||turns.length;n++){answer(5);turn();assert(n<3000)}}
 for(const [seed,site,boss] of [[31,2,false],[32,4,true]]){
  known=new Map();asked=[];turns=[]
  const s=ready(seed,site),at='site '+site
  assert.equal(guide.ahead(s),undefined,at+' nobody knows the ways yet');asked=[]
  guide.watch(s);turn();assert.equal(asks(orders.routes),1,at);work()
  const ids=guide.ahead(s);assert.equal(ids.length,boss?1:2,at)
  // once the pack is open the odds of every way with every card are found out too
  run.cashOut(s);offer(s,await guide.pack(s));const {picks}=read(s.run);guide.watch(s);turn();work()
  assert.deepEqual(guide.ahead(s),ids,at)
  const odds=s.choices.map(id=>{const view=page(id);guide.open(view,s,'');return view.figure.html})
  assert(odds.every(html=>/%/.test(html)),at)
  // a dealer who waits counts in the odds of the pack, a way that may not be taken does not
  const r=read(s.run),said=move('next',s.run),next=Object.fromEntries(fields.entry.map((name,i)=>[name,said[i]]))
  const cards=[...r.build,r.offers[0],...boss?card(ids[0]).group:[]],[own]=ask(orders.odds,Object.values(next),listWords(cards))
  assert(odds[0].includes('>'+percent(own)+'<'),at+' odds='+odds[0]+' own='+percent(own))
  const asking=picks===1&&shown(s,s.choices[0])
  while(s.phase==='draft')run.pick(s,s.choices[0])
  assert.equal(s.phase,'route',at);assert.deepEqual(guide.ahead(s),ids,at)
  lay(s,await guide.roads(s));assert.deepEqual(s.choices,ids,at)
  asked=[];if(picks===1)for(const id of ids){const view=page(id);guide.open(view,s,'');assert.match(view.figure.html,boss?/^<b.*%/:/%.*%/,at+' the odds of a way were not ready')}
  // the window of the pack asked for what the next floor asks for, a dealer's price included
  if(picks===1){const there=structuredClone(s),usual=run.sheet(s).next;if(boss)run.pick(there,ids[0]);assert.equal(asking,boss?run.targetFor(there):usual,at);if(boss)assert(asking>usual)}
  guide.watch(s);turn();work()
  const [first,last]=ids.map(id=>{const view=page(id);guide.open(view,s,'');return view.figure.html});assert.match(first,boss?/^<b.*%/:/%.*%/,at)
  if(!boss){
   // two ways may round to the same percent, so each is held against its own exact odds
   const exact=ids.map(id=>ask(orders.odds,move('next',s.run),listWords([...read(s.run).build,...card(id).group]))[0])
   assert.notEqual(...exact,at+' both ways have the same odds')
   ;[first,last].forEach((html,i)=>assert(html.includes('>'+percent(exact[i])+'<'),at+' way '+i+' shows '+html+' and has '+percent(exact[i])))
  }
  await guide.figures(s)
 }
 // runs of an older make, and the last floor of all, have none
 assert.deepEqual(guide.ahead(rich),[]);assert.deepEqual(guide.ahead(ready(33,11)),[])
}
console.log('[scout] ok')
