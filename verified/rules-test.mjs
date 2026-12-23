import assert from 'node:assert/strict'
import {mark} from '../src/rules.js'
import {ask} from '../src/engine.js'
import {entryWords,fields,listWords,orders,read,report,write} from '../src/wire.js'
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
// A first spin that lands twice is solved for every wheel but one of 31 parts, which has too many ways
const sure=[{k:100,rank:0,face:72,parts:[{needs:2**29,counts:0,does:39,size:1},{needs:1,counts:0,does:1,size:900},{needs:2**29,counts:0,does:33,size:4}]}]
const printed=[3,4,5,6,7,8,9,30,40],wheels=new Map()
for(let set=1;set<2**9;set++){
 const loads=printed.filter((_,i)=>set>>i&1).map((fact,i)=>({k:i,rank:0,face:i,parts:[{needs:2**fact,counts:0,does:44,size:1}]}))
 for(const extra of [[],[{k:50,rank:0,face:50,parts:[{needs:2**6+2**7,counts:0,does:44,size:1}]}]]){
  const build=[...sure,...loads,...extra],{odds}=report(write({...run,build})),parts=odds.reduce((a,b)=>a+b)
  wheels.set(parts===16&&loads.length?32:parts,build)
 }
}
const solved=[]
for(const [parts,build] of wheels){
 const said=ask(orders.odds,entryWords(run.entry),listWords(build))
 assert.deepEqual(said,parts===31?[]:[1000000],'a sure win on a wheel of '+parts+' parts')
 solved.push(parts)
}
assert([30,32].every(n=>solved.includes(n))&&solved.length>9,'wheels '+solved.sort((a,b)=>a-b))
console.log('[rules] wheels='+solved.length+' sources='+mark+' words='+good.length+' refused='+refused+' names='+Object.values(fields).flat().length)
