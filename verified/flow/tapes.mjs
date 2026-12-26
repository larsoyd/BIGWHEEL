// Seeded questions to the timelines, each one built on the answers before it
import {createHash} from 'node:crypto'
import bytes,{mark} from '../../src/timing.js'
import {voice} from '../../src/engine.js'
export {mark}
export const TAPES=24
export const desk=()=>voice(new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(bytes,'base64url'))))
export function dice(seed){
 let s=seed>>>0
 return n=>{
  s=s+0x6d2b79f5>>>0
  let t=Math.imul(s^s>>>15,1|s)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return ((t^t>>>14)>>>0)%n
 }
}
// a plan as numbers: 0 and a length, 1 for one after another, 2 for side by side
export const plan=(roll,deep)=>!deep||!roll(3)?[0,roll(4)?roll(900000):0]:[1+roll(2),...plan(roll,deep-1),...plan(roll,deep-1)]
export function tape(seed,say=desk()){
 const roll=dice(seed*7919+13),questions=[],answers=[]
 const ask=(...words)=>{questions.push(words);const said=say(words);answers.push(said);return said}
 let clock=[0,0],read=0
 for(let round=0;round<40;round++){
  const words=plan(roll,1+roll(4))
  if(!roll(6))words[roll(words.length)]=roll(5)
  if(!roll(9))words.push(roll(3))
  const [end=0,...starts]=ask(2,...words)
  const cues=(starts.length?starts:[0]).flatMap(at=>[at,roll(2)])
  if(roll(5)){
   const list=[];for(let i=0;i<cues.length;i+=2)list.push([cues[i],cues[i+1]])
   cues.splice(0,cues.length,...list.sort((a,b)=>a[0]-b[0]).flat())
  }
  let play=ask(3,end,clock[1],...cues)
  for(let k=0;play.length&&k<12;k++){
   read+=roll(5)?roll(40000):roll(3000000)
   clock=ask(1,roll(12)?read:roll(read+1),+!!roll(8),...clock)
   ask(5,roll(7)?clock[1]:roll(clock[1]+1),...play);ask(12,...play,...cues)
   play=ask(4,roll(3)?0:roll(6),clock[1],...play.slice(0,7),...cues).slice(0,7)
   if(!roll(30))ask(4,0,clock[1],...play.map(n=>n+roll(3)),...cues)
  }
  for(let k=0;k<6;k++){
   const thing=roll(20)?roll(12):250+roll(12),[ticket=0]=ask(6,thing)
   ask(7,thing,roll(3)?ticket:roll(ticket+2));if(roll(2))ask(8,thing,roll(3)?ticket:roll(ticket+2));ask(7,thing,ticket)
  }
  // a turn of the wheel, a place on it, often right at a pin, and a stretch between two places
  const start=roll(17),[far=0]=ask(9,start,roll(17),roll(20)?roll(4):990+roll(20)),pin=roll(200)*1e6+5e5,at=roll(3)?pin+roll(3)-1:roll(2e9)
  // where the player is, what is offered there, a key, and an act that somebody asks for
  const cards=roll(20)?roll(10):995+roll(10),sight=[roll(11),roll(16384),cards,roll(20)?roll(cards+2):995+roll(10)]
  for(let k=0;k<4;k++){ask(13,...sight,1+roll(23));ask(14,...sight,roll(3)?roll(31):30+roll(cards+2))}
  ask(10,at);ask(11,at,roll(9)?at+roll(3e7):roll(2e9));ask(11,start*1e6,(start+far)*1e6)
 }
 return {questions,answers}
}
export const pack=lists=>Buffer.from(BigUint64Array.from(lists.flatMap(list=>[list.length,...list]),BigInt).buffer)
export const digest=data=>createHash('sha256').update(data).digest('hex').slice(0,16)
