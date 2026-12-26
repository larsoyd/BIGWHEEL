// Questions that are dropped, or answered twice, late, out of order or never
import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {orders} from './src/wire.js'
import {desk,errand} from './src/desk.js'
import {solver} from './src/solver.js'
import {base,coin,deal,offer,pack} from './src/dealt.js'
import * as g from './src/run.js'
import {aboard,cleared,relic,rule} from './perf/staged.mjs'

const dice=seed=>()=>{
 seed=seed+0x6d2b79f5|0
 let t=Math.imul(seed^seed>>>15,1|seed)
 t=t+Math.imul(t^t>>>7,61|t)^t
 return ((t^t>>>14)>>>0)/2**32
}
const copy=s=>JSON.parse(JSON.stringify(s)),settled=async()=>{for(let i=0;i<30;i++)await null}
const tally={events:0,counted:0,refused:0,errands:0,off:0,questions:0,dropped:0,echoes:0,deaths:0,full:0}

// the desk against a set of open tickets, with tickets that were never given out among the others
for(let seed=0;seed<40;seed++){
 const rng=dice(seed),room=1+seed%5,own=desk(room),open=new Set(),given=[],counts=new Map()
 for(let i=0;i<300;i++){
  const what=rng(),ticket=given.length&&rng()<.9?given[Math.floor(rng()*given.length)]:Math.floor(rng()*400)
  tally.events++
  if(what<.4){
   const next=own.open()
   if(open.size<room){assert.equal(next,given.length+1);given.push(next);open.add(next)}
   else{assert.equal(next,0);tally.refused++}
  }else if(what<.8){
   const counted=open.delete(ticket)
   assert.equal(own.settle(ticket),counted)
   if(counted){counts.set(ticket,(counts.get(ticket)??0)+1);tally.counted++}
  }else if(what<.97)assert.equal(own.drop(ticket),open.delete(ticket))
  else{own.clear();open.clear()}
  for(const t of given.slice(-9))assert.equal(own.holds(t),open.has(t))
  assert(!own.holds(0))
 }
 assert([...counts.values()].every(n=>n===1))
}
for(const words of [[],[0],[0,0,1]])assert.deepEqual(ask(orders.desk,...words),[])
assert.deepEqual(ask(orders.desk,0,0,9,2**53-1),[0,2**53-1],'no ticket after the last number')

// An errand called off at each point where it waits, with a clock that the test moves
const clock=[],real=[globalThis.setTimeout,globalThis.clearTimeout]
globalThis.setTimeout=(run,ms)=>clock.push({run,ms})&&clock.length
globalThis.clearTimeout=id=>{if(clock[id-1])clock[id-1].run=()=>{}}
const ring=()=>{for(const e of clock)e.run();clock.length=0}
const hold=()=>{const h={};h.promise=new Promise((yes,no)=>{h.yes=yes;h.no=no});return h}
for(const stop of ['never','at once','by a move before the clock','after the clock','after the pack','by another','by a move'])for(const slow of [false,true]){
 const own=errand(),told=[],[first,second]=[hold(),hold()]
 let still=true,after=0
 const run=own.run({
  late:()=>told.push('late'),wait:80,fits:()=>still,
  async work(wanted){
   const cards=await first.promise
   if(!wanted())return
   after++;await second.promise
   return cards
  },
  done:cards=>told.push(cards)
 }).catch(e=>told.push(e.message))
 const off=()=>({'by another':()=>own.run({work:()=>new Promise(()=>{}),done(){}}),'by a move'(){still=false},'by a move before the clock'(){still=false}}[stop]??own.cancel)()
 const early=['at once','by another','by a move before the clock'].includes(stop)
 if(early)off()
 if(slow)ring()
 if(stop==='after the clock')off()
 first.yes('cards');await settled()
 if(['after the pack','by a move'].includes(stop))off()
 second.yes();await run;ring();await settled()
 assert.deepEqual(told,[...slow&&!early?['late']:[],...stop==='never'?['cards']:[]],stop+(slow?' slow':''))
 assert.equal(after,+!(early||stop==='after the clock'),'nobody works on for a page that is gone')
 tally.errands++;tally.off+=stop!=='never'
}
const failed=errand(),told=[]
await assert.rejects(failed.run({late:()=>told.push('late'),wait:80,async work(){throw Error('broken')},done:()=>told.push('done')}),/broken/)
ring();assert.deepEqual(told,[],'a request that breaks leaves no clock behind')
;[globalThis.setTimeout,globalThis.clearTimeout]=real

// a reroll that is called off, or that comes too late, takes nothing from the run
const table=cleared(aboard(5,3,[relic(3,rule(6)),relic(12,rule(6))]))
offer(table,pack(table))
for(const way of ['kept','called off','taken first']){
 const s=structuredClone(table),counter=errand(),cards=hold(),from=s.run,before=copy(s)
 assert(s.reroll>0&&s.choices.length>1)
 const run=counter.run({fits:()=>s.run===from,work:()=>cards.promise,done:list=>offer(s,list)})
 if(way==='called off')counter.cancel()
 if(way==='taken first')g.pick(s,s.choices[0])
 const now=copy(s)
 cards.yes(pack(s,undefined,1));await run
 if(way==='kept'){assert.equal(s.reroll,before.reroll-1);assert.notDeepEqual(s.choices,before.choices)}
 else assert.deepEqual(copy(s),now,way)
}

// Workers made by the test: they answer when it says so, twice, after they were sent home, or never
function office(rng){
 const all=[]
 return {all,spawn(){
  const w={mail:[],sent:[],gone:false,postMessage(d){w.gone?assert.fail('work for a worker who left'):w.mail.push(d)},terminate(){assert(!w.gone,'sent home twice');w.gone=true}}
  all.push(w);return w
 },
 say(w,data){w.onmessage({data})},
 step(){
  const w=all[Math.floor(rng()*all.length)]
  if(!w)return
  const luck=rng()
  // what was on its way when a worker left may still arrive, and any answer may come twice
  if(w.sent.length&&luck<.25){tally.echoes++;return this.say(w,w.sent[Math.floor(rng()*w.sent.length)])}
  if(luck<.3){tally.deaths+=!w.gone;return w.onerror({})}
  if(w.gone)return
  if(!w.mail.length)return
  const mail=w.mail.shift()
  if(!Array.isArray(mail))return this.say(w,0)
  const [ticket,words]=mail,reply=[ticket,['answer to',...words]]
  w.sent.push(reply);this.say(w,reply)
 }}
}
for(let seed=0;seed<60;seed++){
 const rng=dice(seed*31+7),work=office(rng),size=1+seed%4,mind=solver({size,spawn:work.spawn}),promised=[]
 const live=()=>work.all.filter(w=>!w.gone)
 for(let i=0;i<250;i++){
  const luck=rng(),words=[7,seed,Math.floor(rng()*60)],rank=Math.floor(rng()*4)
  if(luck<.35){
   const p={words,rank,said:null,times:0}
   mind.wait(words,rank).then(said=>{p.said=said;p.times++})
   promised.push(p);tally.questions++
  }else if(luck<.4){
   const least=Math.floor(rng()*4),running=live().length
   mind.clear(least)
   if(!least)assert.equal(mind.busy,0,'nothing is left of what was called off')
   assert(live().length<=running+1)
  }else if(work.all.length)work.step()
  assert(live().length<=size,'more workers than there may be')
  await null
 }
 mind.clear();await settled()
 assert.equal(mind.busy,0)
 for(const p of promised){
  assert.equal(p.times,1,'a question that was never settled, or twice')
  if(p.said.length)assert.deepEqual(p.said,['answer to',...p.words],'the answer to another question')
  else tally.dropped++
 }
 // after a cancel nobody still works on what nobody wants
 for(const w of live())assert(w.mail.every(m=>!Array.isArray(m)),'a worker is still busy')
}

// a long evening: far more answers than there is room for at any one time
{
 const seen=[],mind=solver({size:2,spawn(){const w={postMessage(d){if(Array.isArray(d))seen.push(d[0]);queueMicrotask(()=>w.onmessage({data:Array.isArray(d)?[d[0],[...d[1],1]]:0}))},terminate(){}};return w}})
 for(let i=0;i<1300;i++)assert.deepEqual(await mind.wait([i],i%4),[i,1])
 assert.equal(mind.busy,0)
 assert.deepEqual(seen,Array.from({length:1300},(_,i)=>i+1),'each question goes out once, with a ticket of its own')
}

// workers come and go, their script is kept in memory once
{
 const made=[],real=URL.createObjectURL
 globalThis.Worker=class{constructor(url){made.push(url)}postMessage(){}terminate(){}}
 URL.createObjectURL=()=>'script '+made.length
 const mind=solver({size:3})
 for(let round=0;round<4;round++){for(let i=0;i<3;i++)mind.seek([round,i]);mind.clear()}
 delete globalThis.Worker;URL.createObjectURL=real
 assert.deepEqual(made,Array(12).fill('script 0'))
}

// a worker that is sent home makes way for the question behind it
{
 const work=office(dice(2)),mind=solver({size:1,spawn:work.spawn}),got=[]
 mind.wait([1],3).then(said=>got.push(said));mind.wait([2],0).then(said=>got.push(said))
 mind.clear(1);await settled()
 assert.deepEqual(got,[[]]);assert.deepEqual(work.all.map(w=>w.gone),[true,false])
 const [,last]=work.all
 last.onmessage({data:0});last.onmessage({data:[last.mail[1][0],['said']]});await settled()
 assert.deepEqual(got,[[],['said']]);assert.equal(mind.busy,0)
}

// more questions than there is room for: the urgent ones push out the others, and nothing grows
{
 const mind=solver({size:1,spawn:office(dice(1)).spawn}),got=new Map()
 const put=(i,rank)=>mind.wait([9,i],rank).then(said=>got.set(i,said))
 for(let i=0;i<900;i++)put(i,3)
 assert(mind.busy<=512,'an open end: '+mind.busy)
 for(let i=1000;i<1100;i++)put(i,0)
 await settled()
 assert(mind.busy<=512);tally.full=got.size
 assert.deepEqual([...got.keys()].sort((a,b)=>a-b),Array.from({length:900-412},(_,i)=>412+i),'the last ones of those that matter least go')
 assert([...got.values()].every(a=>!a.length))
 for(let i=2000;i<2412;i++)put(i,0)
 await settled()
 assert(mind.busy===512&&got.has(0),'not even a question under way is in the way of an urgent one')
 put(3000,0);await settled();assert.deepEqual(got.get(3000),[],'no room is left')
}
assert(tally.echoes>300&&tally.deaths>50&&tally.dropped>100,JSON.stringify(tally))
console.log('Requests settle once',tally)
