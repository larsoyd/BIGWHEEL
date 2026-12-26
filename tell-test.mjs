// The words for every effect that seeds deal: nothing lost, mixed up or hard to read
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
globalThis.document={getElementById:()=>null}
const {dealt,line,legible}=await bundled(`export * as dealt from './src/dealt.js'
 export {line,legible} from './src/words.js'`)
const effects=new Map()
const part=+(process.argv[2]??0)
for(let seed=1+part*40;seed<=40+part*40;seed++){
 const s=dealt.deal(seed*7919),cards=[...s.choices]
 dealt.take(s,cards[seed%cards.length])
 for(let rolled=0;rolled<4;rolled++)cards.push(...dealt.pack({...s,run:s.run},rolled,rolled).map(c=>dealt.file(seed*7919,c)))
 for(const id of cards)for(const p of dealt.known(id).parts)effects.set([p.needs,p.counts,p.does,p.size].join(),p)
}
assert(effects.size>700,effects.size+' effects')
// how much one step of an effect is worth to a player
const steps={1:25,4:25,7:25,14:25,20:25,22:25,30:25,42:25,68:25,40:25,15:50,13:10,23:10,28:5,32:1,64:1,12:1},copies=[4,5,12,14]
const costs=new Set([20,21,22,23,24,25,26,27,28,29,30,64,65,66,67,68,69,70,71,72]),either=new Set([80,81,82])
const heard=new Map(),met=new Set()
for(const [key,p] of effects){
 const told=line(p);assert(told,'no words for '+key)
 const {sign,head,say}=told,text=say.join(' '),where=key+' "'+head+'" "'+text+'"'
 assert(!/undefined|NaN|null|Target|\d5s\b|\d0s\b/.test(head+' '+text),where)
 assert(/^[A-Z{].*[^ .]\.$/.test(text)&&!/  | ,|,,|\.\./.test(text),where)
 assert(/^[A-Z{]/.test(head)&&head.length<=50&&text.length<=190,where)
 assert.equal(sign,costs.has(p.does)?-1:either.has(p.does)?0:1,where)
 // two effects that differ never get the same explanation
 assert(!heard.has(text),where+' also stands for '+heard.get(text));heard.set(text,key)
 if(steps[p.does]&&!copies.includes(p.counts))assert(text.replaceAll(',','').match(/\d+/g)?.includes(String(p.size*steps[p.does])),where)
 // a summary of an effect with two conditions never promises it for all spins of one kind
 const facts=[...Array(45).keys()].filter(i=>i&&i!==29&&Math.floor(p.needs/2**i)%2)
 if(facts.length>1)assert(/^Some |^(Heart|Diamond|Spade|Gold) matches| (boost|weaken) (some|heart|diamond|spade|gold matches)|^See the result/.test(head),where)
 met.add(p.does)
}
// what a damaged save may hold is refused and never breaks the page
for(const [needs,counts,does,size] of [[0,0,1,2],[2**44,0,1,2],[2,99,1,2],[2,0,99,1],[2**29,0,1,2],[2**29+2,0,5,1],[1,0,41,3],[2**17,0,43,2],[2,0,0,0]])
 assert.equal(legible({needs,counts,does,size}),does>40&&does<44,[needs,counts,does,size].join())
assert(met.size>40,met.size+' kinds of effects')
console.log('[tell] effects='+effects.size+' kinds='+met.size)
