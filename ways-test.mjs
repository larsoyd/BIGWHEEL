// Runs with ways between the floors, dealers and the valve, as the page plays them
import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {base,begin,known,lay,offer,pack,recover,routeWords,settle,targetWith} from './src/dealt.js'
import {coming} from './src/foresight.js'
import {dealerOf,gauges,isDealer,isWay,purseOf,restOf} from './src/house.js'
import {cashOut,launch,pick,sheet} from './src/run.js'
import {move,orders,read,write} from './src/wire.js'
const PART=Number(process.argv[2]??0),seed=[9014,77,1234,20][PART],GOALS=[500,950,1500,1875,2425,3250,4100,5250,6750,8600,11000,14500]
const again=s=>recover(JSON.parse(JSON.stringify(s)))
const seen={open:0,marked:0,free:0,raised:0,barred:0,gauges:new Set,quiet:0}
const word=line=>[line.head,...line.say??[line.text]].join(' ')
// The run with another state of the floor, which the rules have to take
function staged(s,now){
 const r=read(s.run);Object.assign(r.play.now,now)
 const words=write(r)
 assert(move('sane',words).length,'the rules refuse '+JSON.stringify(now))
 return settle({...s},words)
}
// Lands on every wedge once, by the two draws that pick it
function* landings(s){
 const {parts}=sheet(s),met=new Set
 for(let a=0;a<parts;a++){
  let turn=0
  const next=launch({...s},n=>[a,a,255][turn++]%n),{fell}=read(next.run).play
  if(met.has(fell))continue
  met.add(fell);yield {wedge:fell,next}
 }
}
function dealer(s,at){
 const it=dealerOf(s),{group,lines}=known(s.house)
 assert.equal(it.coins,read(s.run).play.now.purse,at);assert(purseOf(s.house)>=it.coins,at)
 assert(it.moves.length>=2&&it.moves.every((m,i)=>m.n===i+1&&m.cost>0&&m.lines.length),at)
 // no rule of the dealer is left out, and none is shown twice
 const told=it.moves.flatMap(m=>m.lines.length).reduce((a,b)=>a+b,0)+restOf(s.house).length+it.moves.length+1
 assert.equal(told,lines.length,at+' lines='+lines.map(word).join(' | '))
 for(const now of [{},{tell:1,purse:3},{tell:2,purse:1},{tell:0,purse:0}]){
  const here=staged(s,now),{told,marks}=dealerOf(here)
  for(const boost of [0,1,2]){
   const view={...here,boost},shown=dealerOf(view).marks
   if(!told){assert.deepEqual(shown,[],at);seen.free++;continue}
   for(const {wedge,next} of landings(view)){
    const bare=staged(view,{tell:0}),same=[...landings(bare)].find(l=>l.wedge===wedge).next
    // a move that does nothing for this landing leaves all but the dealer's own books as they are
    const book=run=>{const {bank,nudges,alert,rust,left}=read(run).play.now;return [bank,nudges,alert,rust,left].join()}
    if(!shown.includes(wedge))assert.equal(book(next.run),book(same.run),at+' wedge '+wedge+' suffers unmarked')
    else seen.marked+=book(next.run)!==book(same.run)
   }
  }
  assert.equal(marks.length,new Set(marks).size)
 }
}
{
 const s=begin(ask(orders.sail,seed,base()));let site=0
 pick(s,s.choices[0]);assert.equal(s.house,'')
 for(;site<11;site++){
  const at='seed='+seed+' site='+site
  settle(s,staged(s,{bank:Math.ceil(sheet(s).goal/25)+4}).run);cashOut(s);offer(s,pack(s))
  // the dealer who waits counts for what a card asks for, before the card is taken
  const choice=s.choices[0],bars=site===4||site===10,laid=structuredClone(s)
  while(laid.phase==='draft')pick(laid,laid.choices[0])
  lay(laid)
  const barred=bars?known(laid.choices[0]).group:[],asked=s.picks===1&&targetWith(s,choice,barred)
  while(s.phase==='draft')pick(s,s.choices[0])
  assert.equal(s.phase,'route',at);assert.deepEqual(s.choices,[],at)
  // nothing is lost when the page closes before the ways are laid out, or after that
  assert.deepEqual(again(s).run,s.run,at);assert.equal(again(s).phase,'route',at)
  const before=again(s),want=routeWords(s)
  lay(s);assert.deepEqual(lay(before).choices,s.choices,at);assert.deepEqual(again(s).choices,s.choices,at)
  assert.deepEqual(want,routeWords(s),at)
  const boss=site===4||site===10
  assert.equal(s.choices.length,boss?1:2,at);assert(s.choices.every(isWay),at);assert(s.choices.every(id=>isDealer(id)===boss),at)
  assert.deepEqual(s.choices.map(id=>known(id).site),s.choices.map(()=>site+1),at)
  assert(s.choices.every(id=>!s.cards.includes(id)),at)
  assert(coming(s).site===site+1,at)
  const usual=sheet(s).next
  assert(usual>=GOALS[site+1]*.5&&usual<=GOALS[site+1]*2,at+' next='+usual)
  const id=s.choices[(seed+site)%s.choices.length],goals=s.choices.map(other=>targetWith(s,other))
  assert(goals.every(n=>n>=usual*.99&&n<=usual*1.41),at+' goals='+goals+' usual='+usual)
  seen.raised+=goals.some(n=>n>usual)
  const goal=goals[s.choices.indexOf(id)],rel=[...s.rel]
  pick(s,id)
  assert.deepEqual([s.phase,s.house,6*s.stage-6+s.floor,sheet(s).goal],['ready',id,site+1,goal],at)
  assert.deepEqual(s.rel,rel,at+' a route is no relic')
  assert.equal(again(s).house,id,at)
  if(boss){dealer(s,at);if(asked)assert.equal(asked,goal,at+' the pack told another target');seen.barred+=asked>usual}
  else assert.equal(dealerOf(s),null,at)
  const shown=gauges(s)
  Object.keys(shown).forEach(name=>seen.gauges.add(name))
  assert.equal(!!shown.coins,boss,at)
  if(shown.pressure&&!shown.pressure.opens){
   const full=staged(s,{steam:5})
   if(gauges(full).pressure.opens){
    seen.open++
    const shut=launch({...full},n=>3%n),open=launch({...full,valve:true},n=>3%n)
    assert(read(open.run).play.now.steam<read(shut.run).play.now.steam,at+' an open valve keeps its pressure')
    assert.equal(open.prev.vent,true,at);assert.equal(shut.prev?.vent??false,false,at);assert.equal(open.valve,false,at)
   }
  }
  seen.quiet+=!Object.keys(shown).length
 }
}
assert(seen.marked>8,'marked='+seen.marked);assert(seen.free,'nothing was announced only once')
console.log('[ways] part='+PART+' '+Object.entries(seen).map(([k,v])=>k+'='+(v instanceof Set?[...v].join('+'):v)).join(' '))
