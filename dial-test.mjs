// What is printed on the wheel, for every way in which a dealt relic can change it
import assert from 'node:assert/strict'
import {read,write} from './src/wire.js'
import {deal} from './src/dealt.js'
import {chartOf,charts} from './src/blacktide.js'
import {dialOf,seats} from './src/dial.js'
import {bundled} from './bundled.mjs'
import * as g from './src/run.js'

const OPENS=2**29,rule=(does,size,needs)=>({needs,counts:0,does,size}),blank=read(deal(1).run)
const [GOLD,HEARTS,SPADES,LOW,HIGH]=[3,4,6,7,9].map(bit=>2**bit)
const [MINT,DYE,STOW,LOAD,SHUN,CLIP,TURN,FLIP]=[42,41,43,44,45,68,80,81]
let seed=500
function run(parts,site=0){
 const card=(k,parts)=>({k,rank:3,face:k%72,parts}),next=card(40,[rule(1,1,2**40)])
 const s=g.recover({state:{rules:3,run:write({...blank,seed:seed++,stage:2,build:[card(100,parts)],offers:[next],picks:1,entry:{...blank.entry,site:site-1}}),met:[],boost:0,best:0,wins:0}})
 g.pick(s,s.choices[0])
 return s
}
const spin=s=>g.launch(s,n=>n===256?255:5)
const quiet=site=>run([rule(1,1,2**40)],site)

// older runs, and relics that leave the wheel alone, show the printed dial
assert.equal(dialOf(g.newRun()),null);assert.equal(dialOf({...g.newRun(),stage:2,floor:3}),charts[3])
assert.equal(dialOf(quiet(1)),null);assert.equal(dialOf(quiet(8)),charts[2])

let s=run([rule(MINT,8,LOW)],2),dial=dialOf(s)
assert.deepEqual(dial.values,g.sheet(s).faces);assert.notDeepEqual(dial.values,g.nums);assert(dial.values.every(n=>n>=200||g.nums.includes(n)))
assert(!dial.sea&&dial.tokens.every(t=>!t.length)&&dial.weight.every(w=>w===1))
// nothing on the wheel moves while a floor is played, so it is not built again
assert.equal(dialOf(s),dial);assert.equal(dialOf(spin(s)),dial);assert.notEqual(dialOf(run([rule(MINT,20,LOW)],2)),dial)

// a suit more is a token beside the printed one, and never that one again
s=run([rule(DYE,4,SPADES)],2);dial=dialOf(s)
dial.tokens.forEach((t,i)=>assert.deepEqual(t,g.symbol(i)===2?[0]:[],'wedge '+i))
s=run([rule(DYE,3,HEARTS),rule(DYE,6,HEARTS)],2);dialOf(s).tokens.forEach((t,i)=>assert.deepEqual(t,g.symbol(i)===0?[2,3]:[],'wedge '+i))

// treasure lies beside the suits on casino floors, and joins the marks of the chart at sea
s=run([rule(STOW,1,GOLD),rule(STOW,3,HIGH)],2);dial=dialOf(s)
assert.deepEqual(dial.tokens[0],[4]);assert.deepEqual([dial.cache,dial.cannon],[[0],[]]);assert(dial.saber.length&&dial.saber.every(i=>g.nums[i]>=100&&i))
for(const [k,cannon] of [[0,[0]],[1,[0,2,8,13]]]){
 dial=dialOf(run([rule(STOW,2,GOLD)],6+k))
 assert(dial.sea);assert.deepEqual(dial.cannon,cannon);assert.deepEqual(dial.cache,charts[k].cache);assert.equal(dial.goal,charts[k].goal);assert(dial.tokens.every(t=>!t.length))
}

// a wedge that comes up twice as often, one that never does, and a wheel that is loaded all round
s=run([rule(LOAD,1,GOLD),rule(SHUN,1,LOW)],2);dial=dialOf(s)
g.nums.forEach((n,i)=>assert.equal(dial.weight[i],i===0?2:n<=50?0:1))
assert.equal(dialOf(run([rule(LOAD,1,1)],2)),null)
// a cap, high and low swapped, and a turned dial on every floor
for(const turned of [rule(CLIP,3,HIGH),rule(FLIP,1,OPENS),rule(TURN,5,OPENS)])for(let site=1;site<12;site++){
 const s=run([turned],site),dial=dialOf(s),printed=chartOf(s)?.values??g.nums
 assert.notEqual(dial,chartOf(s),'site '+site);assert.deepEqual(dial.values,g.sheet(s).faces);assert.notDeepEqual(dial.values,printed)
 const same=JSON.stringify([...dial.values].sort())===JSON.stringify([...printed].sort())
 assert.equal(same,turned.does===TURN,'only a turned dial keeps its numbers')
}

// every set of tokens lies clear of the hub, the number, what is printed and each other
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)-a.r-b.r
for(const sea of [false,true])for(const marked of sea?[false,true]:[false])for(let set=1;set<128;set++){
 const list=[0,1,2,3,4,5,6].filter(k=>set>>k&1)
 // one suit is printed, so at most three are added, and one treasure where none lies
 if(list.filter(k=>k<4).length>3||list.filter(k=>k>3).length>(sea?0:1))continue
 const dial={sea,tokens:Array.from({length:16},()=>list),cache:marked?[5]:[],cannon:[],saber:[]},laid=seats(dial,5)
 assert.deepEqual(laid.map(e=>e.token),list)
 const fixed=marked?[{x:0,y:1.697,r:.215},{x:0,y:1.24,r:.208}]:[{x:0,y:sea?1.526:1.55,r:.2}]
 for(const [k,e] of laid.entries()){
  const what=JSON.stringify([sea,marked,list,e])
  assert(e.y-e.r>.95,'under the hub '+what);assert(e.y+e.r<1.99,'on the number '+what)
  const side=Math.tan(Math.PI/16)*e.y-Math.abs(e.x)
  assert(side*Math.cos(Math.PI/16)>e.r,'over the edge '+what)
  for(const f of fixed)assert(near(e,f)>-.012,'on the print '+what)
  for(const f of laid.slice(k+1))assert(near(e,f)>0,'on another token '+what)
 }
}
assert.deepEqual(seats(null,3),[]);assert.deepEqual(seats(charts[0],1),[])

// every skull that the rules can put on the wheel has a badge, on its own wedge
const pen=new Proxy({},{get:(o,name)=>o[name]??(()=>({addColorStop(){}})),set:(o,name,value)=>(o[name]=value,true)})
globalThis.document={createElement:()=>({getContext:()=>pen})}
const {engrave,Group}=await bundled("export {engrave} from './src/skull.js';export {Group} from 'three'")
const reefs=Array.from({length:11},(_,i)=>{
 const s=run([rule(65,1,OPENS)],i+1),r=read(s.run),late={...s,run:write({...r,play:{...r.play,now:{...r.play.now,alert:2,bank:4e5}}})}
 assert.equal(g.sheet(late).goal,g.sheet(s).goal,'the rules refused the made-up spin')
 return g.skulls(late)
})
assert.equal(Math.max(...reefs.map(spots=>spots.length)),6)
for(const spots of [...reefs,[],[3]]){
 const rotor=new Group(),danger=engrave(rotor,()=>{})
 danger(spots)
 const up=rotor.children.filter(b=>b.visible).map(b=>b.rotation.z)
 assert.deepEqual(up,spots.map(i=>-i*Math.PI/8),'skulls on '+spots)
}
console.log('[dial] ok')
