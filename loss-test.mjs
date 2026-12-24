// A landing that costs chips has a look, a count and sounds that no win and no skull has
import assert from 'node:assert/strict'
import {tally,readout,sounds} from './src/tally.js'
import {payoutCues,landing} from './src/payoutSound.js'
import {drawSurge,punch,tier} from './src/surge.js'
import {drawFlight,falling,shade} from './src/flight.js'
import {drawGlobe} from './src/globeFx.js'
import {green,red} from './src/signs.js'
import {drawChain} from './src/chainFx.js'

// the kind of a landing follows the chips and not what the wheel showed
const plain={i:5,points:100,hit:false,details:[],flash:'',link:''}
assert.equal(tier(plain,false,false,-25),'loss');assert.equal(tier({...plain,hit:true,points:300,details:['x']},false,false,-25),'loss')
assert.equal(tier({...plain,i:0,points:500},false,false,-25),'loss');assert.equal(tier(plain,false,true,-25),'out')
assert.notEqual(tier(plain,false,false,0),'loss');assert.equal(tier({...plain,hit:true},false,false,100),'match')

// the counter goes down to the exact amount and never back up, at any size and speed
for(const amount of [-1,-25,-50,-450,-3000,-125000])for(const fast of [false,true])for(const soft of [false,true])for(const rate of [1,1.3]){
 const plan=tally(amount,fast,soft,rate),win=tally(-amount,fast,soft,rate)
 assert(plan.loss);assert(!win.loss);assert.equal(plan.amount,amount)
 assert.equal(plan.ticks.at(-1).value,amount);assert(plan.ticks.every((t,i,all)=>t.value<=(all[i-1]?.value??0)&&t.value<=0))
 assert(plan.ticks.every((t,i,all)=>!i||t.at>=all[i-1].at));assert.equal(plan.ticks.length,win.ticks.length);assert.equal(plan.end,win.end)
 assert.equal(readout(plan,plan.end+.01).value,amount);assert.equal(readout(plan,plan.arrive-.01).value,0)
 const pitch=plan.ticks.map(t=>t.pitch)
 if(pitch.length>4)assert(pitch.at(-1)<pitch[0]&&win.ticks.at(-1).pitch>win.ticks[0].pitch,'the ticks of a loss do not fall')
}
assert(tally(0).ticks.length===1&&!tally(0).loss)

// what it sounds like: no bell, drawer, choir or coin of a win, and not the switch of a skull
const show={kind:'loss',big:false,jackpot:false,choir:true,marked:false,match:true,scratch:false}
for(const amount of [-25,-450,-3000])for(const variation of [0,1,2]){
 const plan=tally(amount),cues=payoutCues(plan,{length:0,steps:[]},show,variation)
 assert.equal(landing(plan,show,variation),null)
 assert.deepEqual([...new Set(cues.map(c=>c.bank))],['loss']);assert(cues.some(c=>c.sample==='land'&&c.at===0))
 assert.equal(cues.filter(c=>c.sample.startsWith('fall')).length>0,true);assert(cues.every(c=>c.at>=0&&c.gain>0&&c.gain<=1.2&&c.rate>.4))
 const win=payoutCues(tally(-amount),{length:0,steps:[]},{...show,kind:'match'},variation)
 assert(!win.some(c=>c.bank==='loss'))
}

// a canvas that writes down what is painted on it
function paper(){
 const log=[],ink=(stops=[])=>new Proxy({stops,addColorStop:(at,c)=>{stops.push(c);log.push(['stop',c])}},{get:(o,k)=>o[k]})
 const c=new Proxy({canvas:{width:800,height:800},log},{
  get:(o,k)=>k in o?o[k]:/Gradient$/.test(k)?(...a)=>(log.push([k,...a]),ink()):(...a)=>{log.push([k,...a])},
  set:(o,k,v)=>{o[k]=v;log.push(['='+k,v]);return true}})
 return c
}
const painted=(kind,t)=>{const c=paper();drawSurge(c,[],{kind,icons:[],tag:'X',plan:tally(kind==='loss'?-300:300)},t,1600,900);return c.log}
assert(painted('loss',.3).length>5);assert(!painted('loss',.3).some(([k,v])=>k==='=globalCompositeOperation'&&v==='lighter'),'a loss gives off light')
assert.notDeepEqual(painted('loss',.3),painted('match',.3));assert.deepEqual(painted('loss',2.2),[])
// the table sinks and comes back to rest, where a win kicks it larger
let low=0
for(let t=0;t<2.05;t+=.01){const p=punch(t,'loss');low=Math.max(low,p.y);assert(p.scale<=1&&p.y>=-1e-9,'a loss kicks like a win at '+t)}
assert(low>.004);const rest=punch(2,'loss');assert(Math.abs(rest.y)<1e-3&&Math.abs(rest.scale-1)<1e-3&&Math.abs(rest.roll)<1e-3)

// the big number is gold for every win and red only for a loss
assert.deepEqual(['+25','+3800','0','−1','−3000'].map(shade),[0,0,0,1,1])

// so is the big number of a relic chain, whose sum below stays green or red
for(const [sign,total] of [['+50',150],['×3',450],['−75',-75]]){
 const c=paper();c.measureText=text=>({width:20*text.length})
 drawChain(c,{},{x:0,y:0,r:207},{steps:[{at:0,duration:1,strength:.5,sample:0,icon:[],name:'Test',sign,from:0,total}],length:1},.3,true)
 let ink;const words={}
 for(const [k,a] of c.log){if(k==='=fillStyle')ink=a;if(k==='fillText')(words[a.trim()]??=[]).push(ink)}
 const [big,small]=words[sign].sort((a,b)=>!!b.stops-!!a.stops),gold=words.TEST[0].stops
 assert.equal(small,sign[0]==='−'?red:green,sign)
 if(sign[0]!=='−'){assert.deepEqual(big.stops,gold,sign);continue}
 const rgb=big.stops.map(c=>c.match(/[0-9a-f]{2}/g).map(h=>parseInt(h,16)))
 assert(rgb.every(([r,g,b])=>r>1.6*g&&r>1.6*b),'not red all the way');assert(rgb.at(-1)[0]<rgb[0][0]-60,'no fall to a darker red')
}

// the plate under it names the step that took the most, with its amount in red
{
 const c=paper();c.measureText=text=>({width:20*text.length})
 drawGlobe(c,{},{suit:0,value:'−450',headline:'Chips lost',sub:'Midnight Star −300',noDigits:true,loss:true},1,()=>{},false)
 let ink='';const words=[]
 for(const [k,a] of c.log){if(k==='=fillStyle')ink=a;if(k==='fillText')words.push([a.trim(),ink])}
 const said=Object.fromEntries(words)
 assert.equal(said['−300'],red);assert(said['Midnight Star']&&said['Midnight Star']!==red)
}

// chips leave the score one by one, fall, and are gone before the panel lets go
const plan=tally(-450),from={x:200,y:300,size:240}
for(const tick of plan.ticks){
 assert.equal(falling(from,100,tick,tick.at-.001),null)
 const a=falling(from,100,tick,tick.at+.02),b=falling(from,100,tick,tick.at+.4)
 assert(Math.abs(a.x-from.x)<60&&Math.abs(a.y-from.y)<60);assert(b.y>a.y+60,'a chip does not fall')
 assert.equal(falling(from,100,tick,tick.at+.62),null)
}
console.log('[loss] ok')
