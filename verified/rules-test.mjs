import assert from 'node:assert/strict'
import {mark} from '../src/rules.js'
import {ask} from '../src/engine.js'
import {fields,read,write} from '../src/wire.js'
import {mark as sources} from './sources.mjs'
assert.equal(mark,sources(),'src/rules.js is older than the rules, run: node verified/wasm.mjs')

// What is written reads back the same, and a number out of its range is refused
const base=ask(0),words=ask(1,77,base),run=read(words)
assert.equal(base.length,2)
assert.deepEqual(write(run),words)
run.build=[run.offers[1]];run.offers=[];run.stage=1
const good=write(run)
assert.deepEqual(ask(20,0,0,255,0,good),good)
let refused=0
for(let at=0;at<good.length;at++){
 for(const wrong of [2**53-1,NaN]){
  const bad=[...good];bad[at]=wrong
  const said=ask(20,0,0,255,0,bad)
  if(!said.length)refused++
  else assert.deepEqual(said,bad.map(n=>n||0),'number '+at+' changed on its way')
 }
}
assert(refused>good.length*.9)
assert.deepEqual(ask(20,0,0,255,0,good.slice(0,-1)),[],'a run cut short')
assert.deepEqual(ask(99),[])
console.log('[rules] sources='+mark+' words='+good.length+' refused='+refused+' names='+Object.values(fields).flat().length)
