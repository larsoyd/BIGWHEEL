// Goes back in a recorded run and tries other ways on. Nothing here saves, counts or reaches the page.
// node past.mjs SEED|JOURNAL [TRIES] [OUT] tells what each card of each pack would have come to
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {isDeepStrictEqual} from 'node:util'
import {deal,known,offer,pack,settle} from './src/dealt.js'
import {ask,voice} from './src/engine.js'
import {mark} from './src/rules.js'
import {canNudge,cashOut,draft,glimpse,isDealt,launch,pick,preview,revive,secured,sheet,shove} from './src/run.js'
import {orders} from './src/wire.js'
import code from './verified/past/rules.js'

const say=voice(new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(code,'base64url'))))
const NEAR=0,DRAWN=1,BRANCHED=2,PATIENCE=64
// The moves of a run. Those that draw numbers stand in the order that names their draws
const acts={
 spin:(s,{suit},random)=>launch({...s,boost:suit},random),
 look:(s,_,random)=>glimpse(s,random),
 pack(s,{cards},random){
  if(isDealt(s))offer(s,cards)
  else draft(s,()=>(random(2**32)*2**21+random(2**21))/2**53)
  return s
 },
 nudge:(s,{by})=>shove(s,by),
 cash:s=>{cashOut(s);return s},
 rise:revive,
 take:(s,{slot})=>{pick(s,s.choices[slot]);return s}
}
const kinds=Object.keys(acts)
// A pack hangs on the words of the run alone and takes long to deal
const packs=new Map()
function packOf(s){
 const key=s.run.join()
 if(!packs.has(key))packs.set(key,pack(s))
 return structuredClone(packs.get(key))
}
export const ended=s=>s.phase==='won'||s.phase==='lost'&&!s.lives
const drawn=j=>j.moves.flatMap(m=>m.draws)

// Fair numbers that hang on the seed and the place alone, never on what was drawn before
export const analysis=seed=>(place,n)=>{
 const words=[]
 while(words.length<PATIENCE){
  words.push(createHash('sha256').update([seed,...place,words.length].join()).digest().readUInt32LE())
  const [k]=ask(orders.draw,1,n,words)
  if(k!==undefined)return k
 }
 throw Error('No fair number in '+PATIENCE+' words')
}
// Numbers as they were drawn before, each at the same place and from as many sides
const given=draws=>{
 const left=[...draws],next=(place,n)=>{
  const d=left.shift()
  if(!d||[...place,n].some((x,i)=>x!==d[i]))throw Error('This number was not drawn: '+[...place,n].join())
  return d[5]
 }
 return {next,left}
}
// A branch draws again what the run drew at the same place, and all else from its own stream
const coupled=({tape,seed})=>{
 const own=analysis(seed),old=tape.flat()
 return (place,n)=>say([DRAWN,...place,n,...old])[0]??own(place,n)
}

export const begin=s=>({rules:mark,start:structuredClone(s),moves:[],kept:[],now:structuredClone(s)})
// One move, with its draws written down. The source is told the place and the sides
export function play(j,move,source=coupled(j),keep=false){
 const s=structuredClone(j.now),kind=kinds.indexOf(move.do),draws=[]
 const at=[s.stage*6-6+s.floor,j.moves.filter(m=>m.move.do==='rise').length,s.turn]
 const earlier=drawn(j).filter(d=>at.every((n,i)=>n===d[i])&&d[3]%kinds.length===kind).length
 const random=n=>{
  const place=[...at,(earlier+draws.length)*kinds.length+kind],k=source(place,n)
  draws.push([...place,n,k])
  return k
 }
 if(move.do==='pack'&&isDealt(s)&&!move.cards)move={...move,cards:packOf(s)}
 const now=acts[move.do](s,move,random),moves=[...j.moves,{move,draws}]
 return {...j,moves,kept:keep?[...j.kept,{at:moves.length,state:now}]:j.kept,now}
}
function replay(j,moves){
 for(const {move,draws} of moves){
  const {next,left}=given(draws)
  j=play(j,move,next)
  if(left.length)throw Error('This number was not used: '+left[0].join())
 }
 return j
}
// The journal as it was after n moves
export function back(j,n){
 const [at]=say([NEAR,n,j.moves.length,...j.kept.map(k=>k.at)])
 if(at===undefined)throw Error('Move '+n+' has not been played')
 const from=at?j.kept.find(k=>k.at===at).state:j.start
 return replay({...j,moves:j.moves.slice(0,at),kept:j.kept.filter(k=>k.at<=n),now:from},j.moves.slice(at,n))
}
// Another way on from move n, without the records. A run that still goes on keeps its seed to itself
export function branch(j,n,seed){
 const s={...structuredClone(j.start),best:0,wins:0},random=analysis(seed)
 if(isDealt(s)){
  const own=ask(orders.seed,...[0,1].map(i=>random(['seed',i],2**32)))[0]
  settle(s,say([BRANCHED,+ended(j.now),own,...s.run]))
 }
 return {...replay(begin(s),back(j,n).moves),tape:drawn(j),seed}
}
// Reads a journal back, and only if the same rules lead to the same end
export function open(text){
 const j=JSON.parse(text)
 if(j.rules!==mark)throw Error('Recorded under other rules: '+j.rules)
 const plain=s=>JSON.parse(JSON.stringify(s))
 for(const {at,state} of [...j.kept,{at:j.moves.length,state:j.now}])
  if(!isDeepStrictEqual(plain(back({...j,kept:[]},at).now),state))throw Error('These moves lead to another end at move '+at)
 return j
}

// A plain way to play, so that branches differ by the one move that is looked at
export function steady(s){
 if(ended(s))return null
 if(s.phase==='lost')return {do:'rise'}
 if(['clear','passage'].includes(s.phase))return {do:'pack'}
 if(['style','draft'].includes(s.phase)){
  const ranks=s.choices.map(id=>known(id)?.rank??0)
  return {do:'take',slot:ranks.indexOf(Math.max(...ranks))}
 }
 if(secured(s))return {do:'cash'}
 const ways=isDealt(s)?[1,-1,2,-2]:canNudge(s)?[1,-1]:[]
 const [best]=ways.map(by=>({by,...preview(s,by)})).filter(to=>to.valid).sort((a,b)=>b.delta-a.delta)
 if(best&&(s.phase!=='ready'||best.delta>=300||s.left<s.nudges&&best.delta>0))return {do:'nudge',by:best.by}
 if(isDealt(s)&&sheet(s).veiled)return {do:'look'}
 const pays=isDealt(s)?sheet(s).suits.map(suit=>suit.open?suit.pays:-1):[1]
 return {do:'spin',suit:pays.indexOf(Math.max(...pays))}
}
export function finish(j,source){
 for(let move;(move=steady(j.now));)j=play(j,move,source,j.moves.length%16===15)
 return j
}
const chips=s=>s.total+s.bank
// What each card of a pack would have come to, over branches that draw alike wherever they can
export function instead(j,n,tries){
 return back(j,n).now.choices.map((id,slot)=>{
  const ends=Array.from({length:tries},(_,seed)=>finish(play(branch(j,n,seed),{do:'take',slot})).now)
  return {id,slot,chips:Math.round(ends.reduce((sum,s)=>sum+chips(s),0)/tries),floor:ends.reduce((sum,s)=>sum+s.stage*6-5+s.floor,0)/tries}
 })
}
if(process.argv[1]===import.meta.filename){
 const [from,tries=8,out]=process.argv.slice(2)
 if(!from)throw Error('Usage: node past.mjs SEED|JOURNAL [TRIES] [OUT]')
 const j=from.endsWith('.json')?open(readFileSync(from,'utf8')):finish(begin(deal(+from,0,0)),analysis(+from))
 console.log('[past] moves='+j.moves.length+' draws='+drawn(j).length+' kept='+j.kept.length+' end='+j.now.phase+' floor='+(j.now.stage*6-5+j.now.floor)+' chips='+chips(j.now))
 for(const [n,{move}] of j.moves.entries())if(move.do==='take')
  for(const {id,slot,chips,floor} of instead(j,n,+tries))
   console.log('[instead] move='+n+' slot='+slot+' taken='+(slot===move.slot?1:0)+' chips='+chips+' floor='+floor.toFixed(1)+' card="'+(known(id)?.name??id)+'"')
 if(out)writeFileSync(out,JSON.stringify(j))
}
