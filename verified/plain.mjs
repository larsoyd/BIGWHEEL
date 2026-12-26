// What a floor is worth by trying all that the game allows, with whole numbers and nothing rounded.
// Every roll, face of the die, pick, look, nudge and stop goes through the game's own moves
import {move,phases,read,report,write} from '../src/wire.js'

const [LOST,DONE]=[phases.indexOf('lost'),phases.indexOf('clear')]
const most=list=>list.reduce((a,b)=>b>a?b:a,0n)
export const tried={moves:0}
export const tooLong=Error('too many outcomes')
// The prize is a whole number for the bank and the bonus. The answer is a sum over all ways
export function plainWorth(run,prize,{lost=0,limit=2e6,dice}){
 const end=tried.moves+limit,twice=run.build.some(c=>c.parts.some(p=>p.does===39))
 const {odds}=report(write(run)),known=new Map(),rolls=[]
 const parts=odds.reduce((a,b)=>a+b),sides=dice.reduce((sum,[,n])=>sum+n,0)
 let at=0
 for(const n of odds){if(n)rolls.push([at,n]);at+=n}
 const all=turn=>BigInt(parts*sides)**BigInt(12-turn)*(twice&&!turn?BigInt(parts):1n)
 const step=(name,run,how)=>{if(tried.moves++>end)throw tooLong;const said=move(name,write(run),how);return said.length?read(said):null}
 function best(run){
  const {phase,now,found}=run.play
  if(phase===LOST)return BigInt(lost)*all(now.turn)
  const stop=phase>=DONE||step('cash',run)?BigInt(prize(now.bank,found))*all(now.turn):0n
  if(phase>=DONE)return stop
  const nudged=[0,1].flatMap(a=>[1,2].map(b=>step('nudge',run,{a,b}))).filter(Boolean)
  return most([stop,phase?0n:spun(run),...nudged.map(best)])
 }
 function spun(run){
  const {now,found,foundTurn}=run.play,key=JSON.stringify([now,found,foundTurn])
  if(!known.has(key))known.set(key,next(run))
  return known.get(key)
 }
 function next(run){
  if(!run.play.now.left)return 0n
  const faces=run.play.found?[[255,sides]]:dice
  const land=(from,pick,a,b=0)=>faces.reduce((sum,[die,n])=>{const after=step('spin',from,{pick,a,b,die});return after?sum+BigInt(n)*best(after):sum},0n)
  if(report(write(run)).veiled)return rolls.reduce((sum,[a,n])=>{const seen=step('look',run,{a});return sum+BigInt(n)*most([0,1,2,3,4,5].map(pick=>land(seen,pick,a)))},0n)
  const double=twice&&!run.play.now.turn,falls=double?rolls.flatMap(([a,n])=>rolls.map(([b,m])=>[a,n*m,b])):rolls.map(([a,n])=>[a,n])
  return most([0,1,2,3,4,5].map(pick=>falls.reduce((sum,[a,n,b])=>sum+BigInt(n)*land(run,pick,a,b),0n)))
 }
 return {sum:spun(run),all:all(run.play.now.turn),states:known.size}
}
