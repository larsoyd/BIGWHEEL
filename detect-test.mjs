import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {drift,faults} from './perf/flow/detect.mjs'
import {planted} from './perf/flow/planted.mjs'
import {gaps} from './perf/flow/rates.mjs'
import {curve,shown} from './src/curve.js'
// A thing goes across the screen by the curves of the game, with each kind of fault in its way
const way=curve(900,[0,0,0],.6,.2),push=curve(300,[0,0,0],.4,.2,true),wide=1000,high=600
const steady=hz=>Array.from({length:Math.round(hz*1.2)},(_,i)=>i/hz)
function uneven(kind){
 const gap=gaps(kind),list=[]
 for(let s=0;s<1.2;s+=gap()/1000)list.push(s)
 return list
}
const clean=(hz,change=(all,i)=>all,times=steady(hz))=>({hz,frames:times.map((s,i)=>{
 const x=s<.2?0:s>.8?900:shown(way,s)[0],y=s<.2?0:s>.6?300:shown(push,s)[0],fade=curve(1,[0,0,0],.12,.3,true)
 return {t:1000*s,wide,high,all:change({ball:{x:50+x,y:100+y,w:40,h:40,seen:1,layer:'6/2'},lamp:{x:500,y:300,w:20,h:20,seen:s<.3?0:s>.42?1:shown(fade,s)[0],layer:'2'}},i,s)}
})})
const kinds=trace=>[...new Set(faults(trace).map(f=>f.kind))].sort().join()
const plants={
 flash:(all,i,m)=>i===m?{...all,ball:{...all.ball,seen:0}}:all,
 vanish:(all,i,m)=>i>=m?{lamp:all.lamp}:all,
 teleport:(all,i,m,hz=60)=>i>=m?{...all,ball:{...all.ball,x:all.ball.x+Math.max(45,3000/hz)}}:all,
 reset:(all,i,m)=>i===m?{...all,ball:{...all.ball,x:50,y:100}}:all,
 layer:(all,i,m)=>i===m?{...all,ball:{...all.ball,layer:'1'}}:all,
 size:(all,i,m)=>i>=m?{...all,ball:{...all.ball,w:70}}:all
}
for(const hz of [24,30,60,75,90,120,144,165,180,240]){
 assert.deepEqual(faults(clean(hz)),[],hz+' Hz, the untouched one')
 const m=Math.round(.45*hz)
 for(const [kind,plant] of Object.entries(plants)){const told=kinds(clean(hz,(all,i)=>plant(all,i,m,hz)));assert(told.split(',').includes(kind),hz+' Hz '+kind+' passes as '+told)}
 // it stands still for a while and then goes on where it would have been, or from where it stood
 const line=clean(hz).frames,hold=Math.max(2,Math.round(.05*hz))
 for(const late of [false,true]){
  const stalled=line.map((f,i)=>({...f,all:i<m?f.all:i<m+hold?line[m].all:late?line[i-hold].all:f.all}))
  assert(kinds({...clean(hz),frames:stalled}).split(',').includes('stall'),hz+' Hz stall '+late+' '+kinds({...clean(hz),frames:stalled}))
 }
 // it turns round in no time at all
 const turned=line.map((f,i)=>{const x=i<=m?f.all.ball.x:2*line[m].all.ball.x-f.all.ball.x;return {...f,all:{...f.all,ball:{...f.all.ball,x}}}})
 assert(kinds({...clean(hz),frames:turned}).split(',').includes('speed'),hz+' Hz speed '+kinds({...clean(hz),frames:turned}))
}
// frames that come unevenly or fail to come are no fault of the movement, and hide none
for(const kind of ['any','dropped']){
 const times=uneven(kind),m=times.findIndex(s=>s>.45)
 assert.deepEqual(faults(clean(kind,undefined,times)),[],kind)
 for(const [fault,plant] of Object.entries(plants)){const told=kinds(clean(kind,(all,i)=>plant(all,i,m,16),times));assert(told.split(',').includes(fault),kind+' '+fault+' passes as '+told)}
}
// what nobody sees may be put anywhere, and is followed from where it comes up
const hidden=until=>clean(60,(all,i)=>({...all,crate:{x:i<until?600:80,y:50,w:40,h:40,seen:i<30?0:1,layer:''}})),quiet=[{name:'crate',kind:'pop'}]
assert.deepEqual(faults(hidden(30),quiet),[]);assert.equal(kinds(hidden(36)),'pop,teleport')
// one that leaves the screen, or comes from outside, needs no fade
assert.deepEqual(faults(clean(60,(all,i)=>i<30?{...all,out:{x:-80,y:50,w:40,h:40,seen:1,layer:''}}:all)),[])
assert.deepEqual(kinds(clean(60,(all,i)=>i<30?{...all,out:{x:80,y:50,w:40,h:40,seen:1,layer:''}}:all)),'vanish')
// what is meant to be cut says so, for its own thing and time and nothing else
const cut=clean(60,(all,i)=>plants.teleport(all,i,27))
assert.deepEqual(faults(cut,[{name:'ball',kind:'teleport',after:.4,until:.5}]),[])
for(const other of [{name:'lamp',kind:'teleport',after:.4,until:.5},{name:'ball',kind:'vanish',after:.4,until:.5},{name:'ball',kind:'teleport',after:.5,until:.7}])assert.equal(kinds(cut).includes('teleport')&&faults(cut,[other]).length>0,true)
// a thing may take over from another one that stood in the same place, and from no other
const taken=(x,w=40)=>clean(60,(all,i)=>i<30?{...all,'art:1':{x:300,y:200,w,h:w,seen:1,layer:''}}:{...all,'ghost:1':{x,y:200,w:40,h:40,seen:1,layer:'7'}}),heir=[{name:'ghost',kind:'pop',from:'art'},{name:'art',kind:'vanish',from:'ghost'}]
assert.deepEqual(faults(taken(301),heir),[]);assert.equal(faults(taken(320),heir).length,2);assert.equal(faults(taken(301,60),heir).length,2)
assert.deepEqual(faults(taken(301,60),[{...heir[0],scale:2/3}],[],['art']),[])
// a change of the scene is hidden only while something covers the whole screen
const covered=y=>clean(60,(all,i)=>({...all,...i<30&&{town:{x:300,y:200,w:40,h:40,seen:1,layer:''}},tide:{x:500,y,w:1000,h:600,seen:1,layer:'20'}})),behind=[{name:'*',kind:'vanish',behind:'tide'}]
assert.deepEqual(faults(covered(300),behind),[]);assert.equal(faults(covered(340),behind).length,1)
// the whole page moves when the window gets another size
const sized=clean(60);sized.frames=sized.frames.map((f,i)=>i<30?f:{...f,wide:800,all:Object.fromEntries(Object.entries(f.all).map(([k,b])=>[k,{...b,x:b.x*.8}]))})
assert.deepEqual(faults(sized),[])
// a picture that has nothing on it yet is told once for the time that it stays empty
const empty=clean(60);empty.frames=empty.frames.map((f,i)=>({...f,blank:[20,21,40].includes(i)?2:0}))
assert.deepEqual(faults(empty).map(({kind,name,by})=>[kind,name,by]),[['blank','picture',2],['blank','picture',2]])
// a thing that belongs above another one is told when it lies under it, and only while they meet
const stacked=(layer,x=300)=>clean(60,(all,i)=>({...all,'art:1':{x,y:200,w:40,h:40,seen:1,layer},sheet:{x:300,y:200,w:200,h:200,seen:1,layer:'6'}})),above=[{name:'art',over:'sheet'}]
for(const layer of ['7','6/2','10'])assert.deepEqual(faults(stacked(layer),[],[],[],above),[],layer)
for(const layer of ['5','2','','5/9'])assert.deepEqual(faults(stacked(layer),[],[],[],above).map(f=>[f.name,f.kind]),[['art:1','under']],layer)
assert.deepEqual(faults(stacked('5',800),[],[],[],above),[])
// each fault that is planted in the page has its one place in the source
for(const {kind,file,edits} of planted){let text=readFileSync(file,'utf8');for(const [old,own] of edits){assert.equal(text.split(old).length,2,kind+' in '+file);text=text.replace(old,()=>own)}}
// a trace with nothing in it is no pass
assert.throws(()=>faults({...clean(60),frames:[]}),/no frames/);assert.throws(()=>faults(clean(60),[],['ghost']),/never seen: ghost/)
// a sound may be a frame late but not further from what is seen
assert.deepEqual(drift([1,2,3],[1.002,2.01,3],.02),[]);assert.deepEqual(drift([1,2,3],[1,2.06,3],.02).map(f=>f.kind),['drift']);assert.equal(drift([1,2],[1],.02).length,1)
console.log('[detect] ok')
