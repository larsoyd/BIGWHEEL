import {known,sheet} from './dealt.js'
import {lines} from './words.js'
import {guess,read} from './wire.js'
// What the rules of a floor and of the relics keep count of beside the chips
const VENT=44,FIRST=49,STAKE=73,COST=74,TEMPER=77,STEPS=78,FILL=96,STOCK=97
const DEALER=2,SUITS=3
export const isWay=id=>!!known(id)?.group
export const isDealer=id=>known(id)?.lane===DEALER
const asks=(part,fact)=>Math.floor(part.needs/2**fact)%2>0
// What the dealer can do, each move with its price and what holds while it is played
export function movesOf(id){
 const {parts}=known(id)
 return Array.from({length:3},(_,i)=>{
  const price=parts.find(p=>p.does===COST+i),own=parts.filter(p=>asks(p,FIRST+i))
  return price&&own.length?{n:i+1,cost:price.size,lines:lines(own.map(p=>({...p,needs:p.needs-2**(FIRST+i)})),false,true)}:null
 }).filter(Boolean)
}
// How the dealer thinks and what the player can do about it
export const restOf=id=>lines(known(id).parts.filter(p=>(p.does<STAKE||p.does===TEMPER||p.does>STEPS)&&![0,1,2].some(i=>asks(p,FIRST+i))),false,true)
export const purseOf=id=>known(id).parts.find(p=>p.does===STAKE)?.size??0
// The wedges that the announced move will hit with this pick
function hit(s,told){
 const pick=s.boost+(s.valve?SUITS:0),{group}=known(s.house)
 return Array.from({length:16},(_,i)=>i).filter(i=>guess(s.run,i,pick,false).parts.some(({by,does})=>
  group[by-s.cards.length]?.parts.some(p=>p.does===does&&asks(p,FIRST+told-1))))
}
// The dealer of this floor with all that a player may know: nobody else is dealt with here
export function dealerOf(s){
 if(!s.house||!isDealer(s.house))return null
 const {name,model}=known(s.house),{purse,tell}=read(s.run).play.now,moves=movesOf(s.house)
 return {id:s.house,name,model,coins:purse,temper:sheet(s).temper,moves,told:tell,marks:tell&&s.phase==='ready'?hit(s,tell):[]}
}
const has=(s,does)=>[...s.cards,s.house].some(id=>known(id)?.parts.some(p=>p.does===does))
// The gauges of a run, only those that a rule of it can move
export function gauges(s){
 if(!s.run)return {}
 const {steam,hold,quest,purse}=read(s.run).play.now,{steps,stake,valves}=sheet(s),out={}
 if(steam||has(s,FILL))out.pressure={n:steam,all:6,valve:[...s.cards,s.house].some(id=>known(id)?.parts.some(p=>asks(p,VENT))),opens:s.phase==='ready'&&valves.some(v=>v.open)}
 if(hold||has(s,STOCK))out.crates={n:hold,all:6}
 if(steps)out.contract={n:quest,all:steps}
 if(stake)out.coins={n:purse,all:9}
 return out
}
