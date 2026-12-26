// What a player hears has to be what the wheel shows, wedge by wedge
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
Object.assign(globalThis,{document:{getElementById:()=>null},location:{protocol:'file:'},ResizeObserver:class{}})
const {aboard,relic,rule,canNudge,dealtRelic,dialOf,earned,floorOf,foretold,launch,markAt,newRun,nums,onWheel,practiceRun,refusal,resolveSpin,rim,skulls,stopped,symbol}=await bundled(`
 export * from './src/spoken.js'
 export * from './src/run.js'
 export {onWheel} from './src/hud.js'
 export {dialOf} from './src/dial.js'
 export {markAt} from './src/blacktide.js'
 export {practiceRun} from './src/session.js'
 export {aboard,dealtRelic,relic,rule} from './perf/staged.mjs'`)
const some=(seed,n)=>[3,8,12,20,30,36,40,55,60,64,70].slice(0,n).map(k=>dealtRelic(seed,k))
const kinds=['hearts','diamonds','spades','gold'],loads={'a chest':'cache','a cannon':'cannon','a cutlass':'saber'}
const met=new Set
// Reads the words back and holds each of them against the dial that is drawn
function heard(s){
 const drawn=onWheel(s,null,false),dial=dialOf(s),list=rim(s,drawn)
 assert.equal(list.length,16)
 for(const [k,text] of list.entries()){
  const i=(s.idx+k)%16
  assert.equal(text[0],text[0].toUpperCase())
  if(drawn.includes(i)){assert.equal(text,'Skull');met.add('skull');continue}
  const [,n,suits,,load,odds]=/^([\d,]+) ([a-z, ]+?)( with (a \w+))?(, never comes up|, twice as likely)?$/.exec(text)??assert.fail(text)
  assert.equal(+n.replaceAll(',',''),(dial?.values??nums)[i],text)
  const own=[symbol(i),...(dial?.tokens?.[i]??[]).filter(token=>token<4)].map(token=>kinds[token])
  assert.deepEqual(suits.split(/, | and /).sort(),[...new Set(own)].sort(),text)
  const mark=(dial?.tokens?.[i]??[]).filter(token=>token>3).map(token=>['cache','cannon','saber'][token-4])[0]??markAt(dial,i)??undefined
  assert.equal(load&&loads[load],mark||undefined,text)
  assert.equal(odds,[', never comes up',undefined,', twice as likely'][dial?.weight?.[i]??1],text)
  if(own.length>1)met.add('two suits');if(load)met.add(load);if(odds)met.add(odds)
 }
 return list
}
for(let floor=1;floor<12;floor++)for(let n=1;n<6;n++){
 const s=aboard(14+n,floor,some(14+n,n));heard(s)
 for(const w of [0,5,11]){const next=launch(s,n=>n===256?255:w%n);if(next.phase==='ready')heard(next)}
}
for(let floor=0;floor<6;floor++)heard(practiceRun(floor))
let old=newRun();heard(old);for(const i of [3,9])heard(old=resolveSpin(old,i))
for(const part of ['skull','a chest','a cannon','a cutlass'])assert(met.has(part),part+' never came up')
// The first word is the wedge under the pointer, and the next ones lie clockwise from it
assert.equal(heard({...newRun(),idx:3})[0],'75 spades');assert.equal(heard({...newRun(),idx:3})[1],'125 hearts');assert.equal(heard(newRun())[0],'500 gold')
// The end of a spin, what it brought and what is left
{
 const s=resolveSpin(newRun(),3)
 assert.equal(stopped(s),'The wheel stops at 75 spades.');assert.equal(earned(s,75),'75 chips. 75 of 500. 4 spins and 1 nudge left.')
 assert.equal(earned({...s,left:1,nudges:0},-1250),'1,250 chips lost. 75 of 500. 1 spin and no nudges left.')
 assert.match(earned({...s,bank:500},1),/ You can leave the floor now\.$/);assert(!/leave/.test(earned({...s,bank:499},1)))
 assert.equal(earned({...s,left:0,phase:'chance'},75),'75 chips. 75 of 500. No spins and 1 nudge left. Only a nudge can still reach the target.')
 assert.equal(earned({...s,left:0,phase:'clear',bank:700},75),'75 chips. 700 of 500.')
 const skull={...s,prev:{...s.prev,skull:true}}
 assert.equal(stopped({...skull,phase:'escape'}),'The wheel stops at a skull. A nudge can still escape it.');assert.equal(stopped({...skull,phase:'lost'}),'The wheel stops at a skull. The run is over.')
 assert.equal(stopped({...skull,phase:'lost',lives:1}),'The wheel stops at a skull. The floor is over.');assert.match(stopped({...s,prev:{...s.prev,spared:true}}),/ A relic takes the skull\.$/)
 assert.equal(floorOf(newRun()),'Floor 1 of 6. 500 chips in 5 spins.')
 assert.match(floorOf(aboard(15,9,some(15,2))),/^[A-Z][^,]+, floor 4 of 6\. [\d,]+ chips in \d spins\.$/)
}
// What a relic sees ahead
{const s=newRun(),[trap]=skulls({...s,floor:3});assert.equal(foretold({...s,fate:3}),'The next stop is 75 spades.');assert(trap>=0);assert.equal(foretold({...s,floor:3,fate:trap}),'The next stop is a skull.')}
// Why something is not taken
{
 const s=resolveSpin(newRun(),3)
 assert.equal(refusal(s,7),'Reach 500 chips first');assert.equal(refusal(newRun(),2),'Spin before you nudge');assert.equal(refusal({...s,nudges:0},3),'No nudges left');assert(canNudge(s));assert.equal(refusal(s,19),'No way to that side')
 // the valve says what it lacks
 {
  let k=4
  const vents=(...parts)=>aboard(31,2,[relic(k++,...parts)]),fills=rule(96,2,1),pays=rule(1,3,2**44)
  assert.equal(refusal(vents(rule(34)),21),'Nothing here builds up pressure');assert.equal(refusal(vents(fills),21),'Nothing you have uses the valve')
  const s=vents(fills,pays);assert.equal(refusal(s,21),'No pressure yet');assert.equal(refusal({...s,phase:'escape'},21),'Nudge first')
 }
 assert.equal(refusal(s,5),'Diamonds rest on this spin');assert.equal(refusal({...s,phase:'escape'},4),'Nudge first')
}
console.log('[spoken] ok met='+[...met].join())
