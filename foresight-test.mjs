import assert from 'node:assert/strict'
import {Worker as Thread} from 'node:worker_threads'
import {ask} from './src/engine.js'
import {entryWords,listWords,move,orders,read,readCards,readTies,tiesWords} from './src/wire.js'
import {base,deal,known,offer,pack,sheet,take} from './src/dealt.js'
import {change,grip,percent,reason,sum} from './src/words.js'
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
 // a number that nothing changes
 if(/^[\d,]+ chips$/.test(line))return
 const [,all,total,rounded]=/^(.*)\u00a0=\u00a0(−?[\d,]+)( rounded)?$/.exec(line),head=/^(?:\(([^)]*)\)|(\d+(?:,\d{3})*))((?: [×÷] [\d½]+)*)/.exec(all)
 const add=t=>[...('+ '+t).matchAll(/([+−]) ([\d,]+)/g)].reduce((a,[,op,x])=>a+(op==='+'?1:-1)*n(x),0)
 let value=Math.max(0,add(head[1]??head[2]))
 for(const [,op,x] of head[3].matchAll(/([×÷]) ([\d½]+)/g))value=op==='×'?value*n(x):value/n(x)
 let pure=value
 value=25*Math.floor(value/25+.5)
 for(const [,op,x] of all.slice(head[0].length).matchAll(/(, at least|, at most|, rounded up to the next| \+| −) (\d+(?:,\d{3})*)/g)){
  const by=n(x),step=v=>op===' +'?v+by:op===' −'?v-by:op===', at least'?Math.max(v,by):op===', at most'?Math.min(v,by):Math.ceil(v/by)*by
  value=step(value);pure=step(pure)
 }
 assert.equal(value,total[0]==='−'?-n(total.slice(1)):n(total),line)
 assert.equal(pure!==value,!!rounded,line)
}
if(part===1){
 // What two cards pay together, each alone and without them, and the word for it
 const at=(...after)=>({face:75,hit:0,pick:0,turn:0,before:0,nudged:0,after,gap:Math.abs(after[0]-after[1]-after[2]+after[3]),bank:0,grow:0,mark:0,rust:0,plus:2,times:1,charge:1,halves:0,also:0,parts:[]})
 const word=(...after)=>{const t=at(...after),more=after[0]-after[1]-after[2]+after[3];return reason({gain:0,up:more>0?t:null,down:more<0?t:null},{parts:[]},{parts:[]}).text}
 // both take 50 of 75, and together no more than the 75
 assert.equal(word(0,25,25,75),'Their costs overlap')
 // both raise 75 to 500
 assert.equal(word(500,500,500,75),'Their gains overlap')
 // each alone costs, together they pay
 assert.equal(word(1200,25,50,75),'Miss on 75')
 // only one of them does anything alone
 assert.equal(word(75,25,75,75),'Miss on 75');assert.equal(word(75,500,75,75),'Miss on 75')
 // each alone helps, together they cost
 assert.equal(word(25,100,100,75),'Miss on 75')
 // Cards that act on another say what they do to it, and the odds agree that there is no more to it
 const rule=(needs,does,size)=>({needs,counts:0,does,size}),made=(k,...parts)=>({k,rank:0,face:k,parts}),opens=2**29
 // a landing that takes another before it says which kind, and so does one that only waits for a miss
 const when=(how,...facts)=>reason({gain:0,up:{...at(100,75,75,75),...how},down:null},{parts:facts.map(f=>rule(2**f,1,1))},{parts:[]}).text
 assert.equal(when({turn:1,before:1}),'Miss on 75, after a match');assert.equal(when({turn:1,before:2}),'Miss on 75, after a miss')
 assert.equal(when({turn:1,before:0}),'Miss on 75');assert.equal(when({turn:1,before:0},27),'Miss on 75, after a miss');assert.equal(when({turn:1,before:1},27),'Miss on 75, after a match')
 const other=made(7,rule(16,3,2),rule(2,1,6),rule(4,22,3)),blank=made(8),gains=other.parts.slice(0,2)
 const entry={...read(deal(7).run).entry,site:3,aim:78},chance=list=>ask([orders.odds,...entryWords(entry),...listWords(list)])[0]
 const twin={
  72:(list,i)=>list.with(i,blank),56:(list,i)=>list.with(i,made(7,...gains)),
  57:(list,i)=>list.with(i,made(7,...gains.map(p=>({...p,needs:1})),other.parts[2])),55:(list,i,by)=>list.with(by,made(9,...gains))
 }
 const told={72:['Stops working','Keeps it from working'],55:['Its gains count twice','Copies its gains'],56:['Loses its cost','Takes away its cost'],57:['Works on every spin','Makes it work on every spin']}
 let near=0
 for(const does of [55,56,57,72])for(let i=0;i<5;i++)for(let by=0;by<5;by++)if(i!==by){
  const list=Array(5).fill(blank).with(i,other).with(by,made(9,rule(opens,does,1))),acts=chance(list)===chance(twin[does](list,i,by))
  assert.equal(grip(i,by,other,list[by]),acts?told[does][0]:'',does+' at '+by+' and a card at '+i)
  assert.equal(grip(by,i,list[by],other),acts?told[does][1]:'');near+=acts
 }
 assert.equal(near,4*5)
 // it comes before the landing, and there is something in common even when the odds stay
 const same={gain:0,up:null,down:null},hurt={gain:-9e4,up:null,down:at(75,500,75,75)}
 assert.deepEqual(reason(same,other,blank),{text:'',sum:'',more:0});assert.equal(reason(same,other,blank,'Stops working').text,'Stops working')
 assert.equal(reason(hurt,other,blank,'Stops working').text,'Stops working. Miss on 75')
 assert.equal(reason({...same,gain:null},other,blank).text,'Too many outcomes to count')
 // a payout that no card changes is no sum
 assert.equal(sum({...at(75,75,75,75),bank:0}),'75 chips')
 // half a multiplier leaves the sum between two chips, unless a step after it settles the result
 const uneven={...at(800),face:225,plus:7},part=(does,amount)=>({by:0,does,amount}),flat=text=>text.replaceAll('\u00a0',' ')
 assert.equal(flat(sum(uneven)),'225 × 3½ = 800 rounded');assert.equal(flat(sum({...uneven,face:200})),'200 × 3½ = 700')
 assert.equal(flat(sum({...uneven,parts:[part(4,4)]})),'225 × 3½ + 100 = 900 rounded')
 assert.equal(flat(sum({...uneven,parts:[part(15,12)]})),'225 × 3½, rounded up to the next 600 = 1,200')
 assert.equal(flat(sum({...uneven,parts:[part(14,40)]})),'225 × 3½, at least 1,000 = 1,000');assert.equal(flat(sum({...uneven,parts:[part(28,20)]})),'225 × 3½, at most 500 = 500')
 let lines=0,plain=0,overlaps=0,longest=''
 for(let seed=1;seed<48;seed++){
  const run=read(deal(seed*31).run),cards=[run.offers[0]]
  for(const k of [seed%36,(seed*7+3)%36,36+seed%36,(seed*5)%72]){const w=ask(orders.card,base(),seed*31,k);if(w.length)cards.push(readCards([1,...w])[0])}
  const entry={...run.entry,site:seed%12,aim:[52,80,58,97,120,140,160,180,200,220,240,260][seed%12]}
  for(const tie of readTies(ask(tiesWords(entry,cards,cards.length-1)))){
   for(const shown of [tie,{...tie,gain:-1e6},{...tie,gain:1e6}]){
    const why=reason(shown,cards[tie.i],cards.at(-1))
    assert(!/undefined|NaN/.test(why.text+why.sum),why.text+why.sum);assert.equal(!why.text,!shown.up&&!shown.down&&Math.abs(shown.gain)<500)
    if(why.sum){
     // what the pair does beyond the two alone, and a word for two that do the same thing
     const [both,other,own,none]=(why.more>0?shown.up:shown.down).after,alone=[other-none,own-none]
     assert.equal(why.more,both-other-own+none)
     const costs=both<none&&alone.every(n=>n<0),gains=both>none&&alone.every(n=>n>0),same=why.more>0?costs:gains
     assert.match(why.text,!same?/^(Nudged )?([a-z]+ match|miss|Miss|[A-Z][a-z]+ match) on \d/:why.more>0?/^Their costs overlap$/:/^Their gains overlap$/);if(same)overlaps++
     solve(why.sum);lines++;if((why.text+why.sum).length>longest.length)longest=why.text+': '+why.sum}else plain++
   }
   for(const at of [tie.up,tie.down])if(at)assert.equal(+sum(at).match(/(?:^|=\u00a0)(−?)([\d,]+)(?: chips| rounded)?$/).slice(1).join('').replace('−','-').replaceAll(',',''),at.after[0]-at.bank)
  }
 }
 assert(lines>150&&plain>100&&overlaps>20,'overlaps='+overlaps)
 console.log('[foresight] sums='+lines+' plain='+plain+' overlaps='+overlaps+' longest="'+longest+'"')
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
 // before a run starts, each playstyle is judged by the third floor
 const third={...Object.fromEntries('site old aim mild held scars rerolls surplus nudges spins golds escapes nudged matches'.split(' ').map(k=>[k,0])),site:2,aim:58}
 for(let seed=1;seed<9;seed++){
  const s=deal(seed*4001)
  eye.prepare(s);await until(()=>!mind.busy,'the playstyles')
  for(const id of s.choices){
   const seen=eye.insight(s,id),odds=cards=>ask(orders.odds,entryWords(third),listWords(cards))[0]
   assert.deepEqual([seen.now,seen.after,seen.ties],[odds([{k:0,rank:0,face:0,parts:[]}]),odds([known(id)]),undefined]);figures+=2
  }
 }
 assert(packs>12&&ahead>packs)
 console.log('[foresight] packs='+packs+' figures='+figures+' known_when_opened='+ahead)
}
for(const t of threads)t.terminate()
