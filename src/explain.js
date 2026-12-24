// Reconstruct the same hypothetical floor as the pair search in verified/bond-test.mjs.
// Only run on expansion. Never modify the player's build or advance the live game.
import {coming} from './foresight.js'
import {guess,move,read,report,write} from './wire.js'
import {coin,known,ladder,nameOf} from './dealt.js'

const fmt=new Intl.NumberFormat('en-US').format
const signed=n=>(n>0?'+':'')+fmt(n)
const blank={k:0,rank:0,face:0,parts:[]}
function replay(s,id,t,remove=0){
 // For a two-spin example the solver doesn't export the preceding wedge.
 if(t.before)return null
 const r=read(s.run),at=s.cards.indexOf(id)
 if(at<0||r.stage!==1||r.build[at]?.k!==known(id).k)return null
 const source=r.build[at],replacement=remove?{...source,parts:source.parts.filter(p=>p.does!==remove)}:blank
 const words=move('rise',write({...r,build:r.build.with(at,replacement),offers:[],lives:1,play:{...r.play,phase:6}}))
 if(!words.length)return null
 const run=read(words),m=run.play.now,turn=t.turn
 const before={...m,turn,beat:turn,left:m.left-turn*report(words).pace,bank:t.bank/coin,nudges:turn===3?0:m.nudges}
 const now={...before,nudges:Math.max(0,before.nudges-t.nudged)}
 const play={...run.play,now,before,rest:0,phase:0,fate:0}
 return guess(write({...run,play}),t.wedge,t.pick,!!t.nudged)
}
function trace(s,spin,bank,target){
 if(!spin||spin.bank!==bank)return null
 const steps=ladder(spin,{who:i=>s.cards[i],dead:false,first:0,from:bank})
 if((steps.at(-1)?.total??spin.face)!==target-bank)return null
 return steps
}
function account(spin,steps){
 let total=spin.face
 const rows=['Wheel '+fmt(total)+(spin.hit?'':' (miss)')]
 for(const step of steps){
  const change=step.total-total
  total=step.total
  if(!change)continue
  const name=nameOf(step.id)
  const share=spin.parts.filter(p=>p.does===13)
  if(step.op==='bank'&&change>0&&share.length===1){
   const rate=Math.min(10,share[0].amount)*10
   rows.push(name+' adds '+rate+'% of '+fmt(spin.bank)+(spin.bank*rate!==change*100?', rounded down to the nearest 25':'')+' ('+signed(change)+')')
  }else rows.push(name+' '+step.sign+(step.round?' rounded':'')+' → '+fmt(total))
 }
 return rows.join('<br>')
}
// Add just the inspected offer to a copy. Its slot also identifies it in the payout trace.
function projected(s,id){
 if(s.phase!=='draft'||!s.choices.includes(id))return s
 const r=read(s.run)
 return {...s,cards:[...s.cards,id],run:write({...r,stage:1,entry:coming(s),build:[...r.build,known(id)],offers:[]})}
}
export function explain(state,id,e){
 const s=projected(state,id)
 const t=e.landing,other=nameOf(e.id),selected=known(id)
 const before=replay(s,id,t),withSteps=trace(s,t,t.bank,t.all[0]),withoutSteps=trace(s,before,t.bank,t.all[1])
 const lines=[]
 if(before&&withoutSteps&&before.face!==t.face){
  const shift=selected.parts.find(p=>p.does===80)
  lines.push(shift?selected.name+' shifts numbers by '+shift.size+' wedges.':'The same wedge changes from '+fmt(before.face)+' to '+fmt(t.face)+'.')
 }
 if(withSteps&&withoutSteps){
  const matchRule=selected.parts.find(p=>p.does===11)
  const noMatch=matchRule&&t.hit&&t.parts.some(p=>p.does===11)?replay(s,id,t,11):null
  if(noMatch&&!noMatch.hit&&noMatch.face===t.face){
   const rule=selected.lines[selected.parts.indexOf(matchRule)].text
   lines.push(rule+'. The match doubles '+fmt(t.base)+' to '+fmt(2*t.base)+'.')
  }
  for(const key of [id,e.id]){
   const source=known(key),index=s.cards.indexOf(key)
   const active=source.parts.flatMap((part,j)=>{
    if(![t,before].some(spin=>spin.parts.some(q=>q.by===index&&q.does===part.does)))return []
    if(source.parts.filter(p=>p.does===part.does).length!==1)return []
    if(part.does===11)return []
    return [source.lines[j].text]
   })
   if(active.length)lines.push('<b>'+source.name+'</b>'+active.join('<br>'))
  }
  lines.push('<b>Without · '+e.without+'</b>'+account(before,withoutSteps))
  lines.push('<b>With · '+e.withCard+'</b>'+account(t,withSteps))
  const last=withSteps.at(-1)
  if(last?.id===e.id&&last.op==='bank'&&!withoutSteps.some(step=>step.id===e.id)){
   const subtotal=withSteps.at(-2)?.total??t.face,extra=last.total-subtotal
   lines.push(signed(subtotal-(t.all[1]-t.bank))+' before the bank effect, then '+signed(extra)+' from '+other+'.')
  }
 }else{
  // Exact isolated comparison when the complete counterfactual cannot be replayed.
  const [both,otherOnly,selectedOnly,neither]=t.after
  lines.push(other+' · '+e.effect+'.')
  lines.push('<b>Just these two cards</b>Neither '+fmt(neither-t.bank)+' · Both '+fmt(both-t.bank)+'<br>'+selected.name+' alone '+fmt(selectedOnly-t.bank)+'<br>'+other+' alone '+fmt(otherOnly-t.bank))
  if(withSteps)lines.push('<b>Full build · '+e.withCard+'</b>'+account(t,withSteps))
 }
 lines.push('<b>Full build change</b>'+e.withCard+' − '+(e.without.startsWith('−')?'('+e.without+')':e.without)+' = '+e.big+' chips')
 return lines.map(line=>'<div>'+line+'</div>').join('')
}
