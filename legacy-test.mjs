// Runs that an earlier release saved go on as they were: names, models, words, goals and payouts
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as g from './src/run.js'
import {known,offered} from './src/dealt.js'
const {saves}=JSON.parse(readFileSync(new URL('fixtures/dealt3.json',import.meta.url))),phases=new Set
for(const {state,cards,goal,offered:names} of saves){
 const s=g.recover({state:structuredClone(state)}),what='run '+state.run[0]+' in '+state.phase
 assert.deepEqual(JSON.parse(JSON.stringify(s)),state,what)
 assert.deepEqual([...s.cards,...s.choices].map(id=>{const {name,model,rank,lines}=known(id);return {id,name,model,rank,text:lines.map(l=>l.text)}}),cards,what)
 assert.equal(g.targetFor(s),goal,what);assert.deepEqual(offered(s).map(id=>known(id).name),names,what)
 phases.add(s.phase+s.stage)
}
assert(phases.size>=8,'phases='+[...phases])
// the same run in both rulesets keeps its cards apart
const {state}=saves.find(({state})=>state.phase==='draft'),old=g.recover({state}),now=g.recover({state:{...structuredClone(state),rules:4}})
assert.equal(now.rules,4);assert.deepEqual(now.run,old.run)
for(const [i,id] of now.choices.entries()){
 const [mine,theirs]=[known(id),known(old.choices[i])]
 assert.notEqual(id,old.choices[i]);assert.deepEqual(mine.parts,theirs.parts);assert.notEqual(mine.name,theirs.name)
 assert.equal(typeof theirs.model,'string');assert(mine.model>=1000)
}
console.log('[legacy] saves='+saves.length+' phases='+[...phases].join())
