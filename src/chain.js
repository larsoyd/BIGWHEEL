import {treasures,marksAtSea} from './blacktide.js'
import {card,gifts,fusions,newRun,evaluate} from './run.js'
import {FIRST} from './foundry.js'
export const treasureBase=gifts.length+3+fusions.length
// The place of a card's model among all models. The hidden bonuses and pairs lie between the relics
export function piece(id){
 const {face,model}=card(id),i=treasures.findIndex(r=>r[0]===id)
 if(model>=FIRST)return model
 if(face!==undefined)return face<gifts.length?face:face+treasureBase-gifts.length
 return i<0?gifts.findIndex(r=>r[0]===id):treasureBase+i
}
const items=new Map()
gifts.forEach(([id,name],sample)=>items.set(id,{name,sample,icon:[piece(id)],source:[id]}))
fusions.forEach(([a,b,name],i)=>items.set('pair'+i,{name,sample:gifts.length+i,icon:[piece(a),piece(b)],artifact:gifts.length+3+i,source:[a,b]}))
for(const [i,name] of ['Match','Prism','Burnout','Mirror'].entries()){
 items.set(name.toLowerCase(),{name:i?name:'Suit match',sample:gifts.length+fusions.length+i,icon:[[0],[11],[17],[0]][i],source:[]})
}
// Keep the existing audio sprite and artifact offsets stable.
const tones=[1,8,17,5,14,34,16,3,4]
treasures.forEach(([id,name],i)=>items.set(id,{name,sample:tones[i],icon:[piece(id)],source:[id]}))
for(const [id,name,,i] of marksAtSea)items.set(id,{name:name+' slice',sample:tones[i],icon:[treasureBase+i],source:[],slice:true})
// What a floor remembers from earlier spins
for(const [i,id,name] of [[17,'grow','Raised numbers'],[18,'rust','Lowered numbers'],[16,'charge','Charged match']])items.set(id,{name,sample:i,icon:[i],source:[]})
const dealt=new Map()
function info(id){
 if(items.has(id))return items.get(id)
 if(!dealt.has(id)){
  const {name,face}=card(id)
  dealt.set(id,{name,sample:face<gifts.length?face:face*7%gifts.length,icon:[piece(id)],source:[id]})
 }
 return dealt.get(id)
}
// Every strip that a payout of this run can show
const common=[0,1,8,10,11,12,16,17,18],afloat=[0,1,3,5,6,...marksAtSea.map(m=>m[3])].map(i=>treasureBase+i)
export function plates(rel,sea){
 const pairs=[...items.values()].filter(v=>v.artifact!==undefined&&v.source.every(id=>rel.includes(id)))
 return [...new Set([...common,...rel.map(piece),...pairs.map(v=>v.artifact),...sea?afloat:[]])]
}
export function example(){
 return evaluate({...newRun(),floor:3,boost:2,rel:['small','echo','hunt']},1)
}
export function grants(rel){
 const labels={key:'+1 nudge',vip:'+150',extra:'+1 spin'}
 return rel.filter(id=>labels[id]).map(id=>({...items.get(id),id,sign:labels[id]}))
}
// The longest that a payout may take to add up, in seconds at normal speed
const LONG=4.3
const pause=(i,both)=>Math.max(.39,.692-.047*i)+(both?.095:0)
export function chainPlan(r,fast=false,revealRate=1){
 const steps=[],told=r?.steps??[]
 if(!told.some(({id})=>info(id).source.length||info(id).slice))return {steps,length:0}
 // Dealt relics tell their steps in order and with totals. The older rules add to the base,
 // multiply, round once and then add independent bonuses.
 const ready=told[0].total!==undefined
 const ordered=ready?told:['add','mul','extra'].flatMap(op=>told.filter(e=>e.op===op))
 const whole=ordered.reduce((sum,e,i)=>sum+pause(i,info(e.id).source.length===2),0)
 const speed=(fast?1.64:1)*revealRate*Math.max(1,whole/LONG)
 let value=r.n,at=0
 for(const [i,event] of ordered.entries()){
  const {op,id,amount}=event,about=info(id),from=value
  const sign=event.sign??(op==='mul'?'×':'+')+amount
  value=event.total??(op==='mul'?value*amount:value+amount)
  const round=ready?!!event.round:op==='mul'&&ordered[i+1]?.op!=='mul'&&!Number.isInteger(value)
  if(round&&!ready)value=Math.round(value)
  const duration=pause(i,about.source.length===2)/speed
  const strength=Math.min(1,i*.2)
  const rate=(fast?1.09:1)*(.94+.087*Math.min(i,9))
  steps.push({...event,...about,from,sign,total:value,round,at,duration,rate,strength})
  at+=duration
 }
 return {steps,length:at,fast}
}
export function chainCues(plan){
 const cues=[]
 for(const [j,event] of plan.steps.entries()){
  const {at,duration,sample,rate,strength}=event,pan=j%2?.2:-.2
  const hit=at+duration*.156
  cues.push({sample,at:hit,gain:.81+.19*strength,rate,pan,lead:true})
  cues.push({sample:gifts.length+fusions.length+4,at,gain:.26+.15*strength,rate:.38/duration,pan:-pan})
  // Slot 47 was the duplicate sub hit. payoutCues supplies a recorded latch on the lead.
  if(j>1)cues.push({sample:gifts.length+fusions.length+6,at:hit+.023,gain:.34+.21*strength,rate,pan:-pan})
  if(j===plan.steps.length-1)cues.push({sample:gifts.length+fusions.length+7,at:at+duration*.47,gain:.31+.24*strength,rate:.37/(duration*.53),pan:0})
 }
 return cues
}
export function activeSteps(plan,time){
 const active=[]
 for(let i=0;i<plan.steps.length;i++){
  const step=plan.steps[i],progress=(time-step.at)/step.duration
  if(progress<0)break
  if(progress<1.17)active.push({step,i,progress})
 }
 return active
}
export const unit=x=>Math.min(1,Math.max(0,x))
export function smooth(x){x=unit(x);return x*x*(3-2*x)}
export function exitDuration(fast,preview){return preview?.92:fast?.39:.63}

// Use the end of the flight to warm the score plate. Ease all the way
// back to its resting state before the counter hands control back.
export function scoreLight(plan,counter,room){
 const release=smooth((counter.time-plan.end-.045)/(room-.045))
 return smooth((counter.flight-.54)/.46)*(1-release)
}
