import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {TAPES,desk,dice,digest,mark,pack,plan,tape} from './flow/tapes.mjs'
import {flows,mark as sources} from './sources.mjs'
assert.equal(mark,sources(flows),'src/timing.js is older than its sources, run: node verified/wasm.mjs timing')
// answers.json holds what the proved program said, so this needs no proof tools
const recorded=JSON.parse(readFileSync(new URL('flow/answers.json',import.meta.url)))
assert.equal(recorded.length,TAPES)
const kinds=new Map()
for(const [seed,want] of recorded.entries()){
 const {questions,answers}=tape(seed)
 for(const [i,[kind]] of questions.entries()){const [yes,no]=kinds.get(kind)??[0,0];kinds.set(kind,answers[i].length?[yes+1,no]:[yes,no+1])}
 assert.deepEqual([digest(pack(questions)),digest(pack(answers))],want,'tape '+seed+' no longer follows the proved timelines')
}
for(const kind of [1,2,3,4,5,6,7,8,9,10,11,12,13,14])assert.ok(kinds.get(kind)[0]>100,'question '+kind+' was hardly asked')
for(const kind of [2,3,4,6,9,11,12,13,14])assert.ok(kinds.get(kind)[1]>4,'no wrong question '+kind+' was asked')
// The clock of any screen gives the same cues, and so do frames that are lost
const say=desk(),RATES=[24,30,60,75,90,120,144,165,180,240]
const watch=(play,cues,times)=>{const seen=[];for(const now of times){const [,,,,,,,...came]=[...play=say([4,0,now,...play.slice(0,7),...cues])];seen.push(...came)}return {seen,play:play.slice(0,7)}}
let frames=0
for(let seed=0;seed<40;seed++){
 const roll=dice(seed+500),[end,...starts]=say([2,...plan(roll,4)]),cues=starts.sort((a,b)=>a-b).flatMap(at=>[at,roll(2)]),fresh=say([3,end,0,...cues])
 const last=end+1000000,once=watch(fresh,cues,[last])
 assert.deepEqual(once.seen,starts.map((_,i)=>i),'one look shows every cue')
 for(const hz of [...RATES,0]){
  const times=[]
  for(let i=1,t=0;t<last;i++)times.push(t=Math.min(last,hz?Math.round(i*1e6/hz):t+1+roll(90000)))
  frames+=times.length
  assert.deepEqual(watch(fresh,cues,times.filter((_,i)=>i===times.length-1||roll(9))),once,'seed '+seed+' at '+hz+' Hz')
 }
}
// Each cue is met at its own moment between the frames, the same one at every rate
let met=0
for(let seed=0;seed<40;seed++){
 const roll=dice(seed+900),[end,...starts]=say([2,...plan(roll,4)]),sorted=starts.sort((a,b)=>a-b),begun=roll(5000000),cues=sorted.flatMap(at=>[at,roll(2)])
 for(const hz of [...RATES,0]){
  let play=say([3,end,begun,...cues]),now=begun
  const seen=[]
  for(let i=1;!play[6];i++){
   now=hz?begun+Math.round(i*1e6/hz):now+1+roll(90000)
   for(let due;([due=Infinity]=say([12,...play,...cues]),due<=now);){
    const [...next]=say([4,0,due,...play,...cues]);play=next.slice(0,7);for(const i of next.slice(7))seen.push([i,due-begun]);met++
   }
   if(!play[6])play=say([4,0,now,...play,...cues]).slice(0,7)
  }
  assert.deepEqual(seen,sorted.map((at,i)=>[i,at]),'seed '+seed+' at '+hz+' Hz')
 }
}
console.log('The timelines follow the proved ones in '+[...kinds.values()].flat().reduce((a,b)=>a+b)+' answers, and '+frames+' frames change no cue. '+met+' moments were met on time.')
