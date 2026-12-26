import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {deal,offer,pack,sheet} from './src/dealt.js'
import {read,write} from './src/wire.js'
import {models} from './src/casts.js'
import * as g from './src/run.js'
import {chainCues,chainPlan,example,piece,plates} from './src/chain.js'
import {FIRST,made,SPARE} from './src/foundry.js'

// Every payout of a dealt run as the screen tells it, from the wedge to the chips won or lost
const art=file=>JSON.parse(readFileSync(new URL('./art/'+file+'.json',import.meta.url)))
const names=['rig','artifacts','treasures','newcomers'].flatMap(file=>art(file).names)
const exists=k=>k>=FIRST?made(k).words.length>SPARE.length:!!names[k]
const samples=art('chain').length
const dice=seed=>()=>{
 seed=seed+0x6d2b79f5|0
 let t=Math.imul(seed^seed>>>15,1|seed)
 t=t+Math.imul(t^t>>>7,61|t)^t
 return ((t^t>>>14)>>>0)/2**32
}
let told=0,longest=0,most=0,lost=0
const seen=new Set()
function check(s){
 const r=s.prev
 if(!r||r.skull)return
 for(const fast of [false,true])for(const rate of [1,1.1]){
  const plan=chainPlan(r,fast,rate)
  if(!plan.steps.length){assert.equal(plan.length,0);assert(r.steps.every(e=>e.id==='match'||['grow','rust','charge'].includes(e.id)),r.steps.map(e=>e.id).join());continue}
  let value=r.n,last=-1
  assert.deepEqual(plan.steps.map(e=>e.id),r.steps.map(e=>e.id),'steps keep the order in which the rules count')
  for(const [i,step] of plan.steps.entries()){
   assert.equal(step.from,value);assert.equal(step.total,r.steps[i].total);assert.equal(step.sign,r.steps[i].sign)
   assert(step.at>last&&step.duration>.04&&step.name,step.id);last=step.at;value=step.total
   assert(step.icon.length&&step.icon.every(exists),step.id+' has no model');assert(step.sample>=0&&step.sample<samples)
   assert(step.rate<=1.9&&step.strength<=1)
   if(g.card(step.id).face!==undefined){
    assert.deepEqual(step.source,[step.id]);assert.equal(step.icon[0]>=FIRST?step.icon[0]:names[step.icon[0]],s.rules>3?g.card(step.id).model:models[g.card(step.id).face]);assert.equal(step.name,g.card(step.id).name)
   }
   seen.add(step.id.includes('_')?'card':step.id)
  }
  assert.equal(value,s.bank-r.before.bank)
  assert(plan.length<=4.4/(fast?1.64:1)/rate,'too long: '+plan.length)
  const cues=chainCues(plan)
  assert(cues.every(c=>c.at>=0&&c.at<=plan.length&&c.gain>0&&c.rate>0&&c.sample<samples))
  longest=Math.max(longest,plan.length);most=Math.max(most,plan.steps.length)
 }
 if(s.bank<r.before.bank)lost++
 told++
}
for(let seed=0;seed<10;seed++){
 const rng=dice(seed*31+7),random=n=>Math.floor(rng()*n)
 let s=deal(random(2**50))
 g.pick(s,s.choices[random(3)])
 for(let n=0;n<200&&!['won','lost'].includes(s.phase);n++){
  if(s.phase==='clear'||s.phase==='passage'){offer(s,pack(s));continue}
  if(s.phase==='draft'){g.pick(s,s.choices[random(s.choices.length)]);continue}
  const by=[-1,1].filter(d=>g.preview(s,d).valid)
  if(s.phase!=='ready'){s=g.shove(s,by[0]);check(s);continue}
  if(g.secured(s)){g.cashOut(s);continue}
  if(sheet(s).veiled)s=g.glimpse(s,random)
  const tries=Array.from({length:4},()=>g.launch(s,random)).sort((a,b)=>b.bank-a.bank)
  s=tries[0];check(s)
 }
}
// a crowd of cards that fire at once stays short, and counts, costs and marked wedges count too
const rule=(does,size=1,needs=1)=>({needs,counts:0,does,size}),blank=read(deal(3).run)
for(const extra of [[],[rule(43,1)],[rule(43,2)],[rule(43,3)]]){
 const build=[{k:100,rank:0,face:72,parts:[rule(7,1),rule(8,1),rule(30,1),...extra]},...Array.from({length:11},(_,k)=>({k,rank:0,face:k,parts:[rule(1),rule(3),rule(4),rule(22)]}))]
 let s=g.recover({state:{rules:3,run:write({...blank,seed:900+extra.length+(extra[0]?.size??0),stage:2,build:build.slice(0,11),offers:[build[11]],picks:1,entry:{...blank.entry,site:9}}),met:[],boost:0,best:0,wins:0}})
 assert.equal(s.rules,3)
 g.pick(s,s.choices[0])
 for(const wedge of [1,5,8,11])if(s.phase==='ready'){s.boost=g.symbol(wedge);s=g.launch(s,n=>n===256?255:wedge);check(s)}
}
assert(most>=30&&longest>3,'most='+most+' longest='+longest);assert(lost>0)
for(const id of ['card','match','grow','rust','charge','cache','cannon','saber'])assert(seen.has(id),'never saw '+id)

// pictures that a payout can need are unpacked before it
const s=deal(5);g.pick(s,s.choices[0])
const list=plates(s.cards,true)
assert(s.cards.every(id=>list.includes(piece(id))));assert([16,17,18].every(i=>list.includes(i)));assert.equal(new Set(list).size,list.length)
assert.deepEqual(chainPlan(example()).steps.map(e=>e.sign),['+100','×2','×3'])
console.log('[cascade] ok payouts='+told+' most='+most+' longest_s='+longest.toFixed(2)+' lost='+lost)
