import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {guess,orders,read,write} from './src/wire.js'
import {base,begin,coin,deal,sheet} from './src/dealt.js'
import * as g from './src/run.js'
import {isActive,startRun} from './src/session.js'
import {about,danger,moves,onWheel,outlooks,perk,pips,rises,status,steering} from './src/hud.js'

// What the panels beside the wheel say, for runs of both kinds
const ALWAYS=1,OPENS=2**29,rule=(does,size=1,needs=ALWAYS,counts=0)=>({needs,counts,does,size})
const blank=read(deal(1).run)
let seed=1
// A run whose playstyle has these rules. Cards are known by the run's seed, so each has its own
function run(parts,{site=0,relics=[]}={}){
 const own=[{k:100,rank:2,face:72,parts},...relics.map((parts,k)=>({k,rank:0,face:k,parts}))]
 const next={k:40,rank:0,face:40,parts:[rule(1,1,2**40)]}
 const s=g.recover({state:{rules:3,run:write({...blank,seed:seed++,stage:2,build:own,offers:[next],picks:1,entry:{...blank.entry,site}}),met:[],boost:0,best:0,wins:0}})
 g.pick(s,s.choices[0])
 assert.equal(s.phase,'ready')
 return s
}
const spin=(s,i)=>{
 const {odds}=g.sheet(s),roll=odds.slice(0,i).reduce((a,b)=>a+b,0)
 let n=0
 return g.launch(s,()=>n++?255:roll)
}

// lamps: one for each spin of the floor, spent ones stay
let s=g.newRun()
assert.deepEqual(pips(s),{left:5,all:5,next:1})
s=g.resolveSpin(s,5);assert.deepEqual(pips(s),{left:4,all:5,next:1})
s={...g.newRun(),style:2};s=g.resolveSpin(s,5);s=g.resolveSpin(s,5)
assert.deepEqual(pips(s),{left:1,all:5,next:1});assert.deepEqual(pips(g.resolveSpin(s,5)),{left:0,all:5,next:0})
s=run([rule(66,1,OPENS)]);assert.deepEqual(pips(s),{left:5,all:5,next:2})
s=spin(s,5);s=spin(s,5);assert.deepEqual(pips(s),{left:1,all:5,next:1})
s=spin(s,5);assert.deepEqual(pips(s),{left:0,all:5,next:0})
s=spin(run([rule(6,1,2**12)]),5);assert.deepEqual(pips(s),{left:5,all:6,next:1})

// what the pack holds for sure, and what more chips would add
const at=(s,chips)=>{
 const r=read(s.run),bank=Math.ceil(chips/coin),{now,before}=r.play
 return g.recover({state:{...s,run:write({...r,play:{...r.play,now:{...now,bank},before:{...before,bank}}})}})
}
s=run([rule(1,1,2**40)]);const {goal,rare,epic}=g.sheet(s),say=n=>new Intl.NumberFormat('en-US').format(coin*Math.ceil(n/coin))
assert.equal(perk(at(s,goal)),'Rare at '+say(rare));assert.equal(perk(at(s,rare)),'Rare · Epic '+say(epic));assert.equal(perk(at(s,epic)),'Epic or better')
s=run([rule(47,1,OPENS)])
assert.equal(perk(at(s,goal)),'Rare · Epic '+say(g.sheet(s).rare));assert.equal(perk(at(s,g.sheet(s).rare)),'Epic · Legendary '+say(g.sheet(s).epic));assert.equal(perk(at(s,g.sheet(s).epic)),'Legendary')
s=run([rule(47,1,OPENS),rule(70,1,OPENS)])
assert.equal(perk(at(s,g.sheet(s).rare)),'Epic or better')
const old={...g.newRun(),floor:2,rel:['hot','vip']}
assert.equal(perk({...old,bank:1400}),'Rare at 2,310');assert.equal(perk({...old,bank:2310}),'Rare · Epic 3,150')
assert.deepEqual([500,2310,3150].map(n=>rises(old,1400,n)),[false,true,true]);assert.equal(rises(old,2310,3149),false)

// nudges from the far left to the far right
s=spin(run([rule(5,1,OPENS)]),2);assert.deepEqual(moves(s).map(m=>m.d),[-1,1]);assert(moves(s).every(m=>m.valid))
s=spin(run([rule(37,1,OPENS)]),2);assert.deepEqual(moves(s).map(m=>m.d),[-2,-1,1,2]);assert.deepEqual(moves(s).map(m=>m.i),[0,1,3,4]);assert(moves(s).every(m=>m.valid))
assert.deepEqual(moves(g.resolveSpin(g.newRun(),5)).map(m=>m.d),[-1,1])

// what saves a run from a skull, the most useful first
s=g.newRun();assert.deepEqual(danger(s),{exposed:false,text:'Nudge saves'});assert.deepEqual(danger({...s,nudges:0}),{exposed:true,text:'Sudden death'})
assert.deepEqual(danger({...s,phase:'escape'}),{exposed:false,text:'Nudge now'})
s=run([rule(34,2,OPENS)]);assert.deepEqual(danger(s),{exposed:false,text:'Relic saves'});assert.deepEqual(danger({...s,nudges:0}),{exposed:false,text:'Relic saves'})
s=run([rule(1)]);assert.deepEqual(danger({...s,nudges:0}),{exposed:true,text:'Sudden death'});assert.deepEqual(danger({...s,nudges:0,lives:1}),{exposed:false,text:'One more try'})

// what a spin with each pick pays on average, worked out from all sixteen wedges
for(const old of [g.newRun(),{...g.newRun(),floor:3,rel:['cherry','double','vip'],left:6},{...g.newRun(),stage:2,floor:1,rel:['cherry','double','vip','coin','gun','rum','helm'].slice(0,7)}]){
 const reefs=g.skulls(old)
 outlooks(old).forEach(({open,pays},boost)=>{
  assert(open);assert.equal(pays*16,Array.from({length:16},(_,i)=>reefs.includes(i)?0:g.evaluate({...old,boost},i).points).reduce((a,b)=>a+b,0))
 })
}
// a loaded wheel counts its wedges as often as they come up
s=run([rule(44,1,2**7),rule(1,3,2**4)]);{
 const {odds,skulls:reefs}=sheet(s),all=odds.reduce((a,b)=>a+b,0)
 assert(all>16)
 outlooks(s).forEach(({pays},pick)=>assert(Math.abs(pays*all-odds.reduce((sum,n,i)=>sum+(reefs>>i&1?0:n*guess(s.run,i,pick,false).points),0))<1e-6))
}
// the averages follow the valve, which opens only while there is pressure
s=run([rule(96,2,ALWAYS),rule(1,3,2**44)]);assert.deepEqual(outlooks({...s,valve:true}).map(e=>e.open),[false,false,false]);s=spin(s,1);{
 const {odds,skulls:reefs}=sheet(s),all=odds.reduce((a,b)=>a+b,0),sums=by=>[0,1,2].map(pick=>odds.reduce((sum,n,i)=>sum+(reefs>>i&1?0:n*guess(s.run,i,pick+by,false).points),0)/all)
 const shut=outlooks(s),open=outlooks({...s,valve:true})
 sums(0).forEach((n,i)=>assert(Math.abs(shut[i].pays-n)<1e-6));sums(3).forEach((n,i)=>assert(Math.abs(open[i].pays-n)<1e-6));assert(open.every((e,i)=>e.open&&e.pays>shut[i].pays))
}
s=run([rule(67,1,OPENS)]);s=spin(s,1);assert.deepEqual(outlooks(s).map(e=>e.open),[0,1,2].map(i=>i!==read(s.run).play.pick))
assert.deepEqual([0,12.4,137.5,9999.4,9999.5,12345,100000,1234567,45600000].map(about),['≈0','≈12','≈138','≈9,999','≈10K','≈12.3K','≈100K','≈1.23M','≈45.6M'])
// a suit button has room for six characters, and suits a percent apart still read differently
for(let n=1;n<1e9;n*=1.0037){
 const [,number,unit]=/^≈([\d,.]+)([KM]?)$/.exec(about(n)),value=+number.replaceAll(',','')*({K:1e3,M:1e6}[unit]??1)
 assert(about(n).length<7,about(n));assert(Math.abs(value-n)<=Math.max(.5,n*.005),n+' '+about(n))
}

// a suit that can't be picked twice gives way to the best open one
s=run([rule(67,1,OPENS)]);s.boost=1
s=spin(s,5);assert.equal(s.last,1);assert.notEqual(s.boost,1)
const {suits}=sheet(s);assert(!suits[1].open);assert.equal(suits[s.boost].pays,Math.max(suits[0].pays,suits[2].pays))
assert.deepEqual(g.recover({state:JSON.parse(JSON.stringify(s))}),s)

// what a playstyle has going right now
assert.equal(status(run([rule(1,1,2**40)])),'Epic')
assert.equal(status(spin(run([rule(7,2)]),5)),'+50 on all numbers')
assert.equal(status(spin(run([rule(30,1)]),5)),'−25 on all numbers')
assert.equal(status(spin(run([rule(8,2)]),5)),'Next match ×3')
assert.equal(status(spin(run([rule(10)],{site:3}),0)),'Skulls asleep')
assert.equal(status(spin(run([rule(1,1,ALWAYS,2)]),4)),'1 match')
assert.equal(status(spin(run([rule(4,4,2**36)]),4)),'♥ ○ ○')
assert.equal(status(spin(run([rule(7,2),rule(8,2),rule(1,1,ALWAYS,2)]),5)),'+50 on all numbers · Next match ×3')
assert.equal(status(g.newRun()),g.styleStatus(g.newRun()))

// a run starts from what was dealt ahead, with the picked playstyle and the player's records
const words=ask(orders.deal,77,base()),prior={...g.newRun(12345,2),phase:'lost'},table=begin(words)
for(const id of table.choices){
 const next=startRun(prior,words,id)
 assert.equal(next.style,id);assert.equal(next.phase,'ready');assert.equal(next.best,12345);assert.equal(next.wins,2)
 assert.deepEqual(g.recover({state:JSON.parse(JSON.stringify(next))}),next)
}
assert.throws(()=>startRun(prior,words,'nothing'),/Unknown relic/)
assert.deepEqual(begin(words),deal(77))
// a lost run goes on while it has a life
s=run([rule(1,1,2**40)]);assert(isActive(s,false)||isActive(s,true))
assert.equal(isActive({...s,phase:'lost',lives:0},true),false);assert.equal(isActive({...s,phase:'lost',lives:1},true),true);assert.equal(isActive({...s,phase:'won',lives:1},true),false)
console.log('[hud] ok')

// skulls that wake with the target wait for the spin that risks them
for(const kind of ['dealt','older']){
 const fresh=kind==='dealt'?run([rule(1,1,2**40)]):g.newRun(),early=g.skulls(fresh)
 assert.deepEqual(onWheel(fresh,null),early,'a floor that has just opened shows its skulls')
 const met=kind==='dealt'?at(fresh,g.targetFor(fresh)):{...fresh,bank:g.targetFor(fresh)}
 assert(g.secured(met));assert(g.skulls(met).length>early.length,'no skull wakes with the target')
 assert.deepEqual(onWheel(met,early),early,'skulls woke before anybody spun on')
 assert.deepEqual(onWheel(met,early,true),g.skulls(met),'a spin hides the skulls that it risks')
 assert.deepEqual(onWheel(met,null),early,'a page that opens here shows the skulls that wake')
 const over=structuredClone(met);g.cashOut(over)
 assert.equal(over.phase,'clear');assert.deepEqual(onWheel(over,early),early,'skulls came up on a floor that is over');assert.deepEqual(onWheel(over,null),early)
}
const calm=run([rule(35,1,OPENS)]);assert.deepEqual(onWheel(at(calm,g.targetFor(calm)),g.skulls(calm)),g.skulls(calm))

// a nudge button has the colour of what it does to the chips
const press=(delta,more={})=>steering([{d:-1,valid:true,skull:false,n:50,points:50,delta,...more}],1)
assert.match(press(50),/<b class="gain">\+50<\/b>/);assert.match(press(-1250),/<b class="cost">−1,250<\/b>/)
assert.match(press(0),/<b>0<\/b>/);assert.match(press(0,{valid:false,skull:true}),/ disabled>.*<b>Skull<\/b>/)
assert.match(press(50),/1 nudge left/)
console.log('[hud] ok skulls and nudges')
