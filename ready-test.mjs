import assert from 'node:assert/strict'
import {ahead} from './src/ready.js'

let turns=0,now=0
const clock=()=>now,turn=async()=>{turns++}
const work=(ms,log,id)=>()=>{now+=ms;log.push(id)}

// Short pieces share a turn, a long one ends it
let log=[]
let out=await ahead([1,1,1,1,9,1].map((ms,i)=>work(ms,log,i)),{turn,clock,slice:3})
assert.deepEqual(log,[0,1,2,3,4,5])
assert.equal(out.made,6)
assert.equal(turns,3)

// A hundred short pieces must not need a hundred turns of a busy page
turns=0;log=[]
await ahead(Array.from({length:120},(_,i)=>work(.5,log,i)),{turn,clock,slice:3})
assert.equal(log.length,120)
assert.ok(turns<=20,'turns='+turns)

// Later pieces wait for a shader that links in the background
log=[]
await ahead([()=>new Promise(done=>setTimeout(()=>{log.push('linked');done()},5)),()=>{log.push('drawn')}],{turn,clock})
assert.deepEqual(log,['linked','drawn'])

// One failed piece is reported and stops nothing
const warn=console.warn,said=[];console.warn=text=>said.push(text)
log=[]
out=await ahead([()=>{throw Error('no context')},()=>Promise.reject(Error('no picture')),work(1,log,'last')],{turn,clock})
console.warn=warn
assert.deepEqual(log,['last'])
assert.deepEqual(out,{made:1,failed:['no context','no picture']})
assert.deepEqual(said,['[ready] made=1 failed=2 first="no context"'])

// Pieces come from a generator, so a later one can depend on what an earlier one made
log=[]
await ahead((function*(){let n;yield ()=>{n=3};for(let i=0;i<n;i++)yield work(1,log,i)})(),{turn,clock})
assert.deepEqual(log,[0,1,2])
console.log('[ready] ok')
