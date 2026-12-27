// Runs that an earlier release saved go on as they were: names, models, words, goals and payouts
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as g from './src/run.js'
import {known,offered} from './src/dealt.js'
import {dated} from './tapes.mjs'
import {former,renew} from './src/wire.js'
const {saves}=JSON.parse(readFileSync(new URL('fixtures/dealt3.json',import.meta.url))),phases=new Set
for(const {state,cards,goal,offered:names} of saves){
 const s=g.recover({state:structuredClone(state)}),what='run '+state.run[0]+' in '+state.phase
 assert.deepEqual({...JSON.parse(JSON.stringify(s)),run:dated(s.run)},state,what)
 assert.deepEqual(former(s.run),state.run,what)
 assert.deepEqual(g.recover({state:JSON.parse(JSON.stringify(s))}),s,what+' saved again')
 assert.deepEqual([...s.cards,...s.choices].map(id=>{const {name,model,rank,lines}=known(id);return {id,name,model,rank,text:lines.map(l=>l.text)}}),cards,what)
 assert.equal(g.targetFor(s),goal,what);assert.deepEqual(offered(s).map(id=>known(id).name),names,what)
 phases.add(s.phase+s.stage)
}
assert(phases.size>=8,'phases='+[...phases])
// every number of such a list keeps its place, whatever it is
for(const [build,offers] of [[0,3],[1,0],[2,2],[12,4]]){
 const head=2+14+18+18+14,words=Array.from({length:head+2+19*(build+offers)+11},(_,i)=>1000+i)
 words[head]=build;words[head+1+19*build]=offers
 assert.deepEqual(dated(renew(words)),words,build+' cards and '+offers+' offers')
 const long=renew(words),added=renew(words.map(()=>1)).flatMap((n,i)=>n?[]:[i])
 assert.deepEqual(former(long),words);assert.deepEqual(former(words),words);assert.equal(added.length,13)
 // a number that the release has no place for is never dropped
 for(const i of added){const more=long.with(i,1);assert.deepEqual(former(more),more,'word '+i)}
}
// the same run in both rulesets keeps its cards apart
const {state}=saves.find(({state})=>state.phase==='draft'),old=g.recover({state}),now=g.recover({state:{...structuredClone(state),rules:4}})
assert.equal(now.rules,4);assert.deepEqual(now.run,old.run)
for(const [i,id] of now.choices.entries()){
 const [mine,theirs]=[known(id),known(old.choices[i])]
 assert.notEqual(id,old.choices[i]);assert.deepEqual(mine.parts,theirs.parts);assert.notEqual(mine.name,theirs.name)
 assert.equal(typeof theirs.model,'string');assert(mine.model>=1000)
}
console.log('[legacy] saves='+saves.length+' phases='+[...phases].join())
