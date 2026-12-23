import assert from 'node:assert/strict'
import {Worker as Thread} from 'node:worker_threads'
import {ask} from './src/engine.js'
import {entryWords,listWords,move,orders,read,readCards,readTies,tiesWords,write} from './src/wire.js'
import {base,deal,known,offer,pack,sheet,take} from './src/dealt.js'
import {change,percent,reason,sum} from './src/words.js'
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
 one.clear()
 assert.deepEqual((await Promise.all([under,behind])).map(a=>a.length>0),[true,false],'a question under way is not dropped')
 // a worker that breaks costs its question, not the others
 const frail=solver({size:1,spawn:()=>{const w=spawn();const send=w.postMessage;w.postMessage=d=>Array.isArray(d)&&d[3]===13?w.onerror(new Error('broken')):send(d);return w}})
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
// The line under a synergy, worked out again from its text alone
function solve(line){
 const n=t=>t.endsWith('½')?+(t.slice(0,-1)||0)+.5:+t.replaceAll(',','')
 const [,all,total,rounded]=/^(.*) = (−?[\d,]+)( rounded)?$/.exec(line),head=/^(?:\(([^)]*)\)|(\d+(?:,\d{3})*))((?: [×÷] [\d½]+)*)/.exec(all)
 const add=t=>[...('+ '+t).matchAll(/([+−]) ([\d,]+)/g)].reduce((a,[,op,x])=>a+(op==='+'?1:-1)*n(x),0)
 let value=Math.max(0,add(head[1]??head[2]))
 for(const [,op,x] of head[3].matchAll(/([×÷]) ([\d½]+)/g))value=op==='×'?value*n(x):value/n(x)
 const whole=25*Math.floor(value/25+.5)
 assert.equal(whole!==value,!!rounded,line);value=whole
 for(const [,op,x] of all.slice(head[0].length).matchAll(/(, at least|, at most|, rounded up to the next| \+| −) (\d+(?:,\d{3})*)/g)){
  const by=n(x)
  value=op===' +'?value+by:op===' −'?value-by:op===', at least'?Math.max(value,by):op===', at most'?Math.min(value,by):Math.ceil(value/by)*by
 }
 assert.equal(value,total[0]==='−'?-n(total.slice(1)):n(total),line)
}
if(part===1){
 let lines=0,plain=0,longest=''
 for(let seed=1;seed<48;seed++){
  const run=read(deal(seed*31).run),cards=[run.offers[0]]
  for(const k of [seed%36,(seed*7+3)%36,36+seed%36,(seed*5)%72]){const w=ask(orders.card,base(),seed*31,k);if(w.length)cards.push(readCards([1,...w])[0])}
  const entry={...run.entry,site:seed%12,aim:[52,80,58,97,120,140,160,180,200,220,240,260][seed%12]}
  for(const tie of readTies(ask(tiesWords(entry,cards,cards.length-1)))){
   for(const shown of [tie,{...tie,gain:-1e6},{...tie,gain:1e6}]){
    const why=reason(shown,cards[tie.i],cards.at(-1))
    assert(why.text&&!/undefined|NaN/.test(why.text+why.sum),why.text+why.sum)
    if(why.sum){solve(why.sum);lines++;if((why.text+why.sum).length>longest.length)longest=why.text+': '+why.sum}else plain++
   }
   for(const at of [tie.up,tie.down])if(at)assert.equal(+sum(at).match(/= (−?)([\d,]+)/).slice(1).join('').replace('−','-').replaceAll(',',''),at.after[0]-at.bank)
  }
 }
 assert(lines>150&&plain>100)
 console.log('[foresight] sums='+lines+' plain='+plain+' longest="'+longest+'"')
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
     assert.deepEqual(seen.ties.map(t=>t.i),all.map((c,i)=>i).filter(i=>i!==at))
     for(const {i,gain} of seen.ties){assert.equal(gain,seen.after-seen.now-odds(all.with(i,blank))+odds(all.with(i,blank).with(at,blank)));figures++}
    }
    if(!s.reroll)break
   }
   take(s,s.choices[random(s.choices.length)])
  }
 }
 assert(packs>12&&ahead>packs)
 console.log('[foresight] packs='+packs+' figures='+figures+' known_when_opened='+ahead)
}
for(const t of threads)t.terminate()
