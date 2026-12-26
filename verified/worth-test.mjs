import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {entryWords,listWords,move,orders,read,readCards,report,write} from '../src/wire.js'
import {ROOM,compare,millionths,readWorth,sharpest,worthWords} from '../src/odds.js'
import {base,card,counted,moves,rule,start} from './count.mjs'

// What the solver says of a floor beside a plain count of all outcomes, before any rounding
const words=(run,how)=>worthWords(run.entry,run.build,how)
const worth=(run,how)=>readWorth(ask(words(run,how)))
const parts=run=>report(write(run)).odds.reduce((a,b)=>a+b)
const [HIT,MISS,FLED]=[2,4,2**43]
const plain=card(100,rule(1,1,2)),short=card(1,rule(25,3)),twice=card(2,rule(39)),often=(...ks)=>card(3,...ks.map(k=>rule(44,1,2**k)))
const exact=(run,how,name)=>{
 const [won,all]=counted(run)
 assert.deepEqual(worth(run,how),{kind:'exact',low:won,high:won,all},name)
 return {won,all}
}

// Wheels of 16 to 31 parts. A first spin that lands twice on 31 has more ways than 64 bits hold
const wheels=[[1,16],[1,21,4],[1,26,4,5],[1,30,4,5,9],[9,30,8,9],[1,31,4,5,6],[3,31,4,5,6],[5,31,4,5,6]].map(([site,many,...ks],i)=>{
 const run=start({site,aim:i%2?4:20,build:[plain,short,twice,...ks.length?[often(...ks)]:[]]})
 assert.equal(parts(run),many,'parts of the wheel on floor '+site)
 const {won,all}=exact(run,{},many+' parts that land twice')
 assert.equal(all,BigInt(many)**13n)
 // the older question floors the same count, and has no answer for 31 parts
 const old=ask(orders.odds,entryWords(run.entry),listWords(run.build))
 assert.deepEqual(old,many>30?[]:[Number(won*1000000n/all)])
 return won
})
assert(wheels.filter(won=>won>2n**64n).length>1,'too few counts that 64 bits can not hold')

// Floors with pressure and a valve, with crates, with a contract, and with a dealer who answers
const VALVE=2**44,MATCH=2,GOLD=8,LAST=2**46,first=2**49,third=2**51
const vessel=card(2,rule(96,2,MISS),rule(1,3,VALVE,27),rule(29,1,VALVE)),cargo=card(2,rule(97,2,GOLD),rule(4,2,1,28),rule(101,1,MISS)),
 contract=card(2,rule(78,3),rule(99,1,MATCH),rule(103,1,MISS),rule(4,40,LAST)),
 dealer=[card(2,rule(73,4),rule(74,1),rule(76,2),rule(77,3)),card(3,rule(27,1,first),rule(20,3,third),rule(98,1,MATCH),rule(4,9,2**52))]
let vented=0
for(const [name,build] of Object.entries({vessel:[vessel],cargo:[cargo],contract:[contract],dealer,'vessel and dealer':[vessel,card(3,rule(73,3),rule(75,1),rule(20,2,2**50),rule(102,1,MISS))]}))for(const site of [1,3]){
 const run=start({site,aim:name==='contract'?45:28,build:[plain,card(1,rule(25,2)),...build]})
 const {won,all}=exact(run,{},name+' on floor '+site)
 assert(won>0n&&won<all,name+' is won or lost whatever happens')
 for(let a=1;a<16;a+=5){
  const said=move('spin',write(run),{a})
  if(!said.length)continue
  const next=read(said)
  if(next.play.phase)continue
  if(next.play.now.steam)vented++
  exact(next,{now:next.play.now},name+' after wedge '+a)
 }
}
assert(vented>2,'too few moments under pressure: '+vented)
// pressure from the start, on a first spin that lands twice
const early=start({site:2,aim:30,build:[plain,short,twice,card(4,rule(96,3),rule(4,8,VALVE,27),rule(4,5,VALVE+MATCH))]}),lazy=start({site:2,aim:30,build:[plain,short,twice,card(4,rule(96,3))]})
assert(exact(early,{},'a valve on a double fall').won>exact(lazy,{},'no valve on a double fall').won)
// the cards of a floor count for its rules but are no relics of the player
const lone=start({site:2,aim:44,build:[plain,short,card(2,rule(4,4,1,10))]}),ours={...lone,age:1,house:[{...card(7,rule(97,1,MISS),rule(1,2,1,28)),k:112}]}
const both=counted(ours),told=readWorth(ask(worthWords(ours.entry,[...ours.build,...ours.house],{})))
assert.deepEqual([told.low,told.high],[both[0],both[0]]);assert(both[0]>counted(lone)[0])

// A later moment of a floor counts the ways that are left
let later=0
const [HALF,ROUND]=[2**25,2**34],reader=card(2,rule(4,30,HALF),rule(4,20,ROUND))
for(const build of [[plain,short],[plain,card(2,rule(5,2))],[plain,short,card(2,rule(4,10),rule(23,5,MISS))],[plain,reader],[plain,short,card(2,rule(4,7,1,11))]])for(let a=0;a<16;a+=3){
 const run=start({site:2,aim:30,build}),said=move('spin',write(run),{a})
 if(!said.length)continue
 const next=read(said)
 if(next.play.phase||next.play.now.left>2)continue
 later++
 exact(next,{now:next.play.now},'a moment after wedge '+a)
}
assert(later>5,'too few later moments: '+later)

// Both ends hold the exact count, and more room for a row never moves them apart
const inside=(run,name)=>{
 const {low:won,all,kind}=worth(run)
 assert.equal(kind,'exact',name)
 let wide=null,open=0
 for(let shift=14;shift>=0;shift--){
  const said=worth(run,{shift})
  assert(said.low<=won&&won<=said.high&&said.high<=all&&said.all===all,name+' leaves its ends at '+shift)
  assert.equal(said.kind,said.low===said.high?'exact':'bounded')
  if(wide)assert(said.low>=wide.low&&said.high<=wide.high,name+' widens at '+shift)
  if(said.kind==='bounded')open++
  wide=said
 }
 assert(wide.low===won&&wide.high===won,name)
 return open
}
const deal=(seed,k)=>readCards([1,...ask(orders.card,base,seed,k)])[0]
let bounded=0
for(const build of [[plain,short],[plain,short,card(2,rule(4,10),rule(13,5,HIT))],[plain,card(2,rule(4,10),rule(23,5,MISS))],[plain,short,card(2,rule(5,2),rule(3,4,FLED))]]){
 const run=start({site:2,aim:30,build})
 if(build.includes(short))exact(run,{},'a small floor')
 bounded+=inside(run,'a small floor')
}
for(let seed=1;seed<=4;seed++){
 const run=start({site:2+2*seed,aim:200+300*seed,build:[deal(seed,100+seed),deal(seed,3+seed),deal(seed,40+seed)]})
 bounded+=inside(run,'a dealt floor from seed '+seed)
}
assert(bounded>30,'too few answers with two ends: '+bounded)

// A table without room has no answer, never a wrong one, and a coarser question may still fit
const big=start({site:8,aim:3000,build:[deal(5,104),deal(5,9),deal(5,50)]}),full=worth(big),before=ask(orders.odds,entryWords(big.entry),listWords(big.build))
assert.equal(full.kind,'exact')
const fits=[]
for(const room of [0,1,500,5000,50000,ROOM])for(const shift of [0,4,8,14]){
 const said=worth(big,{shift,room})
 if(said.kind==='unavailable'){assert.equal(said.low,undefined);continue}
 assert(said.low<=full.low&&full.high<=said.high&&said.all===full.all)
 fits.push(room+' '+shift)
}
assert(!fits.some(name=>name.startsWith('0 '))&&fits.includes(ROOM+' 0')&&!fits.includes('5000 0')&&fits.includes('5000 8'),fits.join(', '))
assert.deepEqual(ask(orders.odds,entryWords(big.entry),listWords(big.build)),before,'a full table left something behind')

// The sharpest answer that a budget allows only gets better with more of it
let last=null
const budgets=[],least=[...Array(300).keys()].find(room=>worth(big,{shift:14,room}).kind!=='unavailable')
assert(least>1)
assert.deepEqual([least-1,least].map(room=>sharpest(ask,big.entry,big.build,{room}).kind),['unavailable','bounded'])
for(const room of [least,300,1000,3000,10000,30000,100000,300000,1e6,ROOM]){
 const said=sharpest(ask,big.entry,big.build,{room})
 if(said.kind==='unavailable'){assert(!last,'a larger budget lost the answer');continue}
 assert.deepEqual(said,{...worth(big,{shift:said.shift,room}),shift:said.shift})
 assert(!said.shift||worth(big,{shift:said.shift-1,room}).kind==='unavailable','a sharper answer fits '+room)
 if(last)assert(said.shift<=last.shift&&said.low>=last.low&&said.high<=last.high,'more room made it worse at '+room)
 budgets.push(room+':'+said.shift)
 last=said
}
assert(last.kind==='exact'&&last.shift===0&&budgets.length>5,budgets.join(' '))
// a question that waits or makes no sense is asked once
for(const [kind,said] of [['pending',undefined],['invalid',[0]]]){
 let asked=0
 assert.deepEqual(sharpest(()=>{asked++;return said},big.entry,big.build),{kind})
 assert.equal(asked,1)
}

// Answers are compared as they are and rounded only to be shown, outwards on both sides
const of=(low,high,all)=>({kind:low===high?'exact':'bounded',low,high,all})
const huge=31n**13n
assert.equal(compare(of(huge/2n,huge/2n,huge),of(huge/2n+1n,huge/2n+1n,huge)),-1)
assert.deepEqual([huge/2n,huge/2n+1n].map(n=>millionths(of(n,n,huge))),[[499999,500000],[500000,500001]])
assert.equal(compare(of(1n,1n,3n),of(2n,2n,6n)),0)
assert.equal(compare(of(16n**12n/3n,16n**12n/3n,16n**12n),of(huge/3n,huge/3n,huge)),-1)
assert.equal(compare(of(5n,7n,10n),of(3n,4n,10n)),1)
assert.equal(compare(of(5n,5n,6n),of(6n,6n,12n)),1)
assert.equal(compare(of(3n,5n,10n),of(5n,6n,10n)),undefined)
assert.equal(compare(of(3n,6n,10n),of(5n,5n,10n)),undefined)
for(const kind of ['pending','invalid','unavailable']){
 assert.equal(compare({kind},of(1n,1n,2n)),undefined)
 assert.equal(compare(of(1n,1n,2n),{kind}),undefined)
 assert.equal(millionths({kind}),undefined)
}
assert.deepEqual(millionths(of(0n,0n,huge)),[0,0])
assert.deepEqual(millionths(of(1n,huge-1n,huge)),[0,1e6])
assert.deepEqual(millionths(of(huge,huge,huge)),[1e6,1e6])

// An answer says what it is
assert.deepEqual(readWorth(undefined),{kind:'pending'})
assert.deepEqual(readWorth([]),{kind:'unavailable'})
const invalid=[{shift:15},{room:ROOM+1},{shift:.5},{now:{...big.play.now,left:12,turn:1}},{now:{...big.play.now,charge:9}}]
for(const how of invalid)assert.deepEqual(worth(big,how),{kind:'invalid'},JSON.stringify(how).slice(0,60))
assert.deepEqual(readWorth(ask(words(big).slice(0,-1))),{kind:'invalid'})

// Every word is a whole number that the page can hold, on both sides of 2^53
for(const run of [big,start({site:1,aim:20,build:[plain,short,twice,often(4,5,6)]})])for(let turn=0;turn<=12;turn++){
 const said=ask(words(run,{now:{...run.play.now,turn,left:12-turn,bank:run.entry.aim*2}}))
 assert(said.every(n=>Number.isSafeInteger(n)&&n<2**48))
 const two=run===big?0:+!turn,{kind,low,high,all}=readWorth(said)
 assert(kind==='exact'&&low===all&&high===all)
 assert.equal(all,BigInt(parts(run))**BigInt(12-turn+two),'all ways from turn '+turn)
}
console.log('[worth] wheels='+wheels.length+' later='+later+' bounded='+bounded+' fits='+fits.length+' budgets='+budgets.join(',')+' moves='+moves)
