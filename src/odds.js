import {cells,entryWords,fields,listWords,orders} from './wire.js'
// How often best play clears a floor, in whole numbers of equally likely ways
const kinds=['invalid','exact','bounded','unavailable'],WORD=2n**48n,COARSEST=14
export const ROOM=2**24
// A row keeps one number for 2 ** shift neighbouring banks, so a coarser question fits a smaller table
export const worthWords=(entry,cards,{shift=0,room=ROOM,now}={})=>
 [orders.worth,...entryWords(entry),...listWords(cards),shift,room,+!!now,...now?cells(fields.moment,now):[]]
export function readWorth(said){
 if(!said)return {kind:'pending'}
 const [kind,...words]=said
 if(!words.length)return {kind:kinds[kind]??'unavailable'}
 const [low,high,all]=[0,3,6].map(at=>words.slice(at,at+3).reduceRight((sum,word)=>sum*WORD+BigInt(word),0n))
 return {kind:kinds[kind],low,high,all}
}
// The finest question that has an answer in the room it gets
export function sharpest(ask,entry,cards,how){
 for(let shift=0;;shift++){
  const said=readWorth(ask(worthWords(entry,cards,{...how,shift})))
  if(said.all!==undefined)return {...said,shift}
  if(said.kind!=='unavailable'||shift===COARSEST)return said
 }
}
// Which of two answers is worth more, before any rounding. Ends that overlap can't tell
export function compare(a,b){
 if(a.all===undefined||b.all===undefined)return
 if(a.high*b.all<b.low*a.all)return -1
 if(a.low*b.all>b.high*a.all)return 1
 if(a.kind==='exact'&&b.kind==='exact')return 0
}
// Both ends as the page shows them, rounded away from each other
export const millionths=({low,high,all})=>all===undefined?undefined:[Number(low*1000000n/all),Number((high*1000000n+all-1n)/all)]
