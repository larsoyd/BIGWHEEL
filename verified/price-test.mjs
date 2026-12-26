import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {orders,readCards} from '../src/wire.js'
import {base,card,rule,start} from './count.mjs'
import {mark} from './lab/rules.js'
import {ONE,price,won} from './lab/lab.mjs'
import {plainWorth,tooLong,tried} from './plain.mjs'
import {labs,mark as sources} from './sources.mjs'

assert.equal(mark,sources(labs),'verified/lab/rules.js is older than its sources, run: node verified/wasm.mjs')

// What the rules say a whole floor is worth beside a plain try of everything the game allows
const spins=n=>run=>{run.play.now.left=run.play.before.left=n;return run}
const worth=z=>(bank,found)=>(found===3?z.found:z.plain)[bank>=z.marks[1]?2:bank>=z.marks[0]?1:0]+z.chip*Math.min(bank,2**20)
// Faces of the die that find the same, by one of each and how many there are
const sides=run=>{const n=1+Math.min(3,run.build.flatMap(c=>c.parts).reduce((sum,p)=>sum+(p.does===52)*p.size,0));return [[255,256-32*n],[0,18*n],[18,8*n],[26,6*n]]}
const asked=(run,z)=>price(run.entry,run.build,z,{now:run.play.now})
function agree(run,z,name,how){
 const said=asked(run,z),{sum,all}=plainWorth(run,worth(z),{lost:z.lost,dice:sides(run),...how})
 assert(said.kind==='exact'||said.kind==='bounded',name+' has no worth: '+said.kind)
 assert.equal(said.kind,said.low===said.high?'exact':'bounded')
 assert(BigInt(said.low)*all<=sum&&sum<=BigInt(said.high)*all,name+': '+said.low+' to '+said.high+' leaves out '+Number(sum*1000000n/all)/1e6)
 assert(said.high-said.low<=20,name+' is '+(said.high-said.low)+' wide')
 return said
}
const few=spins(2),part=n=>Math.round(ONE*n)
const plain=card(100,rule(1,1,2)),[HIT,LAST]=[2,2**13]
const none={marks:[0,0],plain:[0,0,0],found:[0,0,0],lost:0,chip:0}
const at=(site,aim,...parts)=>few(start({site,aim,build:parts.length?[plain,card(2,...parts)]:[plain]}))

// Each part of a prize alone, and the same floor without it
const parts={
 'a cleared floor':[at(1,30),{...none,plain:[0,0,ONE]},{plain:[ONE,ONE,0]}],
 'the first mark':[at(2,20),{...none,marks:[33,45],plain:[0,ONE,ONE]},{plain:[0,0,ONE]}],
 'the second mark':[at(2,20),{...none,marks:[33,45],plain:[0,0,ONE]},{marks:[33,60]}],
 'a found reroll':[at(2,20),{...none,found:[0,0,ONE]},{found:[ONE,ONE,0]}],
 'a found reroll behind both marks':[at(2,20),{...none,marks:[24,33],found:[0,part(.3),ONE]},{found:[0,part(.3),part(.3)]}],
 'chips':[at(2,20),{...none,chip:4096},{chip:4095}],
 'a lost floor':[at(2,30),{...won,lost:part(.5)},{lost:part(.25)}]
}
for(const [name,[run,z,less]] of Object.entries(parts)){
 const said=agree(run,z,name)
 assert(asked(run,{...z,...less}).high<said.low,name+' is worth nothing')
}

// Each effect that the bonus, the look or a nudge goes through, and the floor without it
const about={
 'a wider bonus':[1,30,rule(52,2)],
 'a bonus that is always a spin':[1,30,rule(53)],
 'more nudges':[2,40,rule(5,2)],
 'a first spin that lands twice':[1,30,rule(39)],
 'the last wedge seen ahead':[2,30,rule(46,1,LAST+1)],
 'a second wedge that pays':[2,30,rule(16,2,HIT)]
}
for(const [name,[site,aim,...effect]] of Object.entries(about)){
 const said=agree(at(site,aim,...effect),won,name)
 assert.notEqual(said.low,asked(at(site,aim),won).low,name+' makes no difference')
}

// Every face of the die by itself, on a plain floor and before a boss
const faces=Array.from({length:256},(_,die)=>[die,1])
for(const site of [1,5])agree(spins(1)(start({site,aim:14,build:[plain]})),won,'one spin on floor '+(site+1),{dice:faces})

// Relics as they are dealt, with prizes of all kinds
let dealt=0,left=0
for(let seed=1;seed<=16;seed++){
 const deal=k=>readCards([1,...ask(orders.card,base,seed,k)])[0],roll=n=>part((seed*n%17)/17)
 const run=spins(seed%4?1:2)(start({site:1+seed%11,aim:6+seed,build:[deal(100+seed%6),deal(3+seed%33),deal(36+(seed*7+2)%30)]}))
 const z={marks:[9+seed,14+seed],plain:[roll(3),roll(5),roll(7)],found:[roll(4),roll(6),ONE],lost:roll(2),chip:seed%3*512}
 try{agree(run,z,'a floor from seed '+seed,{limit:8e4});dealt++}catch(e){if(e!==tooLong)throw e;left++}
}
assert(dealt>9,'too few floors were tried: '+dealt)

// What has no worth says so and why
const run=at(1,30)
assert.equal(price(run.entry,run.build,won,{now:run.play.now,room:20}).kind,'unavailable')
assert.equal(price(run.entry,run.build,{...won,plain:[0,0,ONE+1]}).kind,'invalid')
assert.equal(price({...run.entry,site:12},run.build).kind,'invalid')
console.log('[price] parts='+Object.keys(parts).length+' effects='+Object.keys(about).length+' dealt='+dealt+' left='+left+' moves='+tried.moves)
