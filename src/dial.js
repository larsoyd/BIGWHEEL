import {atSea,chartOf,markAt} from './blacktide.js'
import {isCalm,isMoving,move,through} from './flow.js'
import {isDealt,nums,sheet,symbol} from './run.js'

const lists=['cache','cannon','saber']
const ever=new Map(),shown=new WeakMap()
// The wheel of a run: nothing for the printed one, a chart of the sea, or one that relics changed.
// Tokens are suits 0 to 3 and treasures 4 to 6 that a wedge has on top of what is printed
export function printed(chart,{faces,kinds,marks,odds}){
 const sea=!!chart
 const tokens=kinds.map((set,i)=>[0,1,2,3].filter(k=>k!==symbol(i)&&set>>(k+1)%4&1))
 if(!sea)marks.forEach((mark,i)=>{if(mark)tokens[i].push(mark+3)})
 const even=odds.every(n=>n===odds[0]),weight=odds.map(n=>even?1:n)
 const own=i=>lists.indexOf(markAt(chart,i))+1
 if(even&&tokens.every(t=>!t.length)&&faces.every((n,i)=>n===(chart?.values??nums)[i])&&marks.every((mark,i)=>mark===own(i)))return chart
 const at=Object.fromEntries(lists.map((name,k)=>[name,marks.flatMap((mark,i)=>mark===k+1?[i]:[])]))
 return {...chart,sea,values:faces,...at,tokens,weight}
}
// The same wheel is always the same object, so that it is only made once
export function dialOf(s){
 if(!isDealt(s))return chartOf(s)
 const told=sheet(s)
 if(!shown.has(told)){
  const key=[atSea(s)?s.floor:'',told.faces,told.kinds,told.marks,told.odds].join(';')
  if(!ever.has(key))ever.set(key,printed(chartOf(s),told))
  shown.set(told,ever.get(key))
 }
 return shown.get(told)
}
// Where those tokens lie on the topmost wedge, as x, y and radius. At sea they surround a treasure
const rows=[[],[[0,1.13,.15]],[[-.112,1.2,.1],[.112,1.2,.1]],[[-.1,1.235,.088],[.1,1.235,.088],[0,1.052,.088]],[[-.1,1.235,.08],[.1,1.235,.08],[-.084,1.06,.08],[.084,1.06,.08]]]
const around=[[-.198,1.47,.076],[.198,1.47,.076],[.262,1.86,.076]]
export function seats(dial,i){
 const list=dial?.tokens?.[i]??[],spots=dial?.sea&&markAt(dial,i)?around:rows[list.length]
 return list.map((token,k)=>({token,x:spots[k][0],y:spots[k][1],r:spots[k][2]}))
}
// One dial leaves before the next one comes, and only the last that is asked for is made
export function relay(make){
 const gate={};let made,asked,fresh=true,turning=true
 through(gate,({up,ink})=>Object.assign(gate,{up,ink}))
 const swap=span=>{make(made=asked);move(gate,{up:1,ink:1},{pose:{ink:[0,0,0]},span})}
 return (dial,hurry=fresh||isCalm())=>{
  if(dial!==asked||hurry&&made!==asked){
   asked=dial;fresh=false
   if(hurry&&dial!==made)swap(0)
   else if(dial===made)move(gate,{up:1},{span:hurry?0:.2})
   else move(gate,{up:0},{span:.16,slow:true,done:()=>swap(.26)})
  }
  const was=turning
  turning=isMoving(gate);gate.moving=turning||was
  return gate
 }
}
