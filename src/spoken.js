import {chartOf} from './blacktide.js'
import {gauges} from './house.js'
import {canNudge,secured,sheet,skulls,suits,symbol,targetFor} from './run.js'
// What the wheel and the counters show, in words for a player who does not see them
const fmt=new Intl.NumberFormat('en-US').format
const kinds=['gold',...suits.map(name=>name.toLowerCase())],loads=['','a chest','a cannon','a cutlass']
const some=(n,word)=>(n||'no')+' '+word+(n===1?'':'s')
const listed=list=>[list.slice(0,-1).join(', '),list.at(-1)].filter(Boolean).join(' and ')
const upper=text=>text[0].toUpperCase()+text.slice(1)
// A wedge as it is drawn. A skull lies over its number
export function wedge(s,i,drawn=[]){
 if(drawn.includes(i))return 'skull'
 const {faces,kinds:sets,marks,odds}=sheet(s),even=odds.every(n=>n===odds[0])
 const own=kinds.filter((_,k)=>k===(symbol(i)+1)%4||sets[i]>>k&1)
 return fmt(faces[i])+' '+listed(own)+(marks[i]?' with '+loads[marks[i]]:'')+(even?'':odds[i]===0?', never comes up':odds[i]===2?', twice as likely':'')
}
// All of them, clockwise from the pointer
export const rim=(s,drawn)=>Array.from({length:16},(_,k)=>upper(wedge(s,(s.idx+k)%16,drawn)))
export const floorOf=s=>(chartOf(s)?chartOf(s).name+', f':'F')+'loor '+(s.floor+1)+' of 6. '+fmt(targetFor(s))+' chips in '+some(s.left,'spin')+'.'
// Where the wheel came to rest, and what that means when it is a skull
export function stopped(s){
 const {prev}=s
 if(!prev.skull)return 'The wheel stops at '+wedge(s,s.idx)+'.'+(prev.spared?' A relic takes the skull.':'')
 return 'The wheel stops at a skull. '+(s.phase==='lost'?'The '+(s.lives?'floor':'run')+' is over.':'A nudge can still escape it.')
}
// What that brought, and what is left
export function earned(s,award){
 const goal=targetFor(s),left=s.phase==='ready'||s.phase==='chance'
 return [(award<0?fmt(-award)+' chips lost':fmt(award)+' chips')+'. '+fmt(s.bank)+' of '+fmt(goal)+'.',
  left&&upper(some(s.left,'spin'))+' and '+some(s.nudges,'nudge')+' left.',
  s.phase==='chance'&&'Only a nudge can still reach the target.',
  secured(s)&&'You can leave the floor now.'].filter(Boolean).join(' ')
}
// Where the next spin stops, once a relic has seen it
export const foretold=s=>'The next stop is '+(skulls(s).includes(s.fate)?'a ':'')+wedge(s,s.fate,skulls(s))+'.'
// Why the wheel does not take an act, by the number of the act
export function refusal(s,act){
 if(act===7)return 'Reach '+fmt(targetFor(s))+' chips first'
 if(act>3&&act<7)return s.phase==='ready'?suits[act-4]+' rest on this spin':'Nudge first'
 if(act===21){
  const {pressure}=gauges(s)
  return s.phase!=='ready'?'Nudge first':!pressure?'Nothing here builds up pressure':!pressure.valve?'Nothing you have uses the valve':'No pressure yet'
 }
 return !s.nudges?'No nudges left':canNudge(s)?'No way to that side':'Spin before you nudge'
}
