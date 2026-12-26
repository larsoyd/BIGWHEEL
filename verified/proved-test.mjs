// What was proved and compared is what ships: every sum, every way into the modules and every answer
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {emitted,lift} from './emitted.mjs'
import {open} from './module.mjs'
import {sums} from './sources.mjs'
import {TALKS,digest,heard,references} from './talks.mjs'
import {TAPES,tape} from './flow/tapes.mjs'
import {ask,compiled,voice} from '../src/engine.js'
import {orders} from '../src/wire.js'

const again=', run: node verified/prove.mjs bazel build',proved=JSON.parse(readFileSync(new URL('proved.json',import.meta.url)))
const part=process.argv[2]
if(part!==undefined){
 const total={},own=TALKS.map((one,i)=>[one,proved.talks[i]]).filter((_,i)=>i%8===+part)
 assert.equal(TALKS.length,proved.talks.length)
 let asked=0
 for(const [one,{input,told,asked:times,...noted}] of own){
  const {questions,input:words,told:said}=await heard(one)
  assert.deepEqual(one,noted)
  assert.deepEqual([questions.length,digest(words)],[times,input],'other questions than the native program got'+again)
  assert.equal(digest(said),told,'the native program answered otherwise'+again)
  asked+=times
 }
 console.log('[proved] part='+part+' talks='+own.length+' asked='+asked)
}else{
 const now=sums()
 for(const name of Object.keys({...now,...proved.proofs}))assert.equal(now[name],proved.proofs[name],'the crate '+name+' is not as it was proved'+again)

 // Each module as a whole, then each way into it
 for(const [file,{sum,exports,...noted}] of Object.entries(proved.modules)){
  const bytes=Buffer.from((await import('../'+file)).default,'base64url'),{funcs,imports,memories,starts,others,exports:ways}=open(bytes)
  assert.equal(createHash('sha256').update(bytes).digest('hex'),sum,file+' is not the module that was compared'+again)
  assert.deepEqual({imports,memories,starts,others},noted)
  assert.deepEqual(Object.fromEntries(ways.map(({name,kind,index})=>[name,kind==='func'?funcs[index].takes+'->'+funcs[index].gives:kind])),exports)
  // the reader of the bytes and the engine agree on what is there
  const module=new WebAssembly.Module(bytes)
  assert.deepEqual(WebAssembly.Module.exports(module).map(({name,kind})=>[name,kind==='function'?'func':kind]).sort(),ways.map(({name,kind})=>[name,kind]).sort())
  assert.deepEqual([WebAssembly.Module.imports(module).length,imports.length,starts,others.length],[0,0,0,0],file+' takes something from outside')
 }
 assert.deepEqual(proved.modules['src/rules.js'].exports,{memory:'memory',ask:'->i32',room:'i32->i32',said:'->i32'})

 // The decisions that are proved down to their instructions are those of this module, and it calls them
 const page=Buffer.from((await import('../src/rules.js')).default,'base64url'),{codes}=open(page)
 assert.equal(emitted(page,proved.decisions),readFileSync(new URL('gate/proofs/Emitted.antt',import.meta.url),'utf8'),'the proofs are about other functions than the module has, run: node verified/wasm.mjs')
 for(const [name,at] of Object.entries(proved.decisions)){
  const call=Buffer.from([0x10,at%128+128,at>>7,0].map((b,i)=>i===2?b+128:b).slice(0,3))
  assert(codes.some(code=>Buffer.from(code).includes(call)),'nothing calls '+name)
 }
 // the lifter knows these instructions and refuses all others
 const known=Array.from({length:256},(_,code)=>code).filter(code=>{try{lift(Uint8Array.of(0,code,1,1,1))}catch(error){return error.message!=='An unknown instruction 0x'+code.toString(16)}return true})
 assert.deepEqual(known,[0x02,0x0b,0x0d,0x0f,0x1b,0x20,0x21,0x41,0x42,0x50,0x51,0x52,0x54,0x5a,0x72,0x7c,0x7d,0x82,0x86,0x88])

 // The clock was asked all of its tapes, whose answers have a test of their own
 assert.deepEqual([proved.clock.tapes,proved.clock.asked],[TAPES,Array.from({length:TAPES},(_,seed)=>tape(seed).questions.length).reduce((a,b)=>a+b)],'other tapes than the native clock got'+again)

 // The interface has a version, and each question is on the list by one number
 assert(references.length>5)
 for(const {words,said} of references)assert.deepEqual(ask(words),said)
 assert.deepEqual(ask(orders.version),[1])
 assert.equal(new Set(Object.values(orders)).size,Object.keys(orders).length)
 assert.deepEqual(Object.keys(orders).filter(name=>!(proved.questioned[name]?.asked>proved.questioned[name]?.refused)),[],'questions that the native program never answered, ask them in verified/talks.mjs'+again)
 for(let what=0;what<300;what++)if(!Object.values(orders).includes(what))assert.deepEqual(ask(what,...Array(400).fill(1)),[],'an answer to the unknown question '+what)

 // Room for the words: in place, empty and in line with the numbers, also once the memory has grown
 const instance=new WebAssembly.Instance(compiled()),{memory,room,said}=instance.exports,say=voice(instance)
 for(const n of [0,1,7,1000,1e6]){
  const at=room(n)
  assert(at%8===0&&at>0&&at+8*n<=memory.buffer.byteLength)
  assert(new Float64Array(memory.buffer,at,n).every(x=>x===0))
 }
 assert.deepEqual(say([]),[])
 const fresh=new WebAssembly.Instance(compiled()),deal=[orders.deal,9,...ask(orders.base)],view=new Float64Array(fresh.exports.memory.buffer)
 assert.deepEqual(voice(fresh)(deal),ask(deal))
 assert.equal(view.length,0,'the memory did not grow in the middle of a question')
 assert(said()%8===0)
 assert.throws(()=>new WebAssembly.Instance(compiled()).exports.room(2**29),WebAssembly.RuntimeError)
 // a number of the page is a word up to 2^53, and nothing else gets through
 const far=2**52+2**33+1
 assert.deepEqual(ask(orders.desk,0,0,5,far),[far+1,far+1,far+1],'a large number was cut short on its way')
 for(const n of [2**53,2**64,-1,.5,NaN,Infinity,-Infinity])assert.deepEqual(ask(orders.seed,n,1),[])

 // Page and worker hear the rules through the same voice. The other two run the modeler
 const src=new URL('../src/',import.meta.url),makers=readdirSync(src).flatMap(name=>name.endsWith('.js')?(readFileSync(new URL(name,src),'utf8').match(/(?:voice\()?new WebAssembly\.Instance/g)??[]).map(call=>[name,call.startsWith('voice(')]):[])
 assert.deepEqual(makers,[['engine.js',true],['flow.js',true],['foundry.js',false],['modeler.js',false],['solver.js',true]])
 console.log('[proved] crates='+Object.keys(now).length+' modules='+Object.keys(proved.modules).length+' decisions='+Object.keys(proved.decisions).length+' references='+references.length)
}
