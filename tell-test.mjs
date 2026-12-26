// The words for every effect that seeds deal: nothing lost, mixed up or hard to read
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
globalThis.document={getElementById:()=>null}
const {ask,dealt,glyph,glyphOf,line,lines,legible,orders,readCards}=await bundled(`export * as dealt from './src/dealt.js'
 export {ask} from './src/engine.js'
 export {orders,readCards} from './src/wire.js'
 export {glyph,glyphOf} from './src/glyphs.js'
 export {line,lines,legible} from './src/words.js'`)
const effects=new Map()
const part=+(process.argv[2]??0)
for(let seed=1+part*20;seed<=20+part*20;seed++){
 const s=dealt.deal(seed*7919),cards=[...s.choices]
 dealt.take(s,cards[seed%cards.length])
 for(let rolled=0;rolled<4;rolled++)cards.push(...dealt.pack({...s,run:s.run},rolled,rolled).map(c=>dealt.file(seed*7919,c)))
 for(const id of cards)for(const p of dealt.known(id).parts)effects.set([p.needs,p.counts,p.does,p.size].join(),p)
}
// what newer runs invent, and the rules that a floor brings along
let invented=0
for(let i=0;i<110;i++){
 const seed=7+part*7919+i,words=ask(orders.cast,...dealt.base(),seed,i%12?i*7%72:100+i%7)
 if(!words.length)continue
 invented++
 for(const p of readCards([1,...words])[0].parts)effects.set([p.needs,p.counts,p.does,p.size].join(),p)
}
assert(invented>106,invented+' of 110 cards')
const opens=2**29,routes=[]
for(let i=0;i<8;i++)routes.push(...readCards(ask(orders.routes,400+part*100+i,1+(part*3+i*4)%11)).flatMap(c=>c.parts))
for(const p of routes)effects.set([p.needs,p.counts,p.does,p.size].join(),p)
for(const [does,most] of [[73,9],[74,4],[75,6],[76,9],[77,3],[78,6],[97,6]])for(let size=does===77?0:1;size<=most;size++)effects.set([opens,0,does,size].join(),{needs:opens,counts:0,does,size})
for(const does of [96,97,98,99,100,101,102,103])for(const k of [1,2,3,9,12,44,45,46,47,48,49,50,51,52])for(const size of [1,2])effects.set([2**k,0,does,size].join(),{needs:2**k,counts:0,does,size})
for(const does of [1,2,3,4])for(const counts of [27,28,29])effects.set([2**49+2,counts,does,3].join(),{needs:2**49+2,counts,does,size:3})
assert(effects.size>700,effects.size+' effects')
// how much one step of an effect is worth to a player
const steps={1:25,4:25,7:25,14:25,20:25,22:25,30:25,42:25,68:25,40:25,15:50,13:10,23:10,28:5,32:1,64:1,12:1,73:1,74:1,75:1,76:1,78:1,96:1,97:1,98:1,99:1,100:1,101:1,102:1,103:1},copies=[4,5,12,14]
const costs=new Set([20,21,22,23,24,25,26,27,28,29,30,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,100,101,102,103]),either=new Set([80,81,82])
const heard=new Map(),met=new Set()
for(const [key,p] of effects){
 const told=line(p);assert(told,'no words for '+key)
 const {sign,head,say}=told,icon=glyphOf(p.does),text=say.join(' '),where=key+' "'+head+'" "'+text+'"'
 assert(!/^Pressure (boost|weaken) /.test(head),where)
 assert(icon&&glyph(icon).includes('--x:')&&!glyph(icon).includes('-1'),where+' has no picture')
 assert(!/undefined|NaN|null|Target|\d5s\b|\d0s\b/.test(head+' '+text),where)
 assert(/^[A-Z{].*[^ .]\.$/.test(text)&&!/  | ,|,,|\.\./.test(text),where)
 assert(/^[A-Z{]/.test(head)&&head.length<=50&&text.length<=190,where)
 assert.equal(sign,costs.has(p.does)?-1:either.has(p.does)?0:1,where)
 // two effects that differ never get the same explanation
 assert(!heard.has(text),where+' also stands for '+heard.get(text));heard.set(text,key)
 if(steps[p.does]&&!copies.includes(p.counts))assert(text.replaceAll(',','').match(/\d+/g)?.includes(String(p.size*steps[p.does])),where)
 // a summary of an effect with two conditions never promises it for all spins of one kind
 const facts=[...Array(53).keys()].filter(i=>i&&i!==29&&Math.floor(p.needs/2**i)%2)
 if(facts.length>1)assert(/^Some |^(Heart|Diamond|Spade|Gold) matches| (boost|weaken)s? (some|heart|diamond|spade|gold matches)|^See the result/.test(head),where)
 met.add(p.does)
}
// what a floor brings along is said about that floor and the pack after it, never about all of them
const ofFloor=[[47,1,'The card that the next pack guarantees is one rarity higher.'],[48,1,'You need 20% fewer chips for a better next pack.'],[49,1,'The next pack has one card more to pick from.'],
 [51,1,'Epic and Legendary cards show up twice as often in the next pack.'],[64,15,'You need 15% more chips to clear this floor.'],[65,1,'This floor has one skull more on the wheel.'],[97,3,'This floor loads 3 crates into the hold as it opens.']]
for(const [does,size,want] of ofFloor)assert.equal(lines([{needs:opens,counts:0,does,size}],false,true)[0].text,want)
assert(routes.length>50,routes.length+' rules of floors')
for(const {text} of lines(routes,false,true))assert(!/every floor|\ba floor|packs?\b(?<!next pack)|{relic}/i.test(text),text)
// an open valve comes behind what else a rule asks for
assert.equal(line({needs:2**44+2**18,counts:27,does:4,size:2}).say[0],'When you match twice in a row with the valve open,')
// what a damaged save may hold is refused and never breaks the page
for(const [needs,counts,does,size] of [[0,0,1,2],[2**44,0,104,2],[2**52,30,1,2],[2,99,1,2],[2,0,60,1],[2**29,0,1,2],[2**29+2,0,5,1],[1,0,41,3],[2**17,0,43,2],[2,0,0,0],[2**44,0,41,3]])
 assert.equal(legible({needs,counts,does,size}),does>40&&does<44,[needs,counts,does,size].join())
assert(met.size>66,met.size+' kinds of effects')
if(process.env.SHOW)for(const [text] of [...heard].sort(()=>Math.random()-.5).slice(0,+process.env.SHOW))console.log(line(effects.get(heard.get(text))).head+'  |  '+text)
console.log('[tell] effects='+effects.size+' kinds='+met.size)
