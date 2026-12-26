import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {listWords,move,orders,phases,read,renew,report,story,write} from '../src/wire.js'
import {readWorth,worthWords} from '../src/odds.js'
import {card,rule,start} from './count.mjs'

// A model of the gauges of its own. An open valve lets all pressure out, a contract that is met
// starts over, and the dealer pays at once for the move that he announces for the next spin
const effects={96:'fill',97:'stock',98:'drain',99:'stride',100:'leak',101:'spill',102:'fund',103:'balk'}
function dealer({stake,moves,temper},purse,left,turn){
 if(!left||temper===3&&left>3)return [0,purse]
 const looks={0:[3,2,1],1:[1,2,3],2:[1,2,3].map(k=>1+(turn+k-1)%3),3:[3,2,1]}[temper]
 const act=looks.find(k=>moves[k-1]&&moves[k-1]<=purse)??0
 return [act,purse-(act&&moves[act-1])]
}
function after(sheet,now,pick,did,next){
 const n=k=>did[k]??0,low=x=>Math.max(0,x),six=x=>Math.min(6,low(x))
 const step=low(now.quest+n('stride')-n('balk')),purse=sheet.stake?Math.min(9,low(now.purse+n('fund')-n('drain'))):0
 const [tell,rest]=dealer(sheet,purse,next.left,next.turn)
 return {steam:six((pick>2?0:now.steam)+n('fill')-n('leak')),hold:six(now.hold+n('stock')-n('spill')),quest:step<sheet.steps?step:0,purse:rest,tell}
}
const roll=(seed=>n=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)%n})(19)
const facts=[1,2,3,4,5,6,17,44,45,46,47,48,49,50,51,52],some=list=>list[roll(list.length)]
const part=()=>rule(96+roll(8),1+roll(3),2**some(facts)),count=()=>rule(some([1,4]),1+roll(3),2**some([0,1,2,44]),some([27,28,29]))
const seen=new Map(),note=name=>seen.set(name,(seen.get(name)??0)+1)
for(let game=0;game<400;game++){
 const stake=roll(3)?1+roll(8):0,costs=[74,75,76].map(does=>rule(does,1+roll(4))).filter(()=>roll(3))
 const build=[card(100,rule(1,6),rule(5,2)),card(1,rule(32,5),rule(65,2),rule(34,2),rule(6,2)),card(2,...stake?[rule(73,stake)]:[],...costs),card(3,rule(77,roll(4)),rule(78,1+roll(6))),card(4,part(),part(),count()),card(5,part(),part(),part(),count())]
 let run=start({site:1+roll(11),aim:14000,build})
 for(let n=0;n<9&&run.play.phase<3;n++){
  const sheet=report(write(run)),{now}=run.play,pick=roll(6),valve=build.some(c=>c.parts.some(p=>Math.floor(p.needs/2**44)%2))
  const pushes=sheet.nudges.map((k,i)=>k.open?i:-1).filter(i=>i>=0),push=pushes.length&&roll(3)===0?some(pushes):-1
  const said=push<0?move('spin',write(run),{a:roll(65536),b:roll(65536),pick}):move('nudge',write(run),{a:push%2,b:1+(push>>1)})
  if(push<0){
   const may=pick<3||valve&&now.steam>0
   if(run.play.phase===0){assert.equal(said.length>0,may,'pick '+pick+' under pressure '+now.steam);if(!may)note('shut')}
   assert.equal(!!sheet.valves[pick%3].open,valve&&now.steam>0)
  }
  if(!said.length){if(run.play.phase)break;continue}
  const next=read(said),from=next.play.before,told=story(said),did={},used=next.play.pick
  // a lost or warded skull does nothing, and lets the pressure of an open valve go to waste
  if(told&&!(next.play.rest>1&&!next.play.pushed))for(const p of told.parts)if(effects[p.does])did[effects[p.does]]=(did[effects[p.does]]??0)+p.amount
  const want=after(sheet,from,used,did,next.play.now),got=Object.fromEntries(Object.keys(want).map(k=>[k,next.play.now[k]]))
  assert.deepEqual(got,want,'game '+game+' spin '+n+' pick '+used+' '+JSON.stringify({from,did,sheet:{stake:sheet.stake,moves:sheet.moves,temper:sheet.temper,steps:sheet.steps}}))
  for(const k of Object.keys(did))note(k)
  if(used>2){note('open');if(next.play.rest>1)note('wasted')}
  if(want.tell)note('tell'+want.tell)
  if(sheet.steps&&from.quest&&!want.quest&&did.stride)note('met')
  run=next
 }
}
for(const name of [...Object.values(effects),'shut','open','wasted','tell1','tell2','tell3','met'])assert(seen.get(name)>15,name+' came up '+(seen.get(name)??0)+' times')

// Opening the valve is a decision of its own, right at one moment and wrong at another with one suit
const chance=(run,now)=>{const {low,high,all}=readWorth(ask(worthWords(run.entry,run.build,{now})));assert.equal(low,high);return Number(low*10n**12n/all)/1e12}
const best=(run,now,pick)=>{
 const {odds}=report(write(run)),parts=odds.reduce((a,b)=>a+b),at={...run,play:{...run.play,now}}
 let sum=0
 for(let a=0;a<parts;a++){
  const said=move('spin',write(at),{a,pick})
  assert(said.length)
  const {phase,now:to}=read(said).play
  if(phase===phases.indexOf('clear')||move('cash',said).length)sum+=1
  else if(phase!==phases.indexOf('lost'))sum+=chance(run,to)
 }
 return sum/parts
}
const vessel=card(2,rule(96,2,4),rule(4,8,2**44+2,27)),calm=start({site:2,aim:60,build:[card(100,rule(1,1,2)),card(1,rule(33),rule(24)),vessel]})
const moment=(steam,left,bank)=>({...calm.play.now,steam,left,bank,turn:5-left,nudges:0})
const choice=(...at)=>{const now=moment(...at);return [0,3].map(pick=>best(calm,now,pick))}
const [keep,vent]=[choice(4,2,10),choice(3,1,30)]
assert(keep[0]-keep[1]>.1,'with a spin to spare the pressure waits: '+keep)
assert(vent[1]-vent[0]>.1,'on the last spin the pressure has to go: '+vent)
// Every relic of older rulesets, whatever its numbers, leaves an open valve impossible
for(let k=0;k<49;k++){
 const old=read(ask(orders.deal,1+k,ask(orders.base))),run=start({site:3,aim:900,build:[card(100,rule(1,1)),{...old.offers[k%3],k:3}]})
 for(const steam of [0,3,6])for(const pick of [3,4,5])assert.equal(move('spin',write({...run,play:{...run.play,now:{...run.play.now,steam},before:{...run.play.before,steam}}}),{pick}).length,0)
}
// Crates come along to the next floor, pressure and contracts don't
const hauled=start({site:1,aim:4,build:[card(100,rule(1,40)),card(1,rule(97,2),rule(96,2))]})
const won=read(move('spin',write(hauled),{a:1})),[at]=won.offers
assert.equal(at,undefined);assert(won.play.now.hold===2&&won.play.now.steam===2)
const pack=move('offer',move('cash',write(won)).length?move('cash',write(won)):write(won),{cards:listWords([card(7,rule(1,1))])})
const later=read(move('take',pack))
assert.deepEqual([later.entry.hold,later.play.now.hold,later.play.now.steam],[2,4,2])
assert.equal(renew(write(later)).length,write(later).length)
// A newer run picks a route after each pack and gets all rules of that route
const again=words=>assert.deepEqual(write(read(words)),words)
const sure=words=>{assert(words.length);assert.deepEqual(move('sane',words),words);again(words);return read(words)}
const newer=read(pack);newer.age=1
const crossroads=sure(move('take',write(newer)))
assert.deepEqual([crossroads.stage,crossroads.offers.length,crossroads.picks,crossroads.build.length],[3,0,1,3])
const road=(k,...parts)=>({...card(7,...parts),k})
const lay=(run,...cards)=>move('offer',write(run),{cards:listWords(cards)})
assert.equal(lay(crossroads,road(112,rule(64,20)),card(8,rule(1,1))).length,0,'a relic is no route')
const roads=sure(lay(crossroads,road(112,rule(64,20)),road(116,rule(73,4),rule(74,2)),road(117,rule(27,1,2**49),rule(96,3))))
assert.equal(lay(roads,road(112,rule(1,1))).length,0,'routes are laid out once')
assert.equal(move('take',write(roads),{a:3}).length,0)
const plainly=report(write({...roads,house:[]})).next,[steep,boss]=[0,2].map(a=>sure(move('take',write(roads),{a})))
assert.deepEqual([steep.stage,steep.house.map(c=>c.k),steep.build.length,steep.entry.held,steep.entry.site,steep.entry.hold],[1,[112],3,2,roads.entry.site+1,2])
assert.equal(report(write(steep)).goal,Math.round(plainly*1.2/25)*25,'the floor is steeper by its own rule')
assert.deepEqual(boss.house.map(c=>c.k),[116,117]);assert.deepEqual([boss.play.now.steam,boss.play.now.tell,boss.play.now.purse],[2+3,1,2])
assert.equal(report(write(boss)).goal,plainly)
// the rules of a floor stay behind when it is over, and older runs have none
const onward=read(write(boss));onward.play.now.left=0;onward.play.phase=3;onward.play.rest=0;onward.play.now.bank=onward.play.before.bank=5000
const next=read(lay(onward,card(9,rule(1,1)))),third=sure(move('take',write(next))),fresh=sure(move('take',lay(third,road(120,rule(65,1)))))
assert.deepEqual([fresh.house.map(c=>c.k),report(write(fresh)).stake,fresh.play.now.tell],[[120],0,0])
for(const change of [{house:roads.offers.slice(0,1)},{stage:3}])assert.equal(move('sane',write({...fresh,house:[],...change,age:0})).length,0)
assert.equal(move('sane',write({...fresh,house:[card(9,rule(1,1))]})).length,0)
console.log('[gauges] '+[...seen].map(e=>e.join('=')).join(' ')+' keep='+keep.map(x=>x.toFixed(3))+' vent='+vent.map(x=>x.toFixed(3)))
