import {sounds} from './tally.js'
import {chainCues} from './chain.js'
import {novaTime} from './awardCues.js'
import {lean} from './signs.js'
// Each reveal gets one pre-rendered continuation after the physical lock.
// Choose an edit for the size of the throw, never pitch the cabinet up.
export function landing(plan,show,variation){
 if(show.kind==='out'||plan.amount<=0)return null
 if(plan.rank===7)return ['nova',.57]
 if(show.kind==='royal'||show.jackpot)return ['vault',.48]
 if(plan.rank>=4||show.big)return ['big',.64]
 if(show.match||show.kind==='match')return ['match',.59]
 return plan.rank>=2?['raise'+(variation%2),.558]:['chip'+(variation%3),.49]
}
const ascent=[.405,.568,.730,.892]
// All times relative to the instant the wheel lands. One clock for the chain and the bank.
export function payoutCues(plan,chain,show,variation=0,sea=false){
 const {kind,big,match,jackpot,choir,scratch}=show
 const start=chain.length
 const list=chainCues(chain).map(event=>({...event,bank:'chain',gain:event.gain*(event.lead?.355:.47)}))
 const add=(bank,sample,when,gain,rate=1,pan=0)=>list.push({bank,sample,at:start+when,gain,rate,pan})
 if(kind==='out'){
  add('deck','fail',0,.59,.77)
  add('deck','slam',0,.72,.86)
  return list
 }
 const leads=list.filter(c=>c.lead)
 leads.forEach(({at},i)=>{
  if(lean(chain.steps[i].sign)==='cost'){list.push({bank:'loss',sample:'step',at,gain:.62,rate:1-.03*Math.min(i,4),pan:0});return}
  list.push({bank:'impact',sample:i===0?'link0':'link1',at,gain:.55+.056*Math.min(i,5),rate:1,pan:0})
  list.push({bank:'landing',sample:'step'+(i<4?i:2+i%2),at,gain:.355+.056*Math.min(i,4),rate:1,pan:0})
 })
 // Chips that go make low, falling sounds of their own. No bell, drawer or coin of a win joins in
 if(plan.loss){
  add('loss','land',0,.86+.03*plan.rank)
  for(const {at,index,pitch} of plan.ticks)add('loss','fall'+(index*(variation&1?3:1)&3),at,.36+.12*(1-index/plan.ticks.length),pitch,Math.sin(index*2.17)*.3)
  add('loss','settle',plan.end,.6)
  return list.sort((a,b)=>a.at-b.at)
 }
 const burst=novaTime(plan)
 if(Number.isFinite(burst)){
  add('impact','unlock',0,.70)
  add('impact','nova',burst,1.35)
 }else if(big||kind==='royal')add('impact','vault',0,jackpot?1.04:.88+.019*plan.rank)
 else if(match||plan.rank>=2)add('impact',match?'match':'punch',0,.83)
 else add('impact','key',0,.69)
 const motion=landing(plan,show,variation)
 if(motion)add('landing',motion[0],Number.isFinite(burst)?burst:0,motion[1])
 if(kind==='royal'&&choir)add('anthem',0,0,Number.isFinite(burst)?.292:.321,plan.fast?1.37:1)
 else if(kind==='royal')add('deck','jack',0,.23)
 if(kind==='royal'&&big)add('foil',jackpot?'hall':'claps',.132,Number.isFinite(burst)?.082:jackpot?.148:.127)
 if(scratch)add('scratch',0,0,.145)
 // Let the floor, diamond bells or choir-off melody carry the climb if present.
 // Otherwise answer the choir on three or four accelerating ratchet teeth.
 if(plan.amount>=500&&kind==='royal'&&choir&&!show.marked){
  const n=Number.isFinite(burst)?4:3
  for(let i=0;i<n;i++){
   const u=n===4?ascent[i]:.4+i*.21
   const tooth=plan.ticks[Math.round((plan.ticks.length-1)*u)]
   add('chimes',(sea?'sea-':'')+'rise'+i,tooth.at,(.276+i*.071)*(sea?.9:1)*(plan.fast?.84:1))
  }
 }
 for(const hit of sounds(plan,variation,sea))list.push({...hit,bank:'meter',at:start+hit.at})
 return list.sort((a,b)=>a.at-b.at)
}
export function envelope(length){
 return {attack:Math.min(.00045,length*.1),fade:Math.min(length*.2,length>.4?.085:.018)}
}
