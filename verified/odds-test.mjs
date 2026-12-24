import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {entryWords,listWords,move,orders,phases,read,readCards,report,write} from '../src/wire.js'

// The odds that a player sees beside a plain count of all outcomes. Every roll, pick and nudge
// goes through the game's own moves here, and nothing in this file knows what a relic does
const OPENS=2**29,[LOST,DONE]=[phases.indexOf('lost'),phases.indexOf('clear')]
const rule=(does,size=1,needs=OPENS,counts=0)=>({needs,counts,does,size})
const card=(k,...parts)=>({k,rank:0,face:k<100?k:72,parts})
const base=ask(orders.base),fresh=read(ask(orders.deal,77,base))
function start({old=0,site,aim,build}){
 const words=write({...fresh,stage:2,picks:1,entry:{...fresh.entry,old,site:site-1},build:build.slice(0,-1),offers:build.slice(-1)})
 const run=read(move('take',words))
 run.entry.aim=aim
 assert(move('sane',write(run)).length,'the rules refuse this floor')
 return run
}
const shown=run=>ask(orders.odds,entryWords(run.entry),listWords(run.build))[0]
const long=Error('too many outcomes')
let moves=0
function counted(run,limit=2e5){
 const end=moves+limit
 const has=does=>run.build.some(c=>c.parts.some(p=>p.does===does)),twice=has(39),ahead=has(46)
 const {odds}=report(write(run)),parts=BigInt(odds.reduce((a,b)=>a+b)),rolls=[],known=new Map()
 let at=0
 for(const n of odds){if(n)rolls.push([at,BigInt(n)]);at+=n}
 // every state counts as if twelve turns were spun, so that all of them compare
 const all=turn=>parts**BigInt(12-turn+(twice&&!turn))
 const most=list=>list.reduce((a,b)=>b>a?b:a,0n),sum=list=>list.reduce((a,b)=>a+b,0n)
 const step=(name,run,how)=>{if(moves++>end)throw long;const said=move(name,write(run),how);return said.length?read(said):null}
 function best(run){
  const {phase,now}=run.play
  if(phase===LOST)return 0n
  if(phase>=DONE||step('cash',run))return all(now.turn)
  const nudged=[0,1].flatMap(a=>[1,2].map(b=>step('nudge',run,{a,b}))).filter(Boolean)
  return most([phase?0n:spun(run),...nudged.map(best)])
 }
 function spun(run){
  const key=JSON.stringify(run.play.now)
  if(!known.has(key))known.set(key,next(run))
  return known.get(key)
 }
 function next(run){
  const land=(from,pick,a,b=0)=>{const after=step('spin',from,{pick,a,b});return after&&best(after)}
  if(ahead&&report(write(run)).veiled)return sum(rolls.map(([a,n])=>{const seen=step('look',run,{a});return n*most([0,1,2].map(pick=>land(seen,pick,a)??0n))}))
  const double=twice&&!run.play.now.turn,falls=double?rolls.flatMap(([a,n])=>rolls.map(([b,m])=>[a,n*m,b])):rolls
  return most([0,1,2].filter(pick=>step('spin',run,{pick})).map(pick=>sum(falls.map(([a,n,b])=>n*land(run,pick,a,b)))))
 }
 return Number(spun(run)*1000000n/all(0))
}

// Two spins instead of five keep a floor short enough to count
const short=card(1,rule(25,3)),plain=card(100,rule(1,1,2)),[HIT,MISS,SPADE,LAST,FLED]=[2,4,64,2**13,2**43]
const about={
 'a nudge past the wedge beside':[2,30,rule(37)],
 'a nudge that keeps the first payout':[2,30,rule(38)],
 'more nudges':[4,40,rule(5,2)],
 'a nudge that buys a spin':[2,40,rule(36)],
 'a skull that does no harm':[8,30,rule(34)],
 'fewer skulls':[9,40,rule(33,2)],
 'a payout for leaving a skull':[8,40,rule(3,4,FLED)],
 'the first spin landing twice':[1,20,rule(39)],
 'the last wedge seen ahead':[3,20,rule(46,1,LAST)],
 'a suit that cannot come twice':[1,15,rule(67)],
 'a wheel with uneven odds':[1,20,rule(44,1,SPADE)],
 'wedges that never come up':[1,20,rule(45,1,SPADE)],
 'a bank that grows':[2,30,rule(4,10),rule(13,5,HIT)],
 'a bank that shrinks':[2,30,rule(4,10),rule(23,5,MISS)],
 'a fine':[2,30,rule(4,10),rule(22,6,MISS)],
 'the wheel moving on':[2,30,rule(12,3,HIT)],
 'a second wedge that pays':[2,30,rule(16,2,HIT)]
}
for(const [name,[site,aim,...parts]] of Object.entries(about)){
 const run=start({site,aim,build:[plain,short,card(2,...parts)]}),odds=shown(run)
 assert.equal(odds,counted(run),'odds with '+name)
 assert.notEqual(odds,shown(start({site,aim,build:[plain,short,card(2,...parts.slice(0,-1))]})),name+' makes no difference')
}

// In older runs a nudge has to pay more than the landing that it leaves
const older=(...ks)=>ks.map(k=>readCards([1,...ask(orders.older,k)])[0])
for(const [site,aim,...ks] of [[3,775,45,3,20],[1,450,45,3,29],[1,375,46,3,9],[4,350,45,9,3],[5,900,47,3,20],[2,600,48,3,13]]){
 const run=start({old:1,site,aim,build:[...older(...ks),card(44,rule(25,3))]})
 assert.equal(shown(run),counted(run),'odds of an older run with '+ks)
}

// Relics as they are dealt, on floors that neither every nor no way of playing clears
const deal=(seed,k)=>{const words=ask(orders.card,base,seed,k);assert(words.length,'seed '+seed+' deals no card '+k);return readCards([1,...words])[0]}
const fit=run=>shown(run)>1e5&&shown(run)<9e5
let dealt=0,left=0
for(let seed=1;seed<=24;seed++){
 const build=[deal(seed,100+seed%6),short,deal(seed,3+seed%33),deal(seed,36+(seed*7+2)%30)]
 const run=Array.from({length:20},(_,i)=>start({site:1+seed%11,aim:12+4*i,build})).find(fit)
 try{
  if(run)assert.equal(shown(run),counted(run,3e4),'odds of a floor from seed '+seed)
  run?dealt++:left++
 }catch(e){if(e!==long)throw e;left++}
}
assert(dealt>15,'too few floors were counted: '+dealt)
console.log('[odds] effects='+Object.keys(about).length+' older=6 dealt='+dealt+' left='+left+' moves='+moves)
