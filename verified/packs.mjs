import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {worthWords,readWorth} from '../src/odds.js'
import {goals as casino} from '../src/run.js'
import {charts} from '../src/blacktide.js'
import {entryWords,listWords,move,orders,read,readCards,readPack,report,write} from '../src/wire.js'
import {base,card as made} from './count.mjs'

// What a pack of a newer run says of its cards, worked out once more
// with floors that are opened, spun and asked about through the moves of the game
export const goals=[...casino,...charts.map(c=>c.goal)].with(2,1500).map(n=>n/25)
const HOUSE=112,LEAD=5000
export const sure=(words,name)=>{assert(words.length,name);return read(words)}
export const odds=(entry,cards)=>ask(orders.odds,entryWords(entry),listWords(cards))[0]
export const later=(entry,cards,now)=>{const {low,high,all}=readWorth(ask(worthWords(entry,cards,{now})));assert.equal(low,high);return Number(low*1000000n/all)}
export const ways=(seed,site)=>ask(orders.routes,seed,site),laneOf=c=>c.k-HOUSE>>2

// The next floor as it opens with these cards, for a target of its own
function opened(run,entry,build,guests){
 const words=write({...run,age:1,stage:3,picks:1,entry:{...entry,site:entry.site-1},play:{...run.play,now:{...run.play.now,left:0,nudges:0,hold:0,bank:0}},build,offers:guests.length?guests:[made(HOUSE)],house:[],golds:entry.golds})
 const floor=sure(move('take',words),'floor '+(entry.site+1)+' does not open')
 Object.assign(floor.entry,{aim:entry.aim,rerolls:entry.rerolls})
 assert.deepEqual({...floor.entry,held:0,scars:0},{...entry,held:0,scars:0},'floor '+(entry.site+1)+' opens another way')
 return floor
}
// The landing that pays the least or the most and hits no skull
function landing(run,most){
 const {skulls,odds:shares,veiled}=report(write(run))
 let best
 for(let pick=0;pick<3;pick++)for(let wedge=0,at=0;wedge<16;at+=shares[wedge++]){
  if(!shares[wedge]||skulls>>wedge&1)continue
  const words=veiled?move('look',write(run),{a:at,b:at}):write(run),said=move('spin',words,{a:at,b:at,pick})
  if(!said.length)continue
  const next=read(said),bank=next.play.now.bank
  assert.equal(next.play.fell,wedge)
  if(!best||(most?bank>best.play.now.bank:bank<best.play.now.bank))best=next
 }
 return best
}
function chance(floor,cards){
 const {now}=floor.play,{goal}=report(write(floor))
 return now.bank>=goal?1e6:now.left?later(floor.entry,cards,now):0
}
// What the best play of a build comes to, for each of the nine aims
function aims(run,card,ways,high){
 const site=run.entry.site+1,next={...run.entry,site,aim:goals[site],mild:0,surplus:0,nudges:0,spins:0,hold:0}
 const guests=ways.filter(c=>laneOf(c)===2),bold=ways.filter(c=>laneOf(c)===1),build=[...run.build,...card?[card]:[]],all=[...build,...guests]
 const three=aim=>{
  const floor=opened(run,{...next,aim},build,guests),first=landing(floor,false)??floor,poor=first.play.now.left&&first.play.now.bank<report(write(first)).goal?landing(first,false):first
  return [odds({...next,aim},all),poor?chance(poor,all):0,chance(landing(floor,true),all)]
 }
 const far=at=>odds({...next,site:at,aim:goals[at]},build)
 const floor=opened(run,next,build,guests),less={...floor.play.now,left:floor.play.now.left-1}
 return [...three(next.aim),far(Math.min(site+2,11)),bold.length?odds(next,[...build,...bold]):later(floor.entry,all,less),...three(high),far(11)]
}
const cap=(rank,site,held)=>Math.min(1e6,[2e5,25e4,32e4,42e4][rank]+4e4*site+15e3*held)
export const tally={packs:0,cards:0,cases:0,open:0,wide:0,rerolls:0,rare:0,late:0,other:0},led=Array(9).fill(0),times=[]
export function check(run,least,rolled,shown,name,cards){
 const site=run.entry.site+1,roads=ways(run.seed,site),from=performance.now(),pack=readPack(ask(orders.pack,base,least,rolled,write({...run,offers:shown}),roads)),{cards:got,cases}=pack
 const width=report(write(run)).width,build=run.build,guests=readCards(roads)
 times.push(performance.now()-from)
 assert.equal(got.length,width,name+' has '+got.length+' cards');assert.equal(cases.length,width)
 assert.equal(new Set(got.map(c=>c.k)).size,width,name+' holds a card twice')
 for(const c of got){
  assert(c.k<72&&!build.some(b=>b.k===c.k)&&!shown.some(b=>b.k===c.k),name+' offers card '+c.k+' again')
  assert.deepEqual(c,readCards([1,...ask(orders.cast,base,run.seed,c.k)])[0],name+' changes card '+c.k)
 }
 assert(got.some(c=>c.rank>=least),name+' breaks its promise of rarity '+least)
 const next={...run.entry,site,aim:goals[site],surplus:0,nudges:0,spins:0,hold:0},all=[...build,...guests.filter(c=>laneOf(c)===2)]
 // the mark is what the build alone reaches every second time, above the target or below it
 const now=odds(next,all),marks=(now<5e5?[1,2,3]:[5,6,8,12]).map(quarter=>Math.ceil(goals[site]*quarter/4)),short=marks.findIndex(aim=>odds({...next,aim},all)<5e5),high=marks.at(short<0?-1:Math.max(short-1,0)),each=got.map(c=>aims(run,c,guests,high))
 got.forEach((c,i)=>{
  assert(each[i][0]<=now+cap(c.rank,site,run.entry.held),name+' has card '+c.k+' past the cap: '+now+' to '+each[i][0])
  if(!cases[i])return
  const aim=cases[i]-1
  each.forEach((other,j)=>assert(i===j||other[aim]+LEAD<=each[i][aim],name+': card '+i+' is not the best for aim '+cases[i]+' '+each.map(e=>e[aim])))
  led[aim]++;tally.cases++
 })
 const best=got.map((_,i)=>each[i].findIndex((n,aim)=>each.every((other,j)=>i===j||other[aim]+LEAD<=n))+1)
 // aims that take long are worked out last, so a case may be missing or not be the first that holds
 cases.forEach((c,i)=>{tally.late+=!c&&best[i]>0;tally.other+=c>0&&c!==best[i]})
 tally.packs++;tally.cards+=width;tally.wide+=width>3;tally.rare+=least>0;tally.rerolls+=rolled>0
 if(cases.includes(0))tally.open++
 return got
}
