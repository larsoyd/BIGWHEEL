// Plays the game's own rules and writes every state in the layout of the proved ones
import {createHash} from 'node:crypto'
import {newRun,earn,evaluate,preview,canNudge,skulls,skullAt,pick,gifts,collection,setStyle} from '../src/run.js'

export const ORDER=16,REPORT=222,PARTS=3,VOYAGES=120
const bit=new Map(collection.map(([id],i)=>[id,BigInt(i)]))
const phases=['ready','chance','escape','clear','passage','won','lost'],kinds=['','spin','nudge','reroll']
const none=(n,end)=>n===-1?end:n

function moment(view,at,m){
 view.setBigUint64(at,BigInt(m.bank),true)
 const bytes=[m.idx,m.left,m.boost,none(m.last,3),+m.hit,m.turn,m.heat,m.mask,m.seen,none(m.landed,4)]
 bytes.forEach((b,i)=>view.setUint8(at+8+i,b))
 return at+18
}
function report(view,at,s,opening){
 const site=s.floor+(s.stage===2?6:0),r=s.prev
 view.setBigUint64(at,s.rel.reduce((all,id)=>all|1n<<bit.get(id),0n),true);at+=8
 const rest=!r?0:r.skull?2:r.nudged?3:1
 for(const b of [site,s.style,kinds.indexOf(s.windfall?.kind??''),s.windfall?.turn??0,rest,s.nudges,s.reroll,phases.indexOf(s.phase)])view.setUint8(at++,b)
 at=moment(view,at,s)
 at=moment(view,at,r?.before??opening)
 view.setBigUint64(at,BigInt(r?.points??0),true);at+=8
 for(const d of [-1,1]){
  const p=canNudge(s)?preview(s,d):{points:0,valid:false}
  view.setBigUint64(at,BigInt(p.points),true);view.setUint8(at+8,+p.valid);at+=9
 }
 for(let i=0;i<16;i++,at+=9){
  const points=s.phase!=='ready'||skullAt(s,i)?0:evaluate({...s,prev:null},i).points
  view.setBigUint64(at,BigInt(points),true);view.setUint8(at+8,+skullAt(s,i))
 }
 return at
}
function dice(seed){
 return n=>{
  seed=seed+0x6d2b79f5|0
  let t=Math.imul(seed^seed>>>15,1|seed)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)%n
 }
}
// All twelve floors. A lost one is left all the same, so late floors are played as often as early
export function voyage(seed){
 const roll=dice(seed),orders=[],states=[]
 let s=newRun(),opening
 const tell=(...bytes)=>{
  const order=new Uint8Array(ORDER);order.set(bytes);orders.push(order)
  const state=new Uint8Array(REPORT);report(new DataView(state.buffer),0,s,opening);states.push(state)
 }
 for(let site=0;site<12;site++){
  if(site){
   const pool=(site===6?collection.slice(gifts.length):site<6?gifts:collection).filter(([id])=>!s.rel.includes(id))
   const id=pool[roll(pool.length)][0]
   s.phase='draft';s.choices=[id];pick(s,id)
  }
  setStyle(s,roll(4));s.idx=roll(16);s.boost=roll(3)
  opening={...s}
  const rel=s.rel.reduce((all,id)=>all|1n<<bit.get(id),0n)
  tell(0,site,s.style,s.idx,s.boost,s.reroll,0,0,...new Uint8Array(new BigUint64Array([rel]).buffer))
  while(['ready','chance','escape'].includes(s.phase)){
   const moves=canNudge(s)?[-1,1].filter(d=>preview(s,d).valid):[]
   if(roll(6)===0){s.boost=roll(3);tell(3,s.boost)}
   if(moves.length&&(s.phase!=='ready'||roll(2))){
    const d=moves[roll(moves.length)]
    earn(s,s.idx+d+16&15,true);tell(2,+(d>0))
   }else{
    s.boost=roll(3)
    const traps=skulls(s),i=roll(5)?roll(16):traps[roll(traps.length)],die=roll(5)?255:roll(32)
    earn(s,i,false,die);tell(1,s.boost,i,die)
   }
  }
 }
 return {orders:Buffer.concat(orders),states:Buffer.concat(states)}
}
export const digest=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16)
const moments=['wedge','left','pick','last','hit','turn','heat','mask','seen','landed']
const layout=[['relics',8],...['site','style','found','found_turn','rest','nudges','rerolls','phase'].map(k=>[k,1]),
 ...['now','before'].flatMap(m=>[[m+'.bank',8],...moments.map(k=>[m+'.'+k,1])]),['gained',8],
 ...['left','right'].flatMap(d=>[[d+' nudge pays',8],[d+' nudge allowed',1]]),...Array.from({length:16},(_,i)=>[['wedge '+i+' pays',8],['wedge '+i+' skull',1]]).flat()]
export function fieldAt(offset){
 let start=0
 for(const [name,size] of layout){
  if(offset<start+size)return {name,start,size}
  start+=size
 }
}
