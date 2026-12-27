import {ask} from './engine.js'
// The order in which the rules read and write their numbers
const moment='bank left turn beat nudges last hit heat seen landed lamps grow rust charge lull alert keep ward steam hold quest purse tell'.split(' ')
const play='pick fell wedge origin stood rest phase pushed right shut first fate found foundTurn'.split(' ')
const entry='site old aim mild held scars rerolls surplus nudges spins golds escapes nudged matches hold'.split(' ')
const tail='picks extra rerolls rolled lives total spins golds escapes nudged matches age'.split(' ')
const rule='needs counts does size'.split(' ')
export const fields={moment,play,entry,tail}
export const phases=['ready','chance','escape','clear','passage','won','lost']
export const stages=['style','floor','pack','route']
export const orders={base:0,deal:1,pack:2,odds:3,card:4,power:5,older:6,cards:7,ties:8,shares:9,spin:10,nudge:11,look:12,cash:13,rise:14,take:15,offer:16,report:17,story:18,guess:19,sane:20,next:21,chart:22,recipe:23,worth:24,cast:25,sail:26,tries:27,routes:28,ideas:29,tell:40,shape:41,call:42,seen:43,draw:50,seed:51,desk:52,vault:53,version:60}

const row=(names,next)=>Object.fromEntries(names.map(name=>[name,next()]))
const cards=next=>Array.from({length:next()},()=>({k:next(),rank:next(),face:next(),parts:Array.from({length:4},()=>row(rule,next)).filter(p=>p.does)}))
export const cells=(names,from)=>names.map(name=>+(from[name]??0))
const none=[1,0,0,0]
export const cardWords=c=>[c.k,c.rank,c.face,...Array.from({length:4},(_,i)=>c.parts[i]?cells(rule,c.parts[i]):none).flat()]
// The questions for the recipe of a card's model and for its name
const deep=k=>k>=36&&k<45||k>=54&&k<72||k>=6*128
const about=(seed,c)=>[seed,c.k,c.rank,+deep(c.k),+(c.k>=100&&c.k<112),...cardWords(c).slice(3)]
export const shapeWords=(seed,c)=>[orders.shape,...about(seed,c)]
export const nameWords=(seed,c)=>[orders.call,...about(seed,c)]
export const seenWords=(seed,c)=>[orders.seen,...about(seed,c)]
export const listWords=list=>[list.length,...list.flatMap(cardWords)]
export const readCards=words=>{let at=0;return cards(()=>words[at++])}
// A pack of a newer run also says what each card is the best for, counted from 1, or 0
export const readPack=words=>{const list=readCards(words);return {cards:list,cases:words.slice(1+19*list.length)}}
export const entryWords=e=>cells(entry,e)
export function read(words){
 let at=0
 const next=()=>words[at++]
 return {seed:next(),stage:next(),entry:row(entry,next),play:{now:row(moment,next),before:row(moment,next),...row(play,next)},build:cards(next),offers:cards(next),house:cards(next),...row(tail,next)}
}
// A card takes 19 words, so the length tells a run that was saved before floors had rules
export function renew(words){
 if(words.length%19!==3)return words
 const empty=[0,0,0,0,0],at=1+entry.length,step=moment.length-empty.length,end=words.length+1-tail.length
 return [...words.slice(0,at),0,...words.slice(at,at+step),...empty,...words.slice(at+step,at+2*step),...empty,...words.slice(at+2*step,end),0,...words.slice(end),0]
}
// The way back for that release, unless a number has no place there
export function former(words){
 const at=1+entry.length,step=moment.length,late=5,end=words.length-tail.length
 const gone=i=>i===at||i>at+step-late&&i<=at+step||i>at+2*step-late&&i<=at+2*step||i===end-1||i===words.length-1
 const short=words.filter((_,i)=>!gone(i))
 return renew(short).join()===words.join()?short:words
}
export const write=r=>[r.seed,r.stage,...entryWords(r.entry),...cells(moment,r.play.now),...cells(moment,r.play.before),...cells(play,r.play),
 ...listWords(r.build),...listWords(r.offers),...listWords(r.house??[]),...cells(tail,r)]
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
 // the same suits with the valve open, then what the floor and its dealer go by
 out.valves=Array.from({length:3},()=>row(['open','pays'],next))
 Object.assign(out,row(['stake','temper','steps'],next));out.moves=Array.from({length:3},next)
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

const COIN=25,KEEPS=38
export const sharesWords=(entry,cards)=>[orders.shares,...entryWords(entry),...listWords(cards)]
// What each card brings to an average floor, alone and with each other card
export function readShares(said,count){
 if(!said.length)return null
 let at=0
 const next=()=>said[at++]
 const n=next(),lanes=next(),parts=next()/COIN,floor=next()/lanes,bare=next()/lanes
 const cards=Array.from({length:count},()=>({alone:0,brings:0,links:Array(count).fill(0)}))
 const rows=Array.from({length:n},()=>({id:next(),alone:next()/lanes-bare,brings:floor-next()/lanes,links:Array.from({length:n},()=>(next()-next())/parts/lanes)}))
 for(const {id,links,...sums} of rows){
  Object.assign(cards[id],sums)
  rows.forEach((other,k)=>cards[id].links[other.id]=links[k])
 }
 return {floor,bare,cards}
}
// What every wedge pays with a card and without it, on each spin that is left
export function chart(entry,now,cards,at){
 const said=ask(orders.chart,...entryWords(entry),...cells(moment,now),...listWords(cards),at)
 if(!said.length)return null
 let k=0
 const next=()=>said[k++],list=()=>Array.from({length:16},next)
 const sides=['after','before'].map(()=>Object.fromEntries(wheel.map(name=>[name,list()]))),turns=[]
 while(k<said.length){
  const spin={turn:next(),bank:next(),nudges:next(),skulls:[next(),next()]}
  spin.cells=Array.from({length:96},()=>{
   const flags=next(),pay=next()-next(),was=next()-next()
   return {state:flags%3,old:Math.floor(flags/3)%3,hit:Math.floor(flags/9)%2>0,pay,was,nudge:next()-16,spin:next()-16,lasts:!!next()}
  })
  turns.push(spin)
 }
 return {after:sides[0],before:sides[1],turns}
}
// How one of those landings pays, step by step
export function recipe(entry,now,cards,{turn,pick,wedge,nudged}){
 const [first,...rest]=ask(orders.recipe,...entryWords(entry),...cells(moment,now),...listWords(cards),0,turn,pick,wedge,+nudged)
 if(!rest.length)return null
 const told={first,...tale(rest)}
 // the landing before the nudge is paid by the card that keeps it
 if(first)told.parts.push({by:cards.findIndex(c=>c.parts.some(p=>p.does===KEEPS)),does:KEEPS,amount:1})
 return told
}
