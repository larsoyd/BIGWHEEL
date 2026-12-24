import {rarity} from './run.js'
export const previewHand=['cherry','elixir','scarab']
// A calm deal leaves time to read a card before the next one turns
export function dealPlan(hand,fast=false,soft=false,calm=false){
 const scale=soft?.54:fast?.74:1,middle=(hand.length-1)/2
 let cursor=.484*scale,legendaries=0
 const cues=[{sample:'peel',at:0,gain:.19,rate:1/scale,pan:0}]
 const cards=hand.map((id,i)=>{
  const rank=rarity(id),gold=rank===3,pan=(i-middle)*.38
  const charge=cursor
  if(gold){
   cues.push({sample:'lift',at:cursor,gain:.207,rate:1/scale,pan})
   cursor+=.629*scale
  }
  const start=cursor,hit=start+.213*scale,stop=start+.43*scale
  cues.push({sample:['flip','flip2','flip3'][i%3],at:start-.11*scale,gain:.28,rate:1/scale,pan})
  cues.push({sample:['common','rare','epic','gold'][rank],at:hit,gain:[.625,.692,.758,.827][rank],rate:1,pan:gold?pan*.5:pan})
  if(gold){
   cues.push({sample:'drop',at:hit+.012,gain:1,rate:1,pan:0})
   cues.push({sample:'ring',at:hit+.025,gain:1,rate:1.19**legendaries,pan:pan*.5})
   legendaries++
  }
  cursor=stop+scale*(gold?1.088:calm?.46:.184)
  return {id,i,rank,gold,charge,start,hit,stop}
 })
 return {cards,cues,unlock:cursor,scale,soft,fast}
}
