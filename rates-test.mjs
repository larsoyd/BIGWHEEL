import assert from 'node:assert/strict'
import {against,gaps} from './perf/flow/rates.mjs'
import {curve,shown} from './src/curve.js'
// A thing on its way across the screen and a lamp that comes up, seen by screens of every kind
const way=curve(900,[0,0,0],.6,.2),fade=curve(1,[0,0,0],.12,.3,true)
const at=(on,s)=>s<on.since?0:s>on.since+on.span?on.goal:shown(on,s)[0]
function trace(hz,change=all=>all,late=0){
 const gap=gaps(hz),frames=[];let share=0,s=-.02
 for(let i=0;s<1.2;i++){
  share+=(900-share)*(s<.2?0:.08)
  const all={'ball:0':{x:50+at(way,s-late),y:100,w:40,h:30,seen:1},'lamp:0':{x:500,y:300,w:20,h:20,seen:at(fade,s)},'words:0':{x:300,y:40,w:s<.4+late?99:191,h:22,seen:1}}
  frames.push({t:5000+1000*s,all:change(all,i,s,share)});s+=gap()/1000
 }
 return {zero:5000,frames}
}
const fine=trace(240),kinds=own=>[...new Set(against(fine,own).map(({name,kind})=>name+' '+kind))].sort()
const RATES=[24,30,60,75,90,120,144,165,180,'any','dropped']
for(const hz of RATES){
 assert.deepEqual(kinds(trace(hz)),[],hz+' Hz, the untouched one')
 // a start may wait for one frame, and not for more
 const longest=typeof hz==='number'?1/hz:hz==='any'?.063:.038
 assert.deepEqual(kinds(trace(hz,undefined,longest*.8)),[],hz+' Hz, one frame late');assert.deepEqual(kinds(trace(hz,undefined,longest*1.3+.02)),['ball:0 place'],hz+' Hz, too late')
 // what waits for a painted frame first may be late by one more, and by no more than that
 const slow=by=>against(fine,trace(hz,undefined,longest*by),1).map(f=>f.name+' '+f.kind)
 assert.deepEqual(slow(1.8),[],hz+' Hz, two frames late');assert.deepEqual(slow(2.3+.02/longest),['ball:0 place'],hz+' Hz, too late after a painted frame')
 // the browser starts what it moves itself a frame later, which counts for that thing alone
 const asked=(by,own)=>against(fine,trace(hz,undefined,longest*by),0,own).map(f=>f.name+' '+f.kind)
 assert.deepEqual(asked(1.8,['ball']),[],hz+' Hz, moved by the browser');assert.deepEqual(asked(2.3+.02/longest,['ball']),['ball:0 place'],hz+' Hz, too late for the browser');assert.deepEqual(asked(1.3+.02/longest,['lamp']),['ball:0 place'],hz+' Hz, another thing is late')
 // a share of the way for each frame gives another way at each rate
 const shared=(all,i,s,share)=>({...all,'ball:0':{...all['ball:0'],x:50+share}})
 if(hz!=='dropped')assert(against(trace(240,shared),trace(hz,shared)).some(f=>f.name==='ball:0'&&f.kind==='place'),hz+' Hz, a share for each frame')
 assert.deepEqual(kinds(trace(hz,({['lamp:0']:lamp,...all},i,s)=>s>.6?all:{...all,'lamp:0':lamp})),['lamp:0 missing'])
 assert.deepEqual(kinds(trace(hz,(all,i,s)=>s>.6&&s<.9?{...all,'ghost:0':{x:9,y:9,w:9,h:9,seen:1}}:all)),['ghost:0 extra'])
 assert.deepEqual(kinds(trace(hz,(all,i,s)=>({...all,'lamp:0':{...all['lamp:0'],seen:s>.8?.7:all['lamp:0'].seen}}))),['lamp:0 seen'])
 // at rest it has to lie in the very same place
 assert.deepEqual(kinds(trace(hz,(all,i,s)=>s>1?{...all,'ball:0':{...all['ball:0'],x:950.3}}:all)),['ball:0 place'])
}
// words may be other words, but not in another place
assert.deepEqual(kinds(trace(60,all=>({...all,'words:0':{...all['words:0'],w:250}}))),[]);assert.deepEqual(kinds(trace(60,all=>({...all,'words:0':{...all['words:0'],x:340}}))),['words:0 place'])
assert.throws(()=>against(fine,{zero:5000,frames:[]}),/no frames/)
console.log('[rates] ok')
