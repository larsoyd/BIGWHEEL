import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {goals as casino} from '../src/run.js'
import {charts} from '../src/blacktide.js'
import {cardWords,entryWords,listWords,orders,read,readCards,write} from '../src/wire.js'

// Part 0 deals relics, 1 playstyles and 2 packs
const part=process.argv[2]??'all',runs=n=>part==='all'||part===String(n)
const goals=[...casino,...charts.map(c=>c.goal)].with(2,1500)
const base=ask(orders.base)
const deal=(seed,k)=>{const words=ask(orders.card,base,seed,k);return words.length?readCards([1,...words])[0]:null}
const sea=k=>k>=36&&k<45||k>=54&&k<72
const strength=(card,parts=card.parts)=>ask(orders.power,+sea(card.k),cardWords({...card,parts}))[0]
const cost=does=>does>=20&&does<32||does>=64&&does<80,twist=does=>does>=80

// Effects by number, each with a seed and a place where it gets dealt
const relics={
 1:[1,7],2:[2,54],3:[1,28],4:[1,0],5:[3,57],6:[1,42],7:[6,17],8:[3,20],9:[36,23],10:[5,35],11:[1,0],12:[2,45],
 13:[3,36],14:[1,35],15:[1,5],16:[8,60],17:[71,64],18:[17,63],19:[5,14],20:[1,63],21:[1,28],22:[2,59],23:[1,70],24:[11,13],
 25:[3,36],26:[77,21],27:[28,46],28:[1,35],29:[3,57],30:[10,31],32:[4,67],33:[1,28],34:[3,36],35:[1,56],36:[3,27],37:[1,63],
 38:[3,20],39:[2,31],40:[1,21],41:[2,24],42:[2,45],43:[21,42],44:[2,10],45:[4,18],46:[3,6],47:[31,34],48:[12,18],49:[2,17],
 50:[20,60],51:[6,3],52:[1,7],53:[4,46],54:[2,52],55:[1,14],56:[2,54],57:[9,35],64:[2,31],65:[1,14],66:[5,35],67:[63,34],
 68:[2,24],69:[2,68],70:[1,0],71:[1,21],72:[3,27],80:[4,67],81:[1,49],82:[1,56]
}
const styles={
 1:[1,102],2:[4,100],3:[1,104],4:[1,103],5:[19,102],6:[1,104],7:[6,105],8:[25,103],9:[80,100],10:[49,102],11:[1,100],12:[10,101],
 13:[1,101],14:[6,101],15:[3,105],16:[18,101],17:[5,100],18:[31,102],19:[9,101],20:[1,104],21:[2,100],22:[1,105],23:[1,102],24:[6,104],
 25:[55,100],26:[103,102],27:[18,100],28:[2,102],29:[20,101],30:[10,105],32:[2,102],33:[6,102],34:[6,101],35:[2,101],36:[1,101],37:[4,104],
 38:[4,103],39:[3,105],40:[11,104],41:[11,105],42:[3,101],43:[10,104],44:[1,102],45:[3,101],46:[3,103],47:[5,102],48:[4,105],49:[14,105],
 50:[25,104],51:[4,102],52:[1,103],53:[6,100],54:[13,104],55:[1,105],56:[2,103],57:[5,103],64:[1,101],65:[1,103],66:[9,103],67:[254,103],
 68:[25,102],69:[3,105],70:[7,101],71:[10,101],72:[2,103],80:[1,100],81:[14,104],82:[5,100]
}
const bands={relic:[[420,540],[560,700],[720,880],[900,1100]],style:[[390,480],[480,570],[570,680],[700,850]]}
let cards=0,lines=0
function check(card,name){
 const style=card.k>=100,own=ask(orders.base)[+sea(card.k)],power=strength(card)
 const [low,high]=bands[style?'style':'relic'][card.rank]
 assert(power>=own+low*1000&&power<=own+high*1000,name+' adds '+(power-own)+' and should add '+low+' to '+high+' thousand')
 const costs=card.parts.filter(p=>cost(p.does)),twists=card.parts.filter(p=>twist(p.does)),gains=card.parts.filter(p=>!cost(p.does)&&!twist(p.does))
 assert(gains.length>=1&&gains.length<=2,name+' has '+gains.length+' gains')
 assert.equal(costs.length,card.rank===3?0:1,name+' has the wrong number of costs')
 if(card.rank===3)assert.equal(twists.length,0,name+' is Legendary and has a twist')
 for(const part of card.parts){
  if(twist(part.does))continue
  const without=strength(card,card.parts.filter(p=>p!==part))
  // a gain adds two points over three floors, a cost takes at least half of what its rarity asks
  assert(cost(part.does)?without>=power+500*[150,90,30][card.rank]:without+2e4<=power,name+' has a line that hardly matters: '+JSON.stringify(part))
  lines++
 }
 cards++
}
for(const [i,[kind,list]] of [['relic',relics],['style',styles]].entries())if(runs(i))for(const [does,[seed,k]] of Object.entries(list)){
 const card=deal(seed,k),name=kind+' '+k+' of seed '+seed
 assert(card?.parts.some(p=>p.does===+does),name+' no longer has effect '+does)
 assert.equal(k>=100,kind==='style')
 check(card,name)
 assert.deepEqual(deal(seed,k),card,name+' changes when it is dealt again')
}
const all=[...Array(83).keys()].filter(n=>n&&n!==31&&(n<58||n>63&&n<73||n>79))
assert.deepEqual(Object.keys(relics).map(Number),all,'effects without a relic')
assert.deepEqual(Object.keys(styles).map(Number),all,'effects without a playstyle')

// Packs follow the floor, the guarantee and what is already owned
const sets=[k=>k<36,k=>k<36||k>=45&&k<54,k=>k>=36&&k<45||k>=54&&k<63,k=>k>=36&&k<45||k>=54]
let packs=0,high=0,near=0,seen=[0,0,0,0]
if(runs(2))for(const seed of [1,2,3,4,5,6,26])for(let site=seed%2;site<11;site+=2){
 const run=read(ask(orders.deal,seed,base)),least=(seed+site)%4
 assert.equal(run.offers.length,3)
 assert.equal(new Set(run.offers.map(c=>c.k)).size,3)
 run.build=[run.offers[0]];run.offers=[];run.entry.site=run.entry.held=site
 for(const k of [seed,seed+9,seed+20])if(site>k%6){const card=deal(seed,k);if(card)run.build.push(card)}
 const pack=readCards(ask(orders.pack,base,least,0,write(run))),name='pack of seed '+seed+' after floor '+(site+1)
 const wide=n=>run.build.flatMap(c=>c.parts).filter(p=>p.does===n).length
 assert.equal(pack.length,Math.max(2,Math.min(4,3+wide(49)-Math.min(wide(69),3+wide(49)))),name+' has the wrong size')
 assert(pack.some(c=>c.rank>=Math.min(least,wide(70)?2:3)),name+' breaks its guarantee')
 assert.equal(new Set([...pack,...run.build].map(c=>c.k)).size,pack.length+run.build.length,name+' repeats a relic')
 const set=site<3?0:site<5?1:site<8?2:3
 for(const card of pack){assert(sets[set](card.k),name+' holds relic '+card.k);assert.equal(card.face,card.k);seen[set]++}
 // no card lifts the next floor past the limit, which leaves more room the more relics there are
 const next={...run.entry,site:site+1,aim:goals[site+1]/25,held:0,scars:0,rerolls:run.rerolls,surplus:0,nudges:0,spins:0}
 const odds=list=>ask(orders.odds,entryWords(next),listWords(list))[0],now=odds(run.build)
 for(const card of pack){
  const past=odds([...run.build,card])-now-[2e5,25e4,32e4,42e4][card.rank]-4e4*(site+1),room=15e3*run.entry.held
  if(past>room)high++
  else if(past>0)near++
 }
 packs++
}
assert(high<=1,high+' offered cards lift the odds too far')
assert(!runs(2)||near,'no offered card needs the room that relics give')
console.log('[deal] part='+part+' effects='+all.length+' cards='+cards+' lines='+lines+' packs='+packs+' offered='+seen.join('/')+' high='+high+' near='+near)
