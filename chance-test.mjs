// Which number a random word stands for, in which order words are drawn, and who may draw them
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {ask} from './src/engine.js'
import {move,orders} from './src/wire.js'
import {chance,fortune,fraction} from './src/chance.js'
import {deal,sheet} from './src/dealt.js'
import * as g from './src/run.js'
import {aboard,relic,rule} from './perf/staged.mjs'

const WORDS=2**32,LAST=WORDS-1,copy=s=>JSON.parse(JSON.stringify(s))
let tape=[]
crypto.getRandomValues=list=>{
 assert(list instanceof Uint32Array&&tape.length>=list.length,'a word that nobody has to draw')
 list.set(tape.splice(0,list.length))
 return list
}
Math.random=()=>{throw Error('what counts was drawn from the numbers for show')}
// what comes of an action that has to take exactly these words
function drawn(words,act){
 tape=[...words]
 const said=act()
 assert.deepEqual(tape,[],'words that were not used')
 return said
}

const tally={words:0,passed:0,spins:0,looks:0,suits:0}
for(const n of [...Array.from({length:31},(_,i)=>i+1),256]){
 const rounds=Math.floor(WORDS/n)
 for(const round of [0,1,rounds>>1,rounds-1])for(let k=0;k<n;k++){
  assert.equal(drawn([round*n+k],()=>chance(n)),k,'word '+(round*n+k)+' for one of '+n)
  tally.words++
 }
 // the words after the last full round would favour the small numbers
 for(let word=rounds*n;word<WORDS;word++){
  assert.equal(drawn([word,word,n+n-1],()=>chance(n)),n-1,'word '+word+' stands for none of '+n)
  tally.passed++
 }
}
assert.equal(tally.passed,Array.from({length:31},(_,i)=>WORDS%(i+1)).reduce((a,b)=>a+b))

// three numbers at once take the same words as three one after the other
assert.deepEqual(ask(orders.draw,3,3,31,256,LAST,5,LAST,40,LAST),[2,9,255])
assert.deepEqual(drawn([LAST,5,LAST,40,LAST],()=>[3,31,256].map(chance)),[2,9,255])
for(const words of [[],[1],[1,0,5],[2,3,5],[1,3],[1,3,LAST],[1,16,WORDS],[1,16,-1],[1,16,.5],[1,16,NaN],[-1,3,5],[9e15,3,5],[2**32+1,3,5],[2**32,3,5]])assert.deepEqual(ask(orders.draw,...words),[],'no number from '+words)

for(const [a,b,seed] of [[0,0,1],[0,2**14-1,1],[0,2**14,2],[0,LAST,2**18],[1,0,2**18+1],[LAST,LAST,2**50],[0,13*2**14,14]]){
 assert.equal(drawn([a,b],fortune),seed)
 assert.equal(drawn([a,b],fraction)*2**53,a*2**21+Math.floor(b/2**11))
}
for(const words of [[],[1],[1,2,3],[WORDS,0],[0,WORDS],[-1,0],[.5,0]])assert.deepEqual(ask(orders.seed,...words),[])

// a source that is stuck stops the spin, and the run stays as it was
const uneven=()=>{for(let seed=1;;seed++){const s=deal(seed,0,0);g.pick(s,s.choices[0]);if(WORDS%sheet(s).parts&&!sheet(s).veiled)return s}}
const stuck=uneven(),before=copy(stuck)
tape=Array(400).fill(LAST)
assert.throws(()=>g.launch(stuck),/No fair number/)
assert.equal(tape.length,400-64,'it gives up after 64 words')
assert.deepEqual(copy(stuck),before)
crypto.getRandomValues=(real=>list=>{if(tape===null)throw Error('no source');return real(list)})(crypto.getRandomValues)
tape=null
assert.throws(()=>g.launch(stuck),/no source/);assert.deepEqual(copy(stuck),before)

// the order of the draws: a wedge and the die in older runs, two wedges and the die in dealt ones
for(let i=0;i<64;i++){
 const words=[i*67108864+i,i*50331653+7,i*16777259+99],old=g.newRun(),s=aboard(i+1,2+i%4,[relic(3,i%2?rule(46,1,1):rule(6))])
 assert.deepEqual(copy(drawn(words.slice(0,2),()=>g.launch(old))),copy(g.resolveSpin(old,words[0]%16,false,words[1]%256)))
 const {parts,veiled,suits}=sheet(s),open=[0,1,2].filter(j=>suits[j].open)
 s.boost=open[i%open.length];tally.suits|=1<<s.boost
 const order={a:words[0]%parts,b:words[1]%parts,die:words[2]%256,pick:s.boost}
 assert.deepEqual(drawn(words,()=>(veiled?g.glimpse:g.launch)(s)).run,move(veiled?'look':'spin',s.run,order))
 tally[veiled?'looks':'spins']++
}
assert(tally.looks>9&&tally.spins>9&&tally.suits===7)
const cleared=()=>({...g.newRun(),phase:'clear',bank:500,left:2,turn:3,idx:1,spins:3})
const [one,again,other]=[[5,6],[5,6],[2**31,6]].map(words=>{const s=cleared();drawn(words,()=>g.draft(s));return s.choices})
assert.deepEqual(one,again);assert.notDeepEqual(one,other)

// only one module asks the system for randomness, and only what is for show asks for the other kind
const users=what=>readdirSync('src').filter(name=>name.endsWith('.js')&&!['rules.js','forge.js'].includes(name)&&what.test(readFileSync('src/'+name,'utf8').replace(/^\s*\/\/.*$/gm,''))).sort()
assert.deepEqual(users(/getRandomValues|randomUUID/),['chance.js'])
assert.deepEqual(users(/chance\.js/),['main.js','run.js'])
assert.deepEqual(users(/Math\.random/),['audio.js','fx.js','visualRandom.js'])
console.log('Fair draws passed',tally)
