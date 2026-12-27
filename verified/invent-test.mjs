import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {goals as casino} from '../src/run.js'
import {charts} from '../src/blacktide.js'
import {cardWords,entryWords,listWords,orders,read,readCards,write} from '../src/wire.js'
import {base,card as made,counted,rule,start} from './count.mjs'

// The cards that newer runs invent, each held against rules that are written down here once more
const part=+(process.argv[2]??0),runs=5,goals=[...casino,...charts.map(c=>c.goal)].with(2,1500)
const sea=k=>k>=36&&k<45||k>=54&&k<72,bit=k=>2**k,asks=(p,k)=>Math.floor(p.needs/bit(k))%2>0
const one=words=>words.length?readCards([1,...words])[0]:null
const cast=(seed,k)=>one(ask(orders.cast,base,seed,k))
const cost=does=>does>=20&&does<32||does>=64&&does<80||does>=100,twist=does=>does>=80&&does<96

// The three floors that a card is tried on, with plain help beside it
const trials=[[1],[4,3,2],[8,9,3],[6,5,3],[8,9,3],[11,14,5]]
const extra={19:6e4,47:6e4,51:6e4,48:3e4,35:3e4,53:3e4,49:9e4,52:12e4,50:3e5,55:3e5,57:3e5,54:4e5,56:15e4},toll={71:18e4,69:16e4,70:12e4,72:35e4}
const total=(parts,of)=>parts.reduce((n,p)=>n+(of[p.does]??0),0)
const RED=16
function tried(n,card){
 const [site,add,plus]=trials[n],scars=site>>1
 const entry={site,old:0,aim:goals[site]/25,mild:0,held:site,scars,rerolls:1,surplus:8,nudges:1,spins:1,golds:scars,escapes:site>>2,nudged:site,matches:2*site,hold:0}
 // relics and red lines without size bring both counts to what a run has there
 const parts=card.parts.filter(p=>site>1||p.counts!==RED),red=Math.max(0,scars-parts.some(p=>cost(p.does)))
 const idle=Array.from({length:site-1},(_,i)=>made(10+i,rule(i<red?20:1,0,1)))
 return {entry,build:[made(100,...add?[rule(1,add,1),rule(2,plus,1)]:[]),...idle,made(9),{...card,k:2,parts}]}
}
const odds=(n,card)=>{const {entry,build}=tried(n,card);return ask(orders.odds,entryWords(entry),listWords(build))[0]}
const strength=(card,parts=card.parts)=>[0,1,2].reduce((sum,n)=>sum+odds(n+3*sea(card.k),{...card,parts}),0)+total(parts,extra)-total(parts,toll)

// What is remembered from spin to spin, a run remembers three such things
const recalls={
 facts:{10:'last',11:'last',18:'heat',27:'heat',35:'hits',20:'renew',19:'landed',36:'traded',25:'worth',34:'worth',44:'steam',45:'steam',47:'crates',48:'crates'},
 counts:{2:'hits',13:'hits',8:'renew',11:'worth',27:'steam',28:'crates'},
 does:{67:'last',9:'hits',26:'hits',17:'renew',7:'grown',30:'grown',8:'charge',10:'lull',27:'lull',18:'beat',96:'steam',100:'steam',97:'crates',101:'crates'}
}
const recalled=p=>[...Object.entries(recalls.facts).filter(([k])=>asks(p,+k)).map(([,v])=>v),recalls.counts[p.counts],recalls.does[p.does]].filter(Boolean)
const bands={relic:[[420,540],[560,700],[720,880],[900,1100]],style:[[390,480],[480,570],[570,680],[700,850]]},least=[150,90,30,0]
// What only the rules of a floor may do, ask for or count
const floors={does:[73,74,75,76,77,78,98,99,102,103],facts:[46,49,50,51,52],counts:[29]}
const tally={runs:0,cards:0,lines:0,counted:0,packs:0},forms=new Map(),why=[0,0,0,0,0,0]
function check(card,name){
 const own=base[+sea(card.k)],power=strength(card),[low,high]=bands[card.k<100?'relic':'style'][card.rank]
 assert.equal(power,ask(orders.power,+sea(card.k),cardWords(card))[0],name+' is not as strong as the rules say')
 assert(power>=own+low*1000&&power<=own+high*1000,name+' adds '+(power-own))
 const costs=card.parts.filter(p=>cost(p.does)),twists=card.parts.filter(p=>twist(p.does)),gains=card.parts.filter(p=>!cost(p.does)&&!twist(p.does))
 assert(gains.length===1||gains.length===2,name+' has '+gains.length+' gains');assert.equal(costs.length,card.rank<3?1:0,name+' has a wrong number of costs')
 assert(twists.length<=(card.rank<3?1:0),name+' has too many twists')
 for(const p of card.parts){
  assert(!floors.does.includes(p.does)&&!floors.counts.includes(p.counts)&&!floors.facts.some(k=>asks(p,k)),name+' does what only a floor may do '+JSON.stringify(p))
  tally.lines++
  if(twist(p.does))continue
  const without=strength(card,card.parts.filter(q=>q!==p))
  assert(cost(p.does)?without>=power+500*least[card.rank]:without+2e4<=power,name+' has a line that hardly matters '+JSON.stringify(p))
 }
 assert(!gains.some(g=>card.parts.some(p=>p!==g&&p.does===g.does&&p.needs===g.needs)),name+' says one thing twice')
 tally.cards++
}
let slow=0
for(let i=0;i<runs;i++){
 const seed=11+part*5003+i*17,known=new Set(),dealt=[]
 for(let j=0;j<12;j++){
  const k=j<9?(i*7+j*8)%72:100+j-9,name='card '+k+' of seed '+seed,card=cast(seed,k)
  if(j%3===0){
   const tries=ask(orders.tries,base,seed,k);tries.forEach((n,at)=>why[at]+=n)
   assert.equal(tries[0],card?1:0,name);assert(tries.reduce((a,b)=>a+b)<=90,name+' took too many ideas')
  }
  if(!card){slow++;continue}
  assert.equal(card.k,k);check(card,name);dealt.push(card)
  for(const p of card.parts)for(const what of recalled(p))known.add(what)
  const form=card.parts.map(p=>[p.needs,p.counts,p.does].join()).sort().join('|');forms.set(form,(forms.get(form)??0)+1)
 }
 assert(known.size<=3,'seed '+seed+' remembers '+[...known])
 // a card is the same whoever asks for it, and whenever
 for(const card of dealt.reverse().slice(0,3))assert.deepEqual(cast(seed,card.k),card)
 tally.runs++
}
// Runs in which a gain could read, or a cost could leave behind, what the run does not remember
for(const [seed,i] of [[[198,11]],[[5150,8]],[[10085,4]],[[10153,8]]][part]){
 const known=new Set(Array.from({length:12},(_,j)=>cast(seed,j<9?(i*7+j*8)%72:91+j)?.parts.flatMap(recalled)??[]).flat())
 assert(known.size<=3,'seed '+seed+' remembers '+[...known])
}
// The same for the costs alone, by the cards that show it
for(const [seed,ks] of [[[7002,[1,3,7,68]]],[[7026,[0,8,16]]],[[7062,[0,2,110]]],[[7066,[4,5,49]]]][part]){
 const known=new Set(ks.flatMap(k=>cast(seed,k)?.parts.flatMap(recalled)??[]))
 assert(known.size<=3,'the costs of seed '+seed+' leave behind '+[...known])
}
// No two cards of a run have the same gains, in whatever order
const gains=card=>card.parts.filter(p=>!cost(p.does)&&!twist(p.does)).map(p=>[p.needs,p.counts,p.does].join()).sort().join('|')
for(const [seed,ks] of [[[6420,[7,26,32,33,35,102,109]],[6237,[21,38]]],[[6024,[23,32,39,48,53,57,58,62,64]]],[[6014,[0,40,47,55,60,63]]],[[6029,[17,31,32,33,39,59]]]][part]){
 const seen=new Map()
 for(const k of ks){
  const card=cast(seed,k),its=card&&gains(card)
  assert(!seen.has(its),'cards '+seen.get(its)+' and '+k+' of seed '+seed+' gain by the same '+its)
  if(card)seen.set(its,k)
 }
 tally.apart=(tally.apart??0)+seen.size
}
// A playstyle that silences the first relic makes the first pack a choice between nothing and nothing
for(const seed of [[4000,4001],[4100],[4101],[4003]][part])for(const {k,parts} of read(ask(orders.sail,seed,base)).offers)
 assert(!parts.some(p=>p.does===72),'playstyle '+k+' of seed '+seed+' silences the first relic')
// The new run and its first pack hold just these cards
for(let seed=100*part;seed<100*part+9;seed++){
 const {offers}=read(ask(orders.sail,seed,base))
 assert.equal(offers.length,3);assert.equal(new Set(offers.map(c=>c.parts[0].does)).size,3,'two playstyles of seed '+seed+' begin alike')
}
for(let seed=part+3;seed<part+4;seed++){
 const run=read(ask(orders.sail,seed,base)),old=read(ask(orders.deal,seed,base))
 assert.deepEqual([run.age,old.age],[1,0]);assert.equal(run.offers.length,3)
 run.build=[run.offers[0]];run.offers=[];run.entry.held=1
 const pack=readCards(ask(orders.pack,base,1,0,write(run),ask(orders.routes,seed,1)))
 assert(pack.length>1&&pack.some(c=>c.rank>=1))
 for(const card of [...run.build,...pack]){assert.deepEqual(card,cast(seed,card.k),'a pack changes card '+card.k);assert.equal(card.face,0)}
 assert.notDeepEqual(pack.map(c=>c.parts),readCards(ask(orders.pack,base,1,0,write({...run,age:0}))).map(c=>c.parts))
 tally.packs++
}
// Every outcome of the first trial floor, for cards with crates that are quick to count. The seeds are
// the quickest up to 2,100 whose card 3 has the effect 97 and at most 100,000 moves to count
for(const seed of [[549,902],[1579,966],[1260],[276]][part]){
 const card=cast(seed,3),{entry,build}=tried(0,card),run=start({site:1,aim:40,build})
 Object.assign(run.entry,entry)
 const [won,all]=counted(run,1e5)
 assert.equal(Number(won*1000000n/all),odds(0,card),'seed '+seed);tally.counted++
 assert(card.parts.some(p=>p.does===97),'the card of seed '+seed+' is another one now')
}
assert(slow<=2,slow+' of 60 cards took more ideas than allowed')
assert(why.every(n=>n>0),'no idea was refused for one of the reasons: '+why)
// No number of a card and no family of effects belongs to one kind of card. Over 64 such groups of
// 28 seeds the fewest were 6 effects and 16 facts, a fixed link has one
for(const k of [5+part,40+part]){
 const firsts=new Set(),needs=new Set()
 for(let seed=900;seed<928;seed++)for(const p of cast(seed,k)?.parts.slice(0,1)??[]){firsts.add(p.does);needs.add(p.needs)}
 assert(firsts.size>=5&&needs.size>=12,'card '+k+' begins with '+[...firsts]+' for '+needs.size+' facts')
}
assert(Math.max(...forms.values())<=2&&forms.size>=tally.cards-2,'two cards of different runs work alike too often')
console.log('[invent] part='+part+' '+Object.entries(tally).map(e=>e.join('=')).join(' ')+' forms='+forms.size+' tries='+why.join('/')+' missing='+slow)
