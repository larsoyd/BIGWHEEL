// Plays runs of each ruleset, asks what the page asks about them and writes it all down as bytes
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {tape} from '../tapes.mjs'
import * as d from '../src/dealt.js'
import {ask} from '../src/engine.js'
import {worthWords} from '../src/odds.js'
import * as g from '../src/run.js'
import {cardWords,cells,entryWords,fields,listWords,nameWords,orders,read,seenWords,shapeWords,sharesWords,tiesWords,write} from '../src/wire.js'

// The dealt ones see veiled wheels, and one sails to the end. Those without rules need no played run
export const TALKS=[...[1,2].flatMap(rules=>[1,2,3].map(seed=>({rules,seed}))),...[3,4].flatMap(rules=>[1,16,23].map(seed=>({rules,seed}))),...[1,2,3,4,5,6,7,8,10].map(seed=>({rules:0,seed}))]
export const names=Object.fromEntries(Object.entries(orders).map(([name,what])=>[what,name]))
export const digest=bytes=>createHash('sha256').update(new Uint8Array(bytes.buffer,bytes.byteOffset,bytes.byteLength)).digest('hex').slice(0,16)
// Questions whose answers are fixed by proof
const list=text=>text.split(',').filter(n=>n.trim()).map(Number)
export const references=[...readFileSync(new URL('gate/specs/Reference.antt',import.meta.url),'utf8').matchAll(/refer \[([\d, ]+)\] \[([\d, ]*)\]/g)].map(([,words,said])=>({words:list(words),said:list(said)}))
const WORD=2**32,LAST=WORD-1,MOST=Number.MAX_SAFE_INTEGER
const dice=seed=>n=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)%n}

let listener=null
const Instance=WebAssembly.Instance
// Every question of the page goes through one instance, so listening there misses none
WebAssembly.Instance=function(...given){
 const own=new Instance(...given),{memory,room,ask,said}=own.exports
 if(!ask)return own
 let at,size
 return {exports:{memory,said,room:n=>at=room(size=n),ask(){
  const words=new Float64Array(memory.buffer,at,size).slice(),n=ask()
  listener?.(words,new Float64Array(memory.buffer,said(),n).slice())
  return n
 }}}
}
// The native program reads and writes whole words, the lowest half first
function framed(lists){
 const halves=new Uint32Array(2*lists.reduce((n,list)=>n+list.length+1,0))
 let at=0
 // the door turns what is no whole number into the highest word
 for(const list of lists)for(const n of [list.length,...list]){
  const whole=Number.isSafeInteger(n)&&n>=0
  halves[at++]=whole?n%WORD:LAST
  halves[at++]=whole?Math.floor(n/WORD):LAST
 }
 return new Uint8Array(halves.buffer)
}
// Words as the numbers that a page would get
export function numbers(bytes){
 const halves=new Uint32Array(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length))
 return Float64Array.from({length:halves.length/2},(_,i)=>halves[2*i+1]*WORD+halves[2*i])
}
function older(seed,rules){
 const roll=dice(seed)
 let s=g.newRun()
 s.rules=rules;g.setStyle(s,seed%4);s.idx=roll(16)
 for(let moves=0;moves<300&&!['won','lost'].includes(s.phase);moves++){
  const nudges=g.canNudge(s)?[-1,1].filter(x=>g.preview(s,x).valid):[]
  if(s.phase==='draft')g.pick(s,s.choices[roll(s.choices.length)])
  else if(['clear','passage'].includes(s.phase))g.draft(s,()=>roll(MOST)/2**53)
  else if(nudges.length&&(s.phase!=='ready'||roll(3)===0))s=g.shove(s,nudges[roll(nudges.length)])
  else if(g.secured(s)&&roll(3))g.cashOut(s)
  else{s.boost=roll(3);s=Array.from({length:6},()=>g.launch(s,roll)).sort((a,b)=>b.phase!=='lost'&&b.bank-(a.phase==='lost'?0:a.bank)||-1)[0]}
 }
}
// All that can be asked about a run as it stands, also what the page asks only now and then
function about(run,rules,roll){
 const r=read(run),{seed,entry,build,house,play:{now}}=r,hand=[...build,...house],own=entryWords(entry),list=listWords(hand),moment=cells(fields.moment,now),plain=d.base()
 const act=(name,a=0,b=0,die=255,pick=0,cards=[])=>ask(orders[name],a,b,die,pick,run,cards)
 for(const name of ['story','sane','next','report','cash'])act(name)
 // a lost floor starts over while a life is left
 for(const lives of [0,1])ask(orders.rise,0,0,255,0,write({...r,lives,play:{...r.play,phase:6}}),[])
 for(let k=0;k<6;k++){act('guess',roll(17),roll(2),255,roll(7));act('look',roll(20),roll(20),roll(256),roll(7))}
 act('take',roll(4));act('offer',0,0,255,0,ask(orders.pack,plain,0,0,run,r.age?ask(orders.routes,seed,Math.min(entry.site+1,11)):[]))
 for(const card of build){
  ask(orders.power,+(card.k>=36),cardWords(card))
  for(const words of [shapeWords,nameWords,seenWords])ask(words(seed,card))
 }
 for(const {needs,counts,does,size} of hand.flatMap(card=>card.parts))ask(orders.tell,needs,counts,does,size)
 // the page never works out odds for the old wheels
 if(rules<3||!build.length)return
 const at=roll(hand.length)
 ask(orders.odds,own,list);ask(sharesWords(entry,hand));ask(tiesWords(entry,hand,at))
 ask(worthWords(entry,hand,{shift:14}));ask(worthWords(entry,hand,{shift:12,room:2**20,now}))
 ask(orders.chart,own,moment,list,at)
 for(let k=0;k<8;k++)ask(orders.recipe,own,moment,list,0,roll(6),roll(6),roll(16),roll(2))
}
// Questions that need no run
function apart(roll){
 const word=()=>roll(WORD),some=(n,next)=>Array.from({length:n},next)
 for(const {words} of references)ask(words)
 for(let i=0;i<400;i++){
  const sizes=some(roll(4),()=>1+roll(i%5?31:WORD))
  ask(orders.draw,sizes.length,sizes,some(roll(7),word));ask(orders.seed,some(i%9?2:roll(4),word))
  ask(orders.desk,roll(5),some(3+roll(6),()=>roll(5)));ask(orders.vault,roll(6),some(roll(40),()=>roll(i%3?256:6)))
  if(i%8===0)ask(orders.card,d.base(),word(),roll(80))
  ask(orders.older,roll(40))
 }
}
// Rules that nobody dealt, from all that is allowed, which is found out by asking
function maker(roll){
 const none=[1,0,0,0],fits=(...part)=>ask(orders.cards,1,3,0,3,part,none,none,none).length>0,some=list=>list[roll(list.length)],upto=n=>Array.from({length:n},(_,i)=>i)
 const needs=upto(53).map(i=>2**i).filter(n=>fits(n,0,1,1)),counts=upto(99).filter(n=>fits(1,n,1,1)),sizes=[1,2,3,5,9,16,60,1000,2**20].filter(n=>fits(1,0,1,n))
 // all conditions of a rule have to hold at once, and the first one always does
 const part=does=>({needs:[1,1,some(needs),some(needs)+some(needs)][roll(4)],counts:roll(4)?0:some(counts),does:roll(3)?does:1+roll(does),size:some(sizes)})
 return {effects:upto(256).filter(n=>fits(1,0,n,1)),needs,some,upto,part,parts:does=>upto(1+roll(4)).map(()=>part(does))}
}
// Runs with made-up relics: each effect that is allowed, once and many times over, small and large
function crafted(roll){
 const {effects,needs,some,upto,parts}=maker(roll),blanks=[ask(orders.deal,1+roll(LAST),d.base()),ask(orders.sail,1+roll(LAST),d.base())].map(read)
 for(const does of [...effects,...effects]){
  const relics=upto(1+roll(5)).map(i=>({k:i+1+(roll(20)?0:roll(140)),rank:roll(4),face:i+1,parts:parts(does)}))
  // four numbers in a row are the rules of one floor
  const blank=some(blanks),house=blank.age&&roll(2)?upto(1+roll(4)).map(i=>({k:112+i,rank:0,face:0,parts:parts(does)})):[]
  const pack=write({...blank,house,seed:roll(WORD),stage:2,picks:1,build:[blank.offers[0],...relics.slice(1)],offers:relics.slice(0,1),entry:{...blank.entry,site:roll(11)}})
  for(const card of relics){
   for(const words of [shapeWords,seenWords])ask(words(roll(WORD),card))
   if(!roll(4))ask(nameWords(roll(WORD),card))
   // many conditions at once take a second each
   ask(orders.power,roll(2),cardWords({...card,parts:[{...card.parts[0],needs:some(needs)}]}))
   for(const {needs,counts,does,size} of card.parts)ask(orders.tell,needs,counts,does,size)
  }
  let run=ask(orders.take,0,0,255,0,pack,[])
  for(let moves=0;moves<6&&run.length;moves++){
   const act=(name,a=0,b=0,die=255,pick=0)=>ask(orders[name],a,b,die,pick,run,[])
   for(const name of ['story','next','report','cash'])act(name)
   for(const pick of upto(6))act('guess',roll(16),roll(2),255,pick)
   act('look',roll(16),roll(2),roll(256),roll(6))
   const after=[act('nudge',roll(2),1+roll(2)),...upto(6).map(pick=>act('spin',roll(16),roll(2),roll(3)?255:roll(256),pick))].filter(next=>next.length)
   run=after.length?some(after):[]
  }
 }
}
// Voyages with a valve, crates, a dealer and routes, move by move. Half of the routes are made up
function sailed(roll){
 const {effects,some,upto,part}=maker(roll),plain=d.base(),floors=effects.filter(n=>n>63),rule=(does,size,needs=1)=>({needs,counts:0,does,size})
 // pressure, a valve and a contract, then a dealer with two moves, then anything made for floors
 const lane=k=>[
  [rule(96,1+roll(3)),{...part(1),needs:2**44},rule(78,1+roll(6)),rule(99,1+roll(2))],
  [rule(73,1+roll(8)),rule(74+roll(3),1+roll(4)),rule(74+roll(3),1+roll(4)),rule(77,roll(4))],
  ...upto(roll(3)).map(()=>[part(some(floors)),part(some(floors))])
 ].map((parts,i)=>({k:k+i,rank:0,face:0,parts}))
 let run=[]
 for(let moves=0;moves<160;moves++){
  if(!run.length||read(run).play.phase>4)run=ask(orders.sail,1+roll(LAST),plain)
  const {seed,stage,offers,entry,play:{phase}}=read(run),act=(name,a=0,b=0,die=255,pick=0,cards=[])=>ask(orders[name],a,b,die,pick,run,cards)
  for(const name of ['story','report','sane'])act(name)
  if(moves%40===20)about(run,4,roll)
  if(offers.length)run=act('take',roll(offers.length))
  else if(stage===3){ask(orders.ideas,seed,entry.site+1);run=act('offer',0,0,255,0,roll(2)?ask(orders.routes,seed,entry.site+1):listWords([112,116].flatMap(lane)))}
  else if(phase>2)run=act('offer',0,0,255,0,roll(8)?ask(orders.pack,plain,0,0,run,ask(orders.routes,seed,Math.min(entry.site+1,11))):[0])
  else{
   const home=act('cash'),worth=words=>{const {play}=read(words);return play.phase>5?-1:play.now.bank+(play.phase>2?1e9:0)}
   const after=[...upto(4).map(i=>act('nudge',i%2,1+(i>>1))),...upto(12).map(i=>act('spin',roll(65536),roll(65536),roll(3)?255:roll(256),i%6))].filter(next=>next.length)
   run=home.length&&roll(3)?home:after.sort((a,b)=>worth(b)-worth(a))[roll(4)?0:roll(after.length)]??[]
  }
 }
}
// Cards for every place in the deck. A strength is worked out for each, which takes its time
function cards(roll){for(let i=0;i<120;i++)ask(orders[['card','cast','tries'][i%3]],d.base(),roll(WORD),roll(80))}
// The same question with a number off, missing or too many. The rules have to refuse it alike
function damage(words,roll){
 const at=roll(words.length),odd=[0,1,2,3,255,256,65536,LAST,WORD,WORD+1,2**40+1,MOST,-1,.5,NaN]
 return [words.with(at,odd[roll(odd.length)]),words.with(at,words[at]+1),words.slice(0,at),[...words,roll(9)]][roll(4)]
}
function talk({rules,seed}){
 const roll=dice(rules*1009+seed),questions=[],answers=[],met=new Set(),tally={}
 const during=act=>{
  listener=(words,said)=>{
   const key=words.join();if(met.has(key))return
   met.add(key);questions.push(words);answers.push(said)
   const count=tally[names[words[0]]??'unknown']??={asked:0,refused:0}
   count.asked++;count.refused+=!said.length
  }
  try{act()}finally{listener=null}
 }
 if(!rules)during(()=>(seed===1?apart:seed<4?crafted:seed<7?cards:sailed)(roll))
 else{
  during(()=>rules<3?older(seed,rules):tape(g,d,1+104729*seed,rules))
  const runs=questions.filter(words=>words[0]===orders.report).map(words=>[...words.slice(5)]),step=Math.ceil(runs.length/6)
  during(()=>runs.filter((_,i)=>i%step===0).forEach(run=>about(run,rules,roll)))
 }
 const usual=questions.length,step=Math.max(1,Math.floor(usual/500))
 during(()=>{for(let i=0;i<usual;i+=step)ask(damage([...questions[i]],roll))})
 return {tally,questions,answers,input:framed(questions),told:Float64Array.from(answers.flatMap(said=>[said.length,...said]))}
}
// The page keeps names and cards that it knows, so each talk starts in a page of its own
export const heard=one=>new Promise((resolve,reject)=>{
 const page=new Worker(new URL(import.meta.url),{workerData:{talk:one}})
 page.once('message',resolve);page.once('error',reject)
})
if(!isMainThread&&workerData?.talk)parentPort.postMessage(talk(workerData.talk))
