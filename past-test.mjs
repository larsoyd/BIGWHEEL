import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {deal,pack,settle} from './src/dealt.js'
import {canNudge,isDealt,newRun,preview,recover,secured,sheet} from './src/run.js'
import {begin,analysis,back,branch,ended,open,play,steady} from './past.mjs'
import {mark} from './verified/past/rules.js'
import {histories,mark as sources} from './verified/sources.mjs'

assert.equal(mark,sources(histories),'verified/past/rules.js is older than its sources, run: node verified/wasm.mjs')
// Neither the page, the desktop version nor the build knows of it, and it can't reach the saves
const texts=dir=>readdirSync(dir).filter(name=>/\.[cm]?js$/.test(name)).map(name=>dir+name)
for(const file of [...texts('./src/'),...texts('./desktop/'),'./build.mjs'])assert(!/past\.mjs|verified\/past/.test(readFileSync(file,'utf8')),file)
assert.deepEqual([...readFileSync('./past.mjs','utf8').matchAll(/from '\.\/(.*?)'/g)].map(m=>m[1]),
 ['src/dealt.js','src/engine.js','src/rules.js','src/run.js','src/wire.js','verified/past/rules.js'])
// Whoever looks at other ways on may not draw by chance, save or ask anybody
const refuse=name=>()=>{throw Error('A look at a history used '+name)}
Object.defineProperty(globalThis,'localStorage',{get:refuse('the saves')})
Object.defineProperty(globalThis.crypto,'getRandomValues',{value:refuse('the chance of the game')})
Math.random=refuse('chance');globalThis.fetch=refuse('the net')
const still=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);Object.values(x).forEach(still)}return x}
const plain=x=>JSON.parse(JSON.stringify(x))

function dice(seed){return n=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)%n}}
// Every move that the run allows now
function open_to(s){
 if(ended(s))return []
 if(s.phase==='lost')return [{do:'rise'}]
 if(['clear','passage'].includes(s.phase))return [{do:'pack'}]
 if(['style','draft'].includes(s.phase))return [...s.choices.map((_,slot)=>({do:'take',slot})),...s.phase==='draft'&&s.reroll?[{do:'pack'}]:[]]
 const ways=isDealt(s)?[1,-1,2,-2]:canNudge(s)?[1,-1]:[],out=ways.filter(by=>preview(s,by).valid).map(by=>({do:'nudge',by}))
 if(s.phase!=='ready')return out
 if(secured(s))out.push({do:'cash'})
 // a veiled wheel is looked at before it turns
 if(isDealt(s)&&sheet(s).veiled)out.push({do:'look'})
 else if(s.left)for(let suit=0;suit<3;suit++)if(!isDealt(s)||sheet(s).suits[suit].open)out.push({do:'spin',suit})
 return out
}
const pickFrom=(list,roll)=>list[roll(list.length)]
function wander(j,roll,source,most=400){
 while(j.moves.length<most){
  const ways=open_to(j.now)
  if(!ways.length)break
  // a floor that is safe is banked more often than not, so that runs get far
  const cash=ways.find(m=>m.do==='cash')
  j=still(play(j,cash&&roll(3)?cash:pickFrom(ways,roll),source,roll(9)===0))
 }
 return j
}
const seen={runs:0,moves:0,backs:0,branches:0,packs:0,shared:0,own:0}
const count=(j,name)=>j.moves.filter(m=>m.move.do===name).length
const start=seed=>seed?recover({state:{...plain(deal(seed*7919,300,2)),rules:3}}):newRun(300,2)
// Steady runs that get to sea, win, use a life or look ahead, then runs by any move at all
const cases=[
 [98,{sea:1,rise:1,look:12}],[37,{sea:1,rise:1,won:1}],[48,{sea:1,look:2,won:1}],[61,{look:5}],
 [131,{sea:1,rise:1,look:10}],[12,{sea:1,rise:1,won:1}],[40,{sea:1,rise:1}],[104,{sea:1,look:1,won:1}],
 ...Array.from({length:16},(_,i)=>[i%8<2?0:i+1,{}])
].map(([seed,reach],i)=>({seed,reach,i}))
const PARTS=4,part=Number(process.argv[2]??0)
const runs=cases.filter(({i})=>i%PARTS===part).map(({seed,reach,i})=>{
 const roll=dice(i+1),source=analysis(seed||i),every=[still(begin(start(seed)))]
 for(let j=every[0];;every.push(j)){
  const next=Object.keys(reach).length?steady(j.now)&&still(play(j,steady(j.now),source,roll(9)===0)):wander(j,roll,source,j.moves.length+1)
  if(!next||next===j)break
  j=next
 }
 const j=every.at(-1),{sea=0,won=0,...moves}=reach
 assert(+(j.now.stage===2)>=sea&&+(j.now.phase==='won')===won,'run '+seed+' ends elsewhere')
 for(const [name,n] of Object.entries(moves))assert.equal(count(j,name),n,'run '+seed+' '+name)
 return {seed,j,every}
})
for(const {seed,j,every} of runs){
 seen.runs++;seen.moves+=j.moves.length
 // back to every move, from the nearest kept position and by all moves from the start
 for(const [n,was] of every.entries()){
  assert.deepEqual(back(j,n),was,'run '+seed+' back to '+n)
  if(n%7===0||n===j.moves.length)assert.deepEqual(back({...j,kept:[]},n).now,was.now)
  seen.backs++
 }
 assert.throws(()=>back(j,j.moves.length+1),/not been played/)
 for(const wrong of [-1,.5,NaN])assert.throws(()=>back(j,wrong),/not been played/)
 // written down and read again it is the same run
 assert.deepEqual(plain(open(JSON.stringify(j))),plain(j))
}
{
 const {j}=runs.find(({j})=>j.moves.some(m=>m.draws.length)),text=JSON.stringify(j),at=j.moves.findIndex(m=>m.draws.length)
 const changed=f=>{const copy=JSON.parse(text);f(copy);return ()=>open(JSON.stringify(copy))}
 assert.throws(changed(c=>c.rules='other'),/other rules/)
 assert.throws(changed(c=>c.moves[at].draws.pop()),/was not drawn/)
 assert.throws(changed(c=>c.moves[at].draws[0][4]++),/was not drawn/)
 assert.throws(changed(c=>c.moves[at].draws.push(c.moves[at].draws[0])),/was not used/)
 assert.throws(changed(c=>c.now.best++),/another end/)
}
const bare=({best,wins,...s})=>s
const over=runs.filter(({j})=>ended(j.now)),live=runs.map(({seed,every})=>({seed,j:every[every.length>>1]})).filter(({j})=>!ended(j.now))
assert.equal(over.length,runs.length);assert(live.length>=4)
// The same moves in a branch of a run that is over give the same run, except for the records
for(const [i,{seed,j}] of over.entries())for(const at of [i?j.moves.length>>1:0,j.moves.length]){
 let b=still(branch(j,at,99))
 if(!at)assert.deepEqual([b.now.best,b.now.wins],[0,0])
 for(const {move} of j.moves.slice(at)){const {cards,...asked}=move;b=still(play(b,asked))}
 assert.deepEqual(bare(plain(b.now)),bare(plain(j.now)),'run '+seed+' from '+at)
 assert.deepEqual(b.moves,j.moves)
 assert.equal(b.now.wins,j.now.wins-2)
 seen.branches++
}
// Other moves: what was drawn at a place stays, every other number comes from the branch's own stream
for(const {seed,j} of over){
 const tape=new Map(j.moves.flatMap(m=>m.draws).map(d=>[d.slice(0,5).join(),d[5]]))
 for(let k=0;k<4;k++){
  const at=dice(seed*31+k)(j.moves.length),[b,twin]=[0,1].map(()=>wander(branch(j,at,k),dice(seed+k*977),undefined,at+20))
  assert.deepEqual(b.moves,twin.moves)
  const own=analysis(k),places=new Set
  for(const d of b.moves.flatMap(m=>m.draws)){
   const key=d.slice(0,5).join()
   assert(!places.has(d.slice(0,4).join()));places.add(d.slice(0,4).join())
   assert.equal(d[5],tape.get(key)??own(d.slice(0,4),d[4]))
   tape.has(key)?seen.shared++:seen.own++
  }
  seen.branches++
 }
}
// A branch of a run that goes on would be the same whatever its seed had been
const swap=s=>settle(structuredClone(s),[s.run[0]%2**49+7,...s.run.slice(1)])
for(const {seed,j} of live.filter(({j})=>isDealt(j.now))){
 const hidden={...j,start:swap(j.start),now:swap(j.now),kept:j.kept.map(k=>({...k,state:swap(k.state)}))}
 assert.notDeepEqual(hidden.now.run,j.now.run)
 for(const at of [0,j.moves.length]){
  const [one,two]=[j,hidden].map(j=>wander(branch(j,at,seed),dice(seed),undefined,at+20))
  assert.deepEqual(one,two)
  assert(one.now.run[0]!==j.now.run[0]&&one.now.run[0]!==hidden.now.run[0])
  seen.branches++
 }
}
// A branch of a run that goes on is dealt a pack from its own seed, after the end the same one
for(const {seed,j} of runs){
 const n=j.moves.findIndex(m=>m.move.do==='pack')
 if(n<0)continue
 if(!isDealt(j.now)){assert.deepEqual(j.moves[n].draws.map(d=>d[4]),[2**32,2**21]);continue}
 const {cards}=j.moves[n].move,[ahead,after]=[back(j,n),j].map(j=>branch(j,n,seed)),shown=b=>play(b,{do:'pack'}).moves[n].move.cards
 assert.deepEqual(shown(ahead),pack(ahead.now));assert.notDeepEqual(shown(ahead),cards);assert.deepEqual(shown(after),cards)
 seen.packs++
}
console.log('Histories go back and branch',JSON.stringify(seen))
