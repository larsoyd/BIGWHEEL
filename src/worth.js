// What a card brings to a run, in numbers that a player can add up
const STEP=10
// Rounds parts so that they still add up to their rounded sum
export function tidy(parts){
 let sum=0,told=0
 return parts.map(n=>{
  sum+=n
  const all=STEP*Math.round(sum/STEP),part=all-told
  told=all
  return part
 })
}
// How much a combo adds to what the build earns without the card
const levels=[[.25,3,'Superb combo'],[.1,2,'Great combo'],[.03,1,'Good combo']],SLIGHT=.03,HARM=.01
function verdict({floor,bare,cards},at){
 const {alone,brings,links}=cards[at],rest=Math.max(floor-brings,bare,1),extra=(brings-alone)/rest
 if(!alone&&!brings&&!links.some(Boolean))return {way:'twist',links:0,text:'No chips, other perks'}
 if(brings<-HARM*rest)return {way:'cost',links:0,text:'Hurts this build'}
 const level=levels.find(([least])=>extra>=least)
 if(level)return {way:'gain',links:level[1],text:level[2]}
 return {way:'twist',links:0,text:extra<=-SLIGHT?'Overlaps':alone>=SLIGHT*rest?'Works on its own':'Little change'}
}
// Alone and mates add up to what the card brings. The mates come with the strongest first
export function bond(worth,at,owned=true){
 const {alone,links}=worth.cards[at],[own,...rest]=tidy([alone,...links])
 const mates=rest.map((value,i)=>({i,value})).filter(m=>m.value).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value))
 const combos=mates.reduce((sum,m)=>sum+m.value,0)
 const brings=own+combos,round=n=>STEP*Math.round(n/STEP)
 // cards in a pack share the floor without them, relics of a run the floor with them
 return {...verdict(worth,at),alone:own,combos,brings,mates,floor:owned?round(worth.floor):round(worth.floor-worth.cards[at].brings)+brings}
}
const fmt=new Intl.NumberFormat('en-US').format
export const signed=n=>(n<0?'−':n?'+':'')+fmt(Math.abs(n))
export const wayOf=n=>n>0?'gain':n<0?'cost':'even'
// Short enough for a wedge
export const brief=n=>Math.abs(n)<1e3?signed(n):signed(Math.round(n/100)/10)+'k'
