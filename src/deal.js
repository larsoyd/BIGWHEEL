import {rarity} from './run.js'
export const previewHand=['cherry','elixir','scarab']
// A calm deal leaves time to read a card before the next one turns
export function dealPlan(hand,fast=false,soft=false,calm=false){
 const scale=soft?.54:fast?.74:1,middle=(hand.length-1)/2
 let cursor=.484*scale
 const cues=[{sample:'peel',at:0,gain:.49,rate:1/scale,pan:0}]
 const cards=hand.map((id,i)=>{
  const rank=rarity(id),gold=rank===3,pan=(i-middle)*.38
  const charge=cursor
  if(gold){
   cues.push({sample:'lift',at:cursor,gain:.53,rate:1/scale,pan})
   cursor+=.629*scale
  }
  const start=cursor,hit=start+.213*scale,stop=start+.43*scale
  cues.push({sample:'flip',at:start,gain:.43,rate:1/scale,pan})
  cues.push({sample:['common','rare','epic','gold'][rank],at:hit,gain:gold?.94:.59,rate:1,pan:gold?pan*.5:pan})
  cursor=stop+scale*(gold?1.088:calm?.46:.184)
  return {id,i,rank,gold,charge,start,hit,stop}
 })
 return {cards,cues,unlock:cursor,scale,soft,fast}
}
