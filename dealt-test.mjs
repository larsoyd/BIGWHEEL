import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {orders,read,write} from './src/wire.js'
import {coin,deal,file,known,offer,offered,pack,sheet} from './src/dealt.js'
import * as g from './src/run.js'
import {charts} from './src/blacktide.js'

// Whole runs of dealt relics with random moves, where all that is shown has to follow from the rules
const part=+process.argv[2]||0,seeds=6,goals=[...g.goals,...charts.map(c=>c.goal)].with(2,1500)
const dice=seed=>()=>{
 seed=seed+0x6d2b79f5|0
 let t=Math.imul(seed^seed>>>15,1|seed)
 t=t+Math.imul(t^t>>>7,61|t)^t
 return ((t^t>>>14)>>>0)/2**32
}
const copy=s=>JSON.parse(JSON.stringify(s))
const tally={runs:0,moves:0,floors:0,sea:0,nudges:0,looks:0,refused:0,spoiled:0,won:0}
function refuses(s,act,message){
 const before=copy(s)
 assert.throws(act,{message},message)
 assert.deepEqual(copy(s),before,'a refused move changed the run')
 tally.refused++
}
function check(s){
 const {play,build,entry}=read(s.run)
 assert.deepEqual(copy(g.recover({state:copy(s)})),copy(s),'a save reads back the same')
 assert.equal(s.bank,play.now.bank*coin);assert.equal(s.left,play.now.left);assert.equal(s.idx,play.wedge)
 assert.equal(s.stage*6-6+s.floor,entry.site);assert.equal(entry.aim*coin,goals[entry.site])
 if(s.phase!=='style'&&!build.some(c=>c.parts.some(p=>[48,55].includes(p.does)))){
  const {goal,rare,epic}=sheet(s)
  assert.deepEqual([rare,epic],[Math.ceil(goal*165/100),Math.ceil(goal*225/100)],'the chips that a better pack takes')
 }
 assert.equal(s.rel.length,Math.max(0,build.length-1))
 for(const id of [...s.cards,...s.choices]){
  const card=g.card(id)
  assert(card.name&&card.model&&card.lines.length,'a card without its texts')
  assert(card.lines.every(l=>l.text&&!/undefined|NaN/.test(l.text)),card.lines.map(l=>l.text).join())
  assert.equal(g.rarity(id),card.rank)
 }
}
// The steps under a payout lead to exactly the chips that were won or lost
function adds(s,from){
 const r=s.prev
 assert.equal(r.before.bank,from)
 if(r.skull)return assert.equal(s.bank,from)
 assert.equal(r.steps.length?r.steps.at(-1).total:r.n,s.bank-from,r.details.join(' | '))
}
const start=performance.now()
for(let seed=part*seeds;seed<(part+1)*seeds;seed++){
 const rng=dice(seed*7919+13),random=n=>Math.floor(rng()*n)
 let s=deal(random(2**50),700,2),shown=[],won=0
 tally.runs++
 assert.equal(s.phase,'style');assert.equal(s.choices.length,3)
 assert.equal(new Set(s.choices.map(id=>g.card(id).model)).size,3,'three playstyles of three kinds')
 check(s)
 refuses(s,()=>g.launch(s,random),'Spin unavailable')
 refuses(s,()=>g.pick(s,'nothing'),'Unknown relic')
 g.pick(s,s.choices[random(3)])
 assert.equal(s.phase,'ready');assert(s.style&&!s.rel.length&&!s.choices.length)
 // half of the runs get the best of ten rolls, to see the whole sea
 const rolls=seed%2?1:10,worth=t=>t.phase==='lost'?-1:t.bank+(['clear','passage','won'].includes(t.phase)?1e9:0)
 for(let n=0;n<500&&!['won','lost'].includes(s.phase);n++){
  tally.moves++
  check(s)
  if(s.phase==='clear'||s.phase==='passage'){
   const cards=pack(s)
   assert.equal(cards.length,sheet(s).width);assert(cards.some(c=>c.rank>=sheet(s).rank),'a pack below its guarantee')
   offer(s,cards);tally.floors++;tally.sea+=s.stage-1;won+=s.bank
   shown.push(...s.choices)
   assert.deepEqual(offered(s),[...new Set(shown)],'the gallery holds what was offered')
   refuses(s,()=>g.launch(s,random),'Spin unavailable')
   if(s.reroll&&random(3)===0){
    const had=s.reroll
    offer(s,pack(s,sheet(s).rank));shown.push(...s.choices)
    assert.equal(s.reroll,had-1)
   }
   continue
  }
  if(s.phase==='draft'){
   const {left,nudges}=read(s.run).play.now
   g.pick(s,s.choices[random(s.choices.length)])
   if(s.phase==='ready'){
    const {entry}=read(s.run)
    assert.equal(s.total,won,'the chips of all floors before');assert.deepEqual([entry.spins,entry.nudges],[left,nudges],'what the last floor left over')
   }
   continue
  }
  const nudges=[-2,-1,1,2].filter(d=>g.preview(s,d).valid)
  assert.equal(g.canNudge(s),nudges.length>0)
  if(s.phase==='lost'&&s.lives)assert.fail('lost with a life left')
  if(nudges.length&&(s.phase!=='ready'||random(3)===0)){
   const d=nudges[random(nudges.length)],said=g.preview(s,d),from=s.prev.before.bank,before=copy(s)
   const next=g.shove(s,d)
   assert.deepEqual(copy(s),before,'a nudge changed the run that it came from')
   assert.equal(next.bank,said.bank);assert.equal(next.prev.points,said.points);assert.equal(next.bank-s.bank,said.delta)
   s=next;adds(s,from);tally.nudges++
   refuses(s,()=>g.shove(s,1),'Invalid nudge')
   continue
  }
  if(g.secured(s)&&random(3)===0){g.cashOut(s);continue}
  if(!g.secured(s))refuses(s,()=>g.cashOut(s),'Floor not secured')
  let seen=null
  if(sheet(s).veiled){s=g.glimpse(s,random);seen=s.fate;tally.looks++;assert(seen>=0)}
  do s.boost=random(3); while(!sheet(s).suits[s.boost].open)
  const from=s.bank,before=copy(s),next=Array.from({length:rolls},()=>g.launch(s,random)).sort((a,b)=>worth(b)-worth(a))[0]
  assert.deepEqual(copy(s),before,'a spin changed the run that it came from')
  if(next.prev)assert.equal(next.prev.boost,s.boost)
  s=next
  if(!['clear','passage'].includes(s.phase))adds(s,from)
  if(seen!==null&&!sheet(before).terms)assert.equal(read(s.run).play.fell,seen,'the wheel stopped where it was seen')
 }
 check(s)
 if(s.phase==='won'){tally.won++;assert.equal(s.wins,3)}
 assert(s.best>=700&&s.best>=s.total)
 // One wrong number in a save gives a fresh start or a run that still makes sense, and never an error
 const fresh=JSON.stringify(g.newRun(s.best,s.wins))
 for(let k=0;k<60;k++){
  const bad=copy(s),at=random(bad.run.length)
  bad.run[at]=[bad.run[at]+1,random(120),2**40,-1,.5,null][random(6)]
  const back=g.recover({state:bad})
  if(back.rules!==3){tally.spoiled++;assert.equal(JSON.stringify(back),fresh)}
  else assert.deepEqual(copy(g.recover({state:copy(back)})),copy(back))
 }
 for(const bad of [{run:null},{run:[1,2,3]},{met:7},{met:[[1]]},{met:[Array(19).fill(0)]},{boost:3},{best:-1},{wins:.5}])assert.notEqual(g.recover({state:{...copy(s),...bad}}).rules,3,JSON.stringify(bad))
}
assert(tally.nudges&&tally.sea&&tally.spoiled&&tally.refused)
// Cards that no deal would hold together reach every way in which a payout is counted
const kinds=[[1,9],[2,5],[3,3],[4,9],[7,4],[8,3],[11,1],[13,4],[14,20],[15,12],[16,15],[20,9],[21,2],[22,9],[23,4],[28,12],[29,1],[30,4],[43,3]],facts=[0,1,2,4,5,6,17,17,41]
const blank=read(deal(1).run)
let steps=new Set(),odd=0,large=0
for(let n=0;n<220;n++){
 const rng=dice(part*1000+n),random=m=>Math.floor(rng()*m)
 const relic=k=>({k,rank:0,face:k%72,parts:Array.from({length:3},()=>{
  const [does,most]=kinds[random(kinds.length)]
  return {needs:2**facts[random(facts.length)],counts:does===28?15:0,does,size:1+random(most)}
 })})
 const both={needs:2**29,counts:0,does:38,size:1},run={...blank,stage:2,build:[{...relic(100),parts:[both]},relic(1),relic(2)],offers:[relic(3)],picks:1}
 run.entry={...run.entry,site:random(11)}
 let s=g.recover({state:{rules:3,run:write(run),met:[],boost:0,best:0,wins:0}})
 g.pick(s,s.choices[0])
 for(let i=0;i<9&&['ready','chance','escape'].includes(s.phase);i++){
  const by=[-1,1].filter(d=>g.preview(s,d).valid),pushed=by.length&&random(2),from=pushed?s.prev.before.bank:s.bank
  s.boost=random(3)
  if(!pushed&&s.phase!=='ready')break
  s=pushed?g.shove(s,by[0]):g.launch(s,random)
  adds(s,from)
  for(const e of s.prev.steps){steps.add(e.op+e.sign[0]);odd+=!!e.round;large+=e.sign.length>5;assert.match(e.sign,/^[+−×÷≥≤↑](\d{1,3}(,\d{3})*)?(½?×)?$/)}
 }
}
assert(odd>20,'too few payouts that need rounding: '+odd);assert(large>5,'too few steps of a thousand chips: '+large)
for(const id of ['add+','add−','mul×','mul+','mul÷','extra+','extra≥','extra↑','extra≤','bank+','bank−'])assert(steps.has(id),'never saw '+id)
// A relic that sees ahead shows the wedge, and the wheel stops there whatever is rolled next
for(let k=0;k<16;k++){
 const run=read(deal(k).run)
 run.offers=[{k:100,rank:0,face:72,parts:[{needs:1,counts:0,does:46,size:1}]}]
 let s=g.recover({state:{rules:3,run:write(run),met:[],boost:0,best:0,wins:0}})
 g.pick(s,s.choices[0])
 assert.throws(()=>g.launch(s,()=>0),/unavailable/,'a spin before the look')
 s=g.glimpse(s,()=>k)
 assert.equal(s.fate,k)
 assert.throws(()=>g.glimpse(s,()=>k),/Nothing/)
 assert.equal(g.launch(s,()=>(k+5)%16).idx,k)
}
// A pack can't promise a Legendary while a relic keeps them all out
const opens=(k,does)=>({k,rank:0,face:k%72,parts:[{needs:2**29,counts:0,does,size:1}]})
for(const [relics,rank] of [[[],2],[[opens(1,47)],3],[[opens(1,47),opens(2,70)],2]]){
 const run=read(deal(3).run)
 run.stage=1;run.offers=[];run.build=[opens(100,33),...relics];run.entry.held=relics.length
 run.play.now.bank=130;run.play.now.left=2
 assert.equal(sheet({run:write(run)}).rank,rank)
}
// A card that nobody has words for is a save from some other version
const strange=read(deal(5).run)
strange.offers[0].parts[0].does=31
assert.notEqual(g.recover({state:{rules:3,run:write(strange),met:[],boost:0,best:0,wins:0}}).rules,3)
// Names of the shelf are the run's own, so that two runs never share a card
const [one,two]=[11,12].map(seed=>file(seed,read(ask(orders.deal,seed,...ask(orders.base))).offers[0]))
assert.notEqual(one,two);assert.equal(known(one).id,one);assert(!/-/.test(one+two))
console.log('[dealt] '+Object.entries(tally).map(([k,n])=>k+'='+n).join(' ')+' ms='+Math.round(performance.now()-start))
// A card means the same however its lines are placed, since reading one leaves out the empty places
{
 const card=lines=>({k:3,rank:0,face:3,parts:lines}),gain={needs:1,counts:16,does:4,size:4},cost={needs:2,counts:0,does:20,size:1}
 const none={needs:1,counts:0,does:0,size:0},run=read(deal(3).run),chips=list=>{
  const words=ask(orders.take,0,0,255,0,write({...run,build:[card(list)],offers:[card([gain])].map(c=>({...c,k:4})),stage:0,picks:1}))
  return read(words).entry.scars
 }
 for(const list of [[cost],[gain,cost],[none,none,cost],[none,cost],[gain,none,none,cost]])assert.equal(chips(list),1,JSON.stringify(list))
 assert.equal(chips([gain]),0)
}
