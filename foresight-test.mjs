import assert from 'node:assert/strict'
import {Worker as Thread} from 'node:worker_threads'
import {ask} from './src/engine.js'
import {chart,entryWords,fields,listWords,move,orders,read,readCards,readShares,recipe,sharesWords,write} from './src/wire.js'
import {base,deal,known,ladder,offer,pack,sail,sheet,take} from './src/dealt.js'
import {change,percent} from './src/words.js'
import {bond,tidy} from './src/worth.js'
import {script,solver} from './src/solver.js'
import {foresight} from './src/foresight.js'
import * as g from './src/run.js'

const part=+process.argv[2]||0
const dice=seed=>()=>{
 seed=seed+0x6d2b79f5|0
 let t=Math.imul(seed^seed>>>15,1|seed)
 t=t+Math.imul(t^t>>>7,61|t)^t
 return ((t^t>>>14)>>>0)/2**32
}
// A worker of the page as a thread of its own, running the very text that the page sends
const threads=[]
// The last sum of the steps that lead from the number on the wheel to the chips
const paid=t=>ladder(t,{who:by=>by,dead:false,first:t.first,from:t.bank}).at(-1)?.total??t.face
function spawn(){
 const shim="const {parentPort}=require('worker_threads');let onmessage,postMessage=d=>parentPort.postMessage(d);parentPort.on('message',data=>onmessage({data}));"
 const thread=new Thread(shim+script,{eval:true}),worker={postMessage:d=>thread.postMessage(d),terminate:()=>thread.terminate()}
 thread.on('message',data=>worker.onmessage({data}));thread.on('error',e=>worker.onerror(e))
 threads.push(worker)
 return worker
}
const until=async(done,what)=>{for(let i=0;!done();i++){assert(i<4000,'never came: '+what);await new Promise(go=>setTimeout(go,5))}}

if(part===0){
 // Workers answer the same as the page, each question once and the urgent ones first
 let news=0
 const mind=solver({size:3,spawn,told:()=>news++}),questions=Array.from({length:40},(_,i)=>[orders.card,...base(),7,i])
 assert.equal(mind.seek(questions[0],1),undefined)
 const said=await Promise.all(questions.map(q=>mind.wait(q,2)))
 said.forEach((a,i)=>assert.deepEqual(a,ask(questions[i])))
 assert.equal(threads.length,3);assert.equal(news,40);assert.equal(mind.busy,0)
 assert.deepEqual(mind.seek(questions[5]),said[5])
 const order=[],one=solver({size:1,spawn}),put=(i,rank)=>one.wait([orders.card,...base(),9,i],rank).then(()=>order.push(i))
 const late=[put(0,3),put(1,3),put(2,2),put(3,0),put(1,1)]
 await Promise.all(late)
 assert.deepEqual(order,[0,3,1,1,2],'the first question is under way, then by rank')
 // what nobody has started on can be dropped
 const slow=[one.wait([orders.card,...base(),11,1],0),one.wait([orders.card,...base(),11,2],3),one.wait([orders.card,...base(),11,3],1)]
 one.clear(2)
 assert.deepEqual((await Promise.all(slow)).map(a=>a.length>0),[true,false,true])
 const under=one.wait([orders.card,...base(),11,4]),behind=one.wait([orders.card,...base(),11,5])
 const crew=threads.length
 one.clear()
 assert.equal(one.busy,0)
 assert.deepEqual((await Promise.all([under,behind])).map(a=>a.length>0),[false,false],'a question under way is dropped as well')
 assert.deepEqual(await one.wait([orders.card,...base(),11,6]),ask(orders.card,base(),11,6))
 assert.equal(threads.length,crew+1,'the worker that was busy with it makes room for a new one')
 // a worker that breaks costs its question, not the others
 const frail=solver({size:1,spawn:()=>{const w=spawn();const send=w.postMessage;w.postMessage=d=>Array.isArray(d)&&d[1][3]===13?w.onerror(new Error('broken')):send(d);return w}})
 await frail.wait([orders.card,...base(),12,3])
 const staff=threads.length,[bad,good]=await Promise.all([frail.wait([orders.card,...base(),13,1]),frail.wait([orders.card,...base(),12,4])])
 assert.deepEqual(bad,[]);assert.deepEqual(good,ask(orders.card,base(),12,4))
 assert.equal(threads.length,staff+1,'a new worker takes over')
 // without workers the page answers by itself
 for(const none of [()=>{throw Error('no workers')},()=>{const w={postMessage(){setTimeout(()=>w.onerror({}))},terminate(){}};return w}]){
  const lone=solver({spawn:none})
  assert.deepEqual(await Promise.all([1,2,3].map(k=>lone.wait([orders.card,...base(),5,k]))),[1,2,3].map(k=>ask(orders.card,base(),5,k)))
 }
 assert.deepEqual([0,3,499,500,9400,12000,99400,994999,995001,999999,1e6].map(percent),['0%','<0.1%','<0.1%','0.1%','0.9%','1.2%','9.9%','99%','99%','99%','100%'])
 assert.deepEqual([499,-499,500,-61000,120400].map(change),['0%','0%','+0.1%','−6.1%','+12%'])
}
if(part===1){
 // What each card brings, against floors worked out without it, for builds of real relics
 const blank={k:0,rank:0,face:0,parts:[]},near=(a,b,what)=>assert(Math.abs(a-b)<1e-6*Math.max(1,Math.abs(b)),what+': '+a+' is not '+b)
 const now=Object.fromEntries(fields.moment.map(name=>[name,0]))
 let sums=0,landings=0,levels=new Set()
 for(let seed=1;seed<13;seed++){
  const run=read(deal(seed*31).run),cards=[run.offers[0]]
  for(const k of [seed%36,(seed*7+3)%36,36+seed%36,(seed*5)%72]){const w=ask(orders.card,base(),seed*31,k);if(w.length)cards.push(readCards([1,...w])[0])}
  const entry={...run.entry,site:seed%12,aim:[52,80,60,97,120,140,160,180,200,220,240,260][seed%12]}
  const worth=readShares(ask(sharesWords(entry,cards)),cards.length)
  cards.forEach((card,at)=>{
   const {alone,brings,links}=worth.cards[at]
   near(alone+links.reduce((a,b)=>a+b,0),brings,'the parts of card '+at);near(links[at],0,'a card with itself')
   links.forEach((n,i)=>near(n,worth.cards[i].links[at],'both sides of a combo'))
   near(worth.floor-readShares(ask(sharesWords(entry,cards.with(at,blank))),cards.length).floor,brings,'card '+at+' against the floor without it')
   // a card that moves no chips has no share, and is there whoever else is
   const idle=i=>{const c=worth.cards[i];return !c.alone&&!c.brings&&!c.links.some(Boolean)}
   if(!idle(at))near(readShares(ask(sharesWords(entry,cards.map((c,i)=>i===at||idle(i)?c:blank))),cards.length).floor-worth.bare,alone,'card '+at+' alone')
   const told=bond(worth,at)
   assert.equal(told.alone+told.combos,told.brings);assert.equal(told.mates.reduce((n,m)=>n+m.value,0),told.combos)
   assert(Math.abs(told.brings-brings)<=5.001,'rounded by more than half a step')
   assert(told.mates.every((m,i,all)=>m.i!==at&&m.value&&(!i||Math.abs(all[i-1].value)>=Math.abs(m.value))))
   levels.add(told.text);sums++
   // the wheel shows what the rules pay for the very same landings, with the card and without it
   const seen=chart(entry,now,cards,at),bare=cards.with(at,blank)
   for(const {turn,nudges,cells} of seen.turns.slice(0,3))for(let i=0;i<96;i+=5){
    const pick=Math.floor(i/16)%3,nudged=i>=48,wedge=i%16
    if(nudged&&!nudges)continue
    const view={turn,pick,wedge,nudged},{state,old,pay,was}=cells[i],what=JSON.stringify([seed,at,view])
    for(const [on,list,sum] of [[state,cards,pay],[old,bare,was]]){
     const t=recipe(entry,now,list,view)
     assert.equal(!!t,on===2,what)
     if(t){assert(Math.abs(paid(t)-sum)<1,what+' steps to '+paid(t)+' and pays '+sum);landings++}
    }
   }
  })
 }
 assert(levels.size>=4,[...levels].join());assert(landings>400)
 // the words follow the share of the combos in what the build earns without the card
 const made=(alone,brings,rest=1000)=>({floor:rest+brings,bare:500,cards:[{alone,brings,links:[0,brings-alone]},{alone:0,brings:0,links:[brings-alone,0]}]})
 const says=(...a)=>{const {way,links,text}=bond(made(...a),0);return [way,links,text].join('|')}
 assert.equal(says(100,350),'gain|3|Superb combo');assert.equal(says(100,349),'gain|2|Great combo');assert.equal(says(100,200),'gain|2|Great combo')
 assert.equal(says(100,199),'gain|1|Good combo');assert.equal(says(100,130),'gain|1|Good combo');assert.equal(says(100,129),'twist|0|Works on its own')
 assert.equal(says(100,71),'twist|0|Works on its own');assert.equal(says(100,70),'twist|0|Overlaps');assert.equal(says(100,-11),'cost|0|Hurts this build')
 assert.equal(says(-200,60),'gain|3|Superb combo');assert.equal(says(30,30),'twist|0|Works on its own');assert.equal(says(29,29),'twist|0|Little change');assert.equal(says(0,0),'twist|0|Other perks')
 // rounded parts add up, whatever is left over
 assert.deepEqual(tidy([4,4,4]),[0,10,0]);assert.deepEqual(tidy([-14,3,16]),[-10,0,20],'five in all is shown as ten')
 console.log('[foresight] sums='+sums+' landings='+landings+' levels='+[...levels].join(', '))
}
if(part===2){
 // What was asked ahead is what the real pack and the real odds come to
 const mind=solver({size:4,spawn}),eye=foresight(mind),rng=dice(77),random=n=>Math.floor(rng()*n)
 let packs=0,figures=0,ahead=0
 for(let seed=1;seed<7;seed++){
  let s=deal(seed*1009)
  assert.deepEqual(await eye.run(seed*1009),deal(seed*1009).run)
  take(s,s.choices[random(3)])
  for(let floor=0;floor<4&&['ready','chance','escape'].includes(s.phase);floor++){
   eye.prepare(s);await until(()=>!mind.busy,'the packs');eye.prepare(s);await until(()=>!mind.busy,'their odds')
   for(let i=0;i<40&&!['clear','passage','lost'].includes(s.phase);i++){
    if(g.secured(s)&&s.phase==='ready')g.cashOut(s)
    else if(sheet(s).veiled)s=g.glimpse(s,random)
    else{
     s.boost=[0,1,2].find(k=>sheet(s).suits[k].open)
     // the best of many rolls, since this is about packs
     const tries=Array.from({length:30},()=>g.launch(s,random)).sort((a,b)=>(b.phase!=='lost')-(a.phase!=='lost')||b.bank-a.bank)
     s=tries[0]
     if(['chance','escape'].includes(s.phase)){const d=[-1,1].find(d=>g.preview(s,d).valid);if(!d)break;s=g.shove(s,d)}
    }
   }
   if(!['clear','passage'].includes(s.phase))break
   for(let deal=0;deal<2;deal++){
    const cards=pack(s,sheet(s).rank,deal?read(s.run).rolled+1:0)
    const asked=eye.pack(s)
    assert.equal(mind.busy,0,'a pack that nobody had asked for ahead')
    assert.deepEqual(await asked,cards);packs++
    offer(s,cards)
    const known0=s.choices.filter(id=>eye.insight(s,id).after!==undefined).length
    ahead+=known0
    eye.prepare(s);await until(()=>!mind.busy,'the odds')
    const r=read(s.run),said=move('next',s.run),entry=Object.fromEntries('site old aim mild held scars rerolls surplus nudges spins golds escapes nudged matches'.split(' ').map((k,i)=>[k,said[i]]))
    const odds=cards=>ask(orders.odds,entryWords(entry),listWords(cards))[0]??null
    for(const id of [...s.choices,...s.cards]){
     const own=s.cards.indexOf(id),all=own<0?[...r.build,known(id)]:r.build,at=own<0?r.build.length:own,blank={k:0,rank:0,face:0,parts:[]}
     const seen=eye.insight(s,id)
     assert.equal(seen.after,odds(all));assert.equal(seen.now,odds(all.with(at,blank)))
     assert.equal(seen.at,at);assert.deepEqual(seen.worth,readShares(ask(sharesWords(entry,all)),all.length));figures++
     if(own<0)continue
     const ties=eye.ties(s,id,0)
     assert.deepEqual(ties.map(t=>t.i),all.map((c,i)=>i).filter(i=>i!==at))
     for(const {i,gain} of ties){assert.equal(gain,seen.after-seen.now-odds(all.with(i,blank))+odds(all.with(i,blank).with(at,blank)));figures++}
    }
    if(!s.reroll)break
   }
   take(s,s.choices[random(s.choices.length)])
  }
 }
 // before a run starts, each playstyle is judged by the third floor
 const third={...Object.fromEntries('site old aim mild held scars rerolls surplus nudges spins golds escapes nudged matches'.split(' ').map(k=>[k,0])),site:2,aim:60}
 for(let seed=1;seed<9;seed++){
  const s=deal(seed*4001)
  eye.prepare(s);await until(()=>!mind.busy,'the playstyles')
  for(const id of s.choices){
   const seen=eye.insight(s,id),odds=cards=>ask(orders.odds,entryWords(third),listWords(cards))[0]
   assert.deepEqual([seen.now,seen.after,seen.worth],[odds([{k:0,rank:0,face:0,parts:[]}]),odds([known(id)]),undefined]);figures+=2
  }
 }
 assert(packs>12&&ahead>packs)
 console.log('[foresight] packs='+packs+' figures='+figures+' known_when_opened='+ahead)
}
if(part===3){
 // A newer run has packs of its own, which are known before they are opened
 const mind=solver({size:4,spawn}),eye=foresight(mind),older=words=>write({...read(words),age:0})
 let packs=0
 for(let seed=1;seed<5;seed++){
  const s=sail(seed*3001);take(s,s.choices[seed%3])
  assert.equal(read(s.run).age,1)
  eye.prepare(s);await until(()=>!mind.busy,'the ways');eye.prepare(s);await until(()=>!mind.busy,'the pack')
  const asked=eye.pack(s)
  await new Promise(go=>setTimeout(go));assert.equal(mind.busy,0,'the pack of seed '+seed+' is asked for once more')
  const real=pack(s,sheet(s).rank,0)
  assert.deepEqual(await asked,real);assert.notDeepEqual(real,pack({...s,run:older(s.run)},sheet(s).rank,0));packs++
 }
 console.log('[foresight] newer_packs='+packs)
}
for(const t of threads)t.terminate()
