import assert from 'node:assert/strict'
import {Worker as Thread} from 'node:worker_threads'
import {ask} from './src/engine.js'
import {entryWords,listWords,move,orders,read,readCards,readTies,tiesWords} from './src/wire.js'
import {base,deal,known,offer,pack,sheet,take} from './src/dealt.js'
import {change,grip,lines,pairing,percent} from './src/words.js'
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
if(part===1){
 const rule=(needs,does,size=1)=>({needs,counts:0,does,size}),made=(k,...parts)=>({k,rank:0,face:k,parts}),opens=2**29
 // The bank after a landing with both, without the new card, the owned one or both
 const at=(after,more)=>({face:75,hit:0,pick:0,turn:0,before:0,nudged:0,bank:0,after,all:after.slice(0,2),gap:0,parts:[],...more})
 const helps=(after,gap,more)=>({gain:0,up:at(after,{gap,...more}),down:null}),harms=(after,gap,more)=>({gain:0,up:null,down:at(after,{gap,...more})})
 const plain=made(1,rule(1,1)),mine=made(2,rule(4,3,2),rule(2,22,4)),says=(tie,own=mine,card=plain,held)=>{
  const e=pairing({i:0,...tie},own,card,held)
  return e&&[e.way,e.effect,e.when,e.sum,e.big,e.small].join('|')
 }
 // a landing paid what the bank gained there, and the card is worth the difference
 assert.equal(says(helps([1200,600,0,0],600,{bank:500})),'gain|Misses pay ×3|Miss on 75|700 instead of 100|+600|chips')
 assert.equal(says(harms([400,1600,0,0],1200,{bank:500,hit:1})),'cost|Matches cost 100 chips|Heart on 75|−100 instead of 1,100|−1,200|chips')
 // the numbers count everything owned, the choice of a landing only the two
 assert.equal(says(helps([1200,600,0,0],600,{bank:500,all:[5000,1000]})),'gain|Misses pay ×3|Miss on 75|4,500 instead of 500|+4,000|chips')
 assert.equal(says({gain:0,up:at([900,300,0,0],{gap:600}),down:at([100,600,0,0],{gap:500,all:[100,9000]})}).split('|')[4],'+600')
 // of a good and a bad landing the bigger one is told
 const good=at([900,300,0,0],{gap:600}),bad=at([100,600,0,0],{gap:500})
 assert.equal(says({gain:0,up:good,down:bad}).split('|')[4],'+600');assert.equal(says({gain:0,up:at([700,300,0,0],{gap:400}),down:bad}).split('|')[4],'−500')
 // the bigger one is mostly the card's own work here, so it says little about the two
 assert.equal(says({gain:0,up:at([9000,300,0,0],{gap:600}),down:bad}).split('|')[4],'−500')
 assert.equal(says(helps([1000,0,0,0],225)),null);assert.equal(says(helps([1000,0,0,0],250)).split('|')[4],'+1,000')
 // the line that paid there is the one to read, whatever its sign
 assert.equal(says(helps([200,100,0,0],100,{hit:1,parts:[{by:0,does:22,amount:4}]})).split('|')[1],'Matches cost 100 chips')
 assert.equal(says(harms([100,200,0,0],100,{parts:[{by:0,does:3,amount:2}]})).split('|')[1],'Misses pay ×3')
 assert.equal(says(helps([200,100,0,0],100,{parts:[{by:1,does:22,amount:4}]})).split('|')[1],'Misses pay ×3','another card paid that')
 // where nothing of it paid, it may have moved the numbers
 assert.equal(says(helps([200,100,0,0],100),made(3,rule(2,3,1),rule(opens,82,2))).split('|')[1],'Skulls move 2 wedges with every spin')
 // of two lines that do the same, the one that can count there
 const twice=made(4,rule(2**12,4,1),rule(2,4,2),rule(4,4,3)),both=(more)=>says(helps([200,100,0,0],100,{parts:[{by:0,does:4,amount:2}],...more}),twice).split('|')[1]
 assert.equal(both({turn:0,hit:1}),'Your first spin gives 25 bonus chips');assert.equal(both({turn:1,hit:1}),'Matches give 50 bonus chips');assert.equal(both({turn:1}),'Misses give 75 bonus chips')
 const pushed=made(5,rule(2**17,3),rule(2**13,3,2));assert.equal(says(helps([200,100,0,0],100,{parts:[{by:0,does:3,amount:2}]}),pushed).split('|')[1],'Your last spin pays ×3')
 // what only helps or hurts from the next spin on is no reason for this one
 const slow=made(6,rule(2,7,2),rule(2**7,1,3),rule(2,30,1)),fired={hit:1,parts:[{by:0,does:7,amount:2},{by:0,does:30,amount:1},{by:0,does:1,amount:3}]}
 for(const all of [[200,100],[100,200]])assert.equal(says(helps([200,100,0,0],100,{...fired,all}),slow).split('|')[1],'Numbers up to 50 pay 75 more')
 assert.equal(says(helps([200,100,0,0],100,{hit:1,turn:1,before:1}),slow).split('|')[1],'Matches raise every number by 50 for this floor')
 // when it happens
 const when=(more,...facts)=>says(helps([200,100,0,0],100,more),mine,made(1,...facts.map(f=>rule(2**f,1)))).split('|')[2]
 assert.equal(when({hit:1,pick:1,face:1000}),'Diamond on 1,000');assert.equal(when({nudged:1}),'Miss on 75, nudged')
 assert.equal(when({turn:2}),'Miss on 75');assert.equal(when({turn:2},16),'Miss on 75, spin 3')
 assert.equal(when({turn:4,parts:[{by:1,does:1,amount:1}]},13),'Miss on 75, last spin');assert.equal(when({turn:3},13),'Miss on 75, spin 4')
 assert.equal(when({turn:1,before:1}),'Miss on 75, after a match');assert.equal(when({turn:1,before:2}),'Miss on 75, after a miss')
 assert.equal(when({turn:1},27),'Miss on 75, after a miss');assert.equal(when({turn:1,before:1},27),'Miss on 75, after a match')
 // a card that acts on another says what it does to it, with or without a landing that shows it
 const quiet={gain:-9e5,up:null,down:null}
 assert.equal(says(harms([100,600,0,0],500),mine,plain,72),'cost|Stops working|Miss on 75|100 instead of 600|−500|chips')
 assert.equal(says(quiet,mine,plain,72),'cost|Stops working|||Off|');assert.equal(says(quiet,mine,plain,55),'gain|Its gains count twice|||×2|gains')
 // nudges do nothing at a single landing, but a card that needs one is glad of another
 const giver=made(3,rule(opens,5)),taker=made(4,rule(2**17,3)),fewer=made(5,rule(opens,24))
 assert.equal(says(quiet,taker,giver),'gain|Nudged spins pay ×2|One more nudge to use it with||+1|nudge')
 assert.equal(says(quiet,giver,taker),'gain|One more nudge on every floor|This card can use it||+1|nudge')
 assert.equal(says(quiet,taker,fewer),'cost|Nudged spins pay ×2|One nudge less to use it with||−1|nudge')
 assert.equal(says(quiet,fewer,taker),'cost|One nudge less on every floor|This card needs nudges||−1|nudge')
 assert.equal(says(quiet,giver,giver),null);assert.equal(says(quiet),null)
 const other=made(7,rule(16,3,2),rule(2,1,6),rule(4,22,3)),blank=made(8),gains=other.parts.slice(0,2)
 const entry={...read(deal(7).run).entry,site:3,aim:78},chance=list=>ask([orders.odds,...entryWords(entry),...listWords(list)])[0]
 const twin={
  72:(list,i)=>list.with(i,blank),56:(list,i)=>list.with(i,made(7,...gains)),
  57:(list,i)=>list.with(i,made(7,...gains.map(p=>({...p,needs:1})),other.parts[2])),55:(list,i,by)=>list.with(by,made(9,...gains))
 }
 let near=0
 for(const does of [55,56,57,72])for(let i=0;i<5;i++)for(let by=0;by<5;by++)if(i!==by){
  const list=Array(5).fill(blank).with(i,other).with(by,made(9,rule(opens,does,1))),acts=chance(list)===chance(twin[does](list,i,by))
  assert.equal(grip(i,by,other,list[by]),acts?does:0,does+' at '+by+' and a card at '+i)
  assert.equal(grip(by,i,list[by],other),acts?-does:0);near+=acts
 }
 assert.equal(near,4*5)
 // over real relics it is always one of the owned card's own lines, with the signs and sums that fit
 const seen={chips:0,nudge:0,nothing:0}
 for(let seed=1;seed<48;seed++){
  const run=read(deal(seed*31).run),cards=[run.offers[0]]
  for(const k of [seed%36,(seed*7+3)%36,36+seed%36,(seed*5)%72]){const w=ask(orders.card,base(),seed*31,k);if(w.length)cards.push(readCards([1,...w])[0])}
  const entry={...run.entry,site:seed%12,aim:[52,80,60,97,120,140,160,180,200,220,240,260][seed%12]}
  for(const tie of readTies(ask(tiesWords(entry,cards,cards.length-1)))){
   const own=cards[tie.i],e=pairing(tie,own,cards.at(-1))
   if(!e){seen.nothing++;continue}
   assert(!/undefined|NaN/.test(Object.values(e).join()),JSON.stringify(e));assert(lines(own.parts,own.k>99).some(l=>l.text===e.effect))
   assert.equal(e.big[0],e.way==='gain'?'+':'−')
   seen[e.small]++
   if(e.small!=='chips')continue
   const [now,then]=e.sum.split(' instead of ').map(t=>+t.replace('−','-').replaceAll(',',''))
   assert.equal(now-then,+e.big.replace('−','-').replaceAll(',',''))
   assert([tie.up,tie.down].some(t=>t&&t.all[0]-t.bank===now&&t.all[1]-t.bank===then))
  }
 }
 assert(seen.chips>60&&seen.nudge&&seen.nothing>10,JSON.stringify(seen))
 console.log('[foresight] pairs '+Object.entries(seen).map(([k,v])=>k+'='+v).join(' '))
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
 const third={...Object.fromEntries('site old aim mild held scars rerolls surplus nudges spins golds escapes nudged matches'.split(' ').map(k=>[k,0])),site:2,aim:60}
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
