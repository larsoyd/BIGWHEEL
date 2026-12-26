import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {goals as casino} from '../src/run.js'
import {charts} from '../src/blacktide.js'
import {entryWords,listWords,move,orders,phases,read,readCards,report,write} from '../src/wire.js'
import {base,card as made,rule} from './count.mjs'

// The routes between floors, held against what a route has to be, written down here once more
const part=+(process.argv[2]??0),runs=2,goals=[...casino,...charts.map(c=>c.goal)].with(2,1500)
const HOUSE=112,OPENS=2**29,FILL=96,STOCK=97,DRAIN=98,STAKE=73,TEMPER=77,STEPS=78,RAISE=64,SHUN=45
const bit=k=>2**k,asks=(p,k)=>Math.floor(p.needs/bit(k))%2>0
const lasting=[47,48,49,51],undoes={96:100,97:101,99:103,98:102}
const routes=(seed,site)=>readCards(ask(orders.routes,seed,site)),dealt=site=>site%6===5

// Two crews whose plain help makes a floor an even match, by numbers and by matches
const crews=[[1,0,1],[1,0,1],[1,1,6],[1,2,9],[2,3,15],[6,2,23],[6,2,16],[4,3,8],[9,3,24],[10,4,17],[14,4,22],[16,5,23]]
function chances(site,course){
 const [add,plus,hit]=crews[site],scars=site>>1
 const entry={site,old:0,aim:goals[site]/25,mild:0,held:site,scars,rerolls:1,surplus:8,nudges:1,spins:1,golds:scars,escapes:site>>2,nudged:site,matches:2*site,hold:0}
 return [[rule(1,add,1),rule(2,plus,1)],[rule(2,hit,2)]].map(help=>ask(orders.odds,entryWords(entry),listWords([made(100,...help.filter(p=>p.size)),made(0),...course]))[0])
}
const even=Array.from({length:12},(_,site)=>chances(site,[]))
even.forEach((pair,site)=>pair.forEach(n=>assert(!site||n>=5e5&&n<(site>1?57e4:66e4),'floor '+(site+1)+' is no even match: '+pair)))
// What a lane may take from both chances, has to take, may give, and may take from one
const lanes=[{low:4e4,toll:0,gain:2e5,worst:6e4},{low:44e4,toll:1e5,gain:0,worst:26e4},{low:44e4,toll:6e4,gain:0,worst:26e4}]
const kind=parts=>{const has=does=>parts.some(p=>p.does===does);return has(FILL)?'danger':has(STEPS)?'contract':has(STOCK)?'cargo':has(STAKE)?'dealer':'waters'}

const tally={floors:0,routes:0,lines:0,plain:0,joined:0},kinds=new Map(),why=Array(7).fill(0)
function check(cards,site,lane,name){
 const parts=cards.flatMap(c=>c.parts),{low,toll,gain,worst}=lanes[lane],got=chances(site,cards),free=even[site]
 const sum=list=>list[0]+list[1]
 got.forEach((n,i)=>assert(n+worst>=free[i],name+' ruins a crew: '+got+' of '+free))
 assert(sum(got)+low>=sum(free)&&sum(got)+toll<=sum(free)+gain,name+' leaves '+got+' of '+free)
 for(const c of cards)for(const p of c.parts){
  tally.lines++
  assert(p.size>0||p.does===TEMPER,name+' has a line without size');assert(p.does!==RAISE||p.size<=40,name+' raises the target by '+p.size)
  if(lasting.includes(p.does)||p.does===TEMPER)continue
  const without=chances(site,cards.map(d=>d===c?{...d,parts:d.parts.filter(q=>q!==p)}:d))
  assert(Math.max(...without.map((n,i)=>Math.abs(n-got[i])))>=8000,name+' has a line that nobody feels '+JSON.stringify(p))
 }
 parts.forEach((p,i)=>parts.forEach((q,j)=>{
  assert(i===j||p.does!==q.does||p.needs!==q.needs,name+' says one thing twice')
  assert(undoes[p.does]!==q.does||p.needs!==q.needs||p.needs===OPENS,name+' takes back what it gives')
  assert(p.does!==SHUN||q.does===SHUN||Math.floor(q.needs/p.needs)%2===0,name+' waits for wedges that never come')
 }))
 assert.equal(parts.filter(p=>lasting.includes(p.does)).length,lane===1?1:0,name+' has a wrong number of things that last')
 if(lane===2){
  const stake=parts.find(p=>p.does===STAKE)?.size,moves=[1,2,3].map(k=>[parts.find(p=>p.does===73+k)?.size,parts.filter(p=>asks(p,48+k)).length]).filter(([,n])=>n)
  assert(stake>=4&&stake<=9&&parts.some(p=>p.does===TEMPER),name+' has no purse or no temper')
  assert.equal(moves.length,site===5?2:3,name+' has too few moves')
  for(const [cost,n] of moves)assert(cost<=stake&&n===1,name+' has a move that the dealer can’t pay for')
  assert(moves.every(([cost],i)=>!i||cost>moves[i-1][0]),name+' has moves that cost the same')
  assert(parts.some(p=>p.does===DRAIN)&&parts.some(p=>asks(p,52)),name+' leaves no way to beat the dealer')
 }
 tally.routes++
}
const seeds=Array.from({length:runs},(_,i)=>700+part*4001+i*19),known=new Map()
for(const seed of seeds)for(let site=1;site<12;site++){
 const all=routes(seed,site),byLane=[0,1,2].map(lane=>all.filter(c=>c.k-HOUSE>>2===lane)),name='floor '+(site+1)+' of seed '+seed
 known.set(seed+':'+site,all)
 assert.deepEqual(byLane.map(l=>l.length>0),dealt(site)?[false,false,true]:[true,true,false],name)
 byLane.forEach((cards,lane)=>{
  if(!cards.length)return
  assert(cards.every((c,i)=>c.k===HOUSE+4*lane+i&&c.rank===[0,2,3][lane]&&c.parts.length),name);check(cards,site,lane,name+', route '+lane)
 })
 const names=byLane.filter(l=>l.length).map(l=>kind(l[0].parts));names.forEach(n=>kinds.set(n,(kinds.get(n)??0)+1))
 if(byLane[1].length>1&&kind(byLane[1][1].parts)!=='waters')tally.joined++
 const tries=ask(orders.ideas,seed,site);tries.forEach((n,i)=>why[i]+=n)
 assert.equal(tries[0],names.length,name);assert(tries.reduce((a,b)=>a+b)<=48*names.length,name+' took too many ideas')
 if(names[0]===names[1])tally.plain++
 tally.floors++
}
// Floors where the first idea says one thing twice, or pays for wedges that it keeps off the wheel
for(const [seed,site] of [[[263,1],[138,2]],[[181,1],[41,1]],[[79,1],[292,2]],[[167,2],[161,3]],[[82,3],[357,3]],[[5,7],[66,1]]][part]){
 const all=routes(seed,site)
 for(const lane of [0,1])check(all.filter(c=>c.k-HOUSE>>2===lane),site,lane,'floor '+(site+1)+' of seed '+seed+', route '+lane)
}
// the seed and the floor settle a route, not the order in which somebody asks
for(const key of [...known.keys()].reverse().filter((_,i)=>i%6===part))assert.deepEqual(routes(...key.split(':').map(Number)),known.get(key))
assert.equal(new Set([...known.values()].map(c=>JSON.stringify(c))).size,known.size,'two floors have the same routes')
assert(tally.plain<=2,'both routes to '+tally.plain+' floors are of one kind')
for(const n of ['waters','danger','cargo','contract','dealer'])assert((kinds.get(n)??0)>=runs*2,n+' came up '+kinds.get(n)+' times')
assert(why[2]&&why[3]&&why[5],'no idea was refused for one of the main reasons: '+why)

// Whole voyages from New Run, with a route before each floor from the second on. A floor counts as won
// after a few real spins, for only the way from floor to floor is tested here
const roll=(seed=>n=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)%n})(71+part)
const sure=(words,what)=>{assert(words.length,what);assert.deepEqual(move('sane',words),words,what);assert.deepEqual(write(read(words)),words,what);return read(words)}
const lay=(run,cards)=>move('offer',write(run),{cards:listWords(cards)})
let spins=0,taken=[0,0]
for(const seed of seeds){
 let run=read(ask(orders.sail,seed,base))
 run=sure(move('take',write(run),{a:roll(3)}),'the playstyle')
 assert.deepEqual([run.stage,run.house.length,run.entry.site,run.age],[1,0,0,1])
 for(let site=0;site<12;site++){
  const name='floor '+(site+1)+' of seed '+seed
  assert.equal(run.entry.site,site)
  for(let n=0;n<3&&run.play.phase===0&&run.play.now.left;n++){
   const open=[0,1,2,3,4,5].map(pick=>move('spin',write(run),{pick,a:roll(65536),b:roll(65536)})).filter(w=>w.length)
   assert(open.length>=2,name+' leaves '+open.length+' picks');run=sure(open[roll(open.length)],name);spins++
  }
  assert(report(write(run)).goal>0)
  Object.assign(run.play,{phase:phases.indexOf('clear'),rest:0});run.play.now.left=0;run.play.now.bank=run.play.before.bank=9000
  if(site===11)break
  const before=run.house,pack=sure(lay(run,[made(site+1,rule(1,1))]),name+' has no pack after it')
  assert.deepEqual(pack.house,before,name)
  const fork=sure(move('take',write(pack)),name+' leads nowhere')
  assert.deepEqual([fork.stage,fork.picks,fork.offers.length,fork.entry.site],[3,1,0,site])
  const cards=known.get(seed+':'+(site+1)),laid=sure(lay(fork,cards),name+' has no way on'),lane=roll(2),at=dealt(site+1)?0:cards.findIndex(c=>c.k===HOUSE+4*lane)
  taken[cards[at].k-HOUSE>>2&1]++
  const count=run.build.length+1
  run=sure(move('take',write(laid),{a:at}),name+' has a closed route')
  assert.deepEqual(run.house,cards.filter(c=>c.k>>2===cards[at].k>>2),name)
  assert.deepEqual([run.stage,run.offers.length,run.build.length,run.entry.held],[1,0,count,count-1],name)
 }
}
assert(taken[0]>2&&taken[1]>2,'the voyages took one kind of route only: '+taken)
console.log('[routes] part='+part+' '+Object.entries(tally).map(e=>e.join('=')).join(' ')+' '+[...kinds].map(e=>e.join('=')).join(' ')+' tries='+why.join('/')+' voyages='+runs+' spins='+spins+' taken='+taken.join('/'))
