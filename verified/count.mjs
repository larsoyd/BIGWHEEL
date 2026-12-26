// Floors made to order, and a plain count of all outcomes of one. Every roll, pick and nudge
// goes through the game's own moves here, and nothing in this file knows what a relic does
import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {move,orders,phases,read,report,write} from '../src/wire.js'

const [LOST,DONE]=[phases.indexOf('lost'),phases.indexOf('clear')]
const OPENS=2**29
export const rule=(does,size=1,needs=OPENS,counts=0)=>({needs,counts,does,size})
export const card=(k,...parts)=>({k,rank:0,face:k<100?k:72,parts})
export const base=ask(orders.base)
const fresh=read(ask(orders.deal,77,base))
export function start({old=0,site,aim,build}){
 const words=write({...fresh,stage:2,picks:1,entry:{...fresh.entry,old,site:site-1},build:build.slice(0,-1),offers:build.slice(-1)})
 const run=read(move('take',words))
 run.entry.aim=aim
 assert(move('sane',write(run)).length,'the rules refuse this floor')
 return run
}
export const long=Error('too many outcomes')
export let moves=0
// The ways in which best play clears a floor from here on, and all ways
export function counted(run,limit=2e5){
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
  if(ahead&&report(write(run)).veiled)return sum(rolls.map(([a,n])=>{const seen=step('look',run,{a});return n*most([0,1,2,3,4,5].map(pick=>land(seen,pick,a)??0n))}))
  const double=twice&&!run.play.now.turn,falls=double?rolls.flatMap(([a,n])=>rolls.map(([b,m])=>[a,n*m,b])):rolls
  return most([0,1,2,3,4,5].filter(pick=>step('spin',run,{pick})).map(pick=>sum(falls.map(([a,n,b])=>n*land(run,pick,a,b)))))
 }
 return [spun(run),all(run.play.now.turn)]
}
