import {ask} from './engine.js'
// The order in which the rules read and write their numbers
const moment='bank left turn beat nudges last hit heat seen landed lamps grow rust charge lull alert keep ward'.split(' ')
const play='pick fell wedge origin stood rest phase pushed right shut first fate found foundTurn'.split(' ')
const entry='site old aim mild held scars rerolls surplus nudges spins golds escapes nudged matches'.split(' ')
const tail='picks extra rerolls rolled lives total spins golds escapes nudged matches'.split(' ')
const rule='needs counts does size'.split(' ')
export const fields={moment,play,entry,tail}
export const phases=['ready','chance','escape','clear','passage','won','lost']
export const stages=['style','floor','pack']
export const orders={base:0,deal:1,pack:2,odds:3,card:4,power:5,older:6,cards:7,ties:8,spin:10,nudge:11,look:12,cash:13,rise:14,take:15,offer:16,report:17,story:18,guess:19,sane:20,next:21}

const row=(names,next)=>Object.fromEntries(names.map(name=>[name,next()]))
const cards=next=>Array.from({length:next()},()=>({k:next(),rank:next(),face:next(),parts:Array.from({length:4},()=>row(rule,next)).filter(p=>p.does)}))
const cells=(names,from)=>names.map(name=>+from[name])
const none=[1,0,0,0]
export const cardWords=c=>[c.k,c.rank,c.face,...Array.from({length:4},(_,i)=>c.parts[i]?cells(rule,c.parts[i]):none).flat()]
export const listWords=list=>[list.length,...list.flatMap(cardWords)]
export const readCards=words=>{let at=0;return cards(()=>words[at++])}
export const entryWords=e=>cells(entry,e)
export function read(words){
 let at=0
 const next=()=>words[at++]
 return {seed:next(),stage:next(),entry:row(entry,next),play:{now:row(moment,next),before:row(moment,next),...row(play,next)},build:cards(next),offers:cards(next),...row(tail,next)}
}
export const write=r=>[r.seed,r.stage,...entryWords(r.entry),...cells(moment,r.play.now),...cells(moment,r.play.before),...cells(play,r.play),
 ...listWords(r.build),...listWords(r.offers),...cells(tail,r)]
// One move of a run. No answer means that the rules forbid it now
export function move(name,words,{a=0,b=0,die=255,pick=0,cards=[]}={}){
 return ask(orders[name],a,b,die,pick,words,cards)
}
const wheel=['faces','kinds','marks','odds']
export function report(words){
 const said=move('report',words)
 let at=0
 const next=()=>said[at++]
 const out=row(['goal','rare','epic','rank','width','picks','pace','reach','terms','parts','veiled','skulls','rerolls','held','next'],next)
 for(const name of wheel)out[name]=Array.from({length:16},next)
 out.nudges=Array.from({length:4},()=>row(['open','points','wedge','bank'],next))
 out.suits=Array.from({length:3},()=>row(['open','pays'],next))
 return out
}
export function tale(said){
 if(!said.length)return null
 let at=0
 const next=()=>said[at++]
 const out=row(['wedge','hit','points','base','plus','times','halves','extras','also','face','grow','rust','charge','mark','facing','bank'],next)
 out.parts=[]
 while(at<said.length)out.parts.push(row(['by','does','amount'],next))
 return out
}
export const story=words=>tale(move('story',words))
// The landing where two cards do the most for each other, or against. After is the bank with both
// or without the first, the second or either, all the run's bank with and without the first
function landing(said){
 if(!said.length)return null
 // before is 1 when it takes a match on the spin before, and 2 when it takes a miss
 const [gap,turn,before,pick,nudged,bank,...rest]=said
 return {...tale(rest.slice(6)),gap,turn,before,pick,nudged,bank,after:rest.slice(0,4),all:rest.slice(4,6)}
}
// What one card does with each of the others, with its gain in millionths, or null if nobody can tell
export function readTies(said){
 const out=[]
 let at=0
 const next=()=>said[at++],some=n=>said.slice(at,at+=n)
 while(at<said.length){
  const i=next(),sure=next(),more=next(),less=next()
  out.push({i,gain:sure?more-less:null,up:landing(some(next())),down:landing(some(next()))})
 }
 return out
}
export const tiesWords=(entry,cards,at)=>[orders.ties,...entryWords(entry),...listWords(cards),at]
export const guess=(words,wedge,pick,nudged)=>tale(move('guess',words,{a:wedge,b:+nudged,pick}))
