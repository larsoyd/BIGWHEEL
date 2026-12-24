// One transport for the unchanging prize, its flight and the score it feeds.
export function tally(amount,fast=false,soft=false,revealRate=1){
 const loss=amount<0,size=Math.abs(amount)
 const rank=[50,100,150,300,500,1000,2500].filter(v=>size>=v).length
 const rate=fast?1.66:1
 // Move the first chip up without losing count ticks or crowding the bells.
 const reveal=rate*revealRate
 const hold=(.52+.055*rank)/reveal,flight=(soft?.075:.36+.024*rank)/reveal
 const arrive=hold+flight
 const span=[.295,.346,.422,.525,.65,.79,.925,1.08][rank]/rate,end=arrive+span
 const count=Math.max(1,Math.min(size,Math.round([7,9,12,16,20,25,31,38][rank]/rate)))
 const ticks=[]
 for(let i=0;i<count;i++){
  const u=(i+1)/count,x=i/Math.max(count-1,1)
  const at=arrive+span*x*(1.28-.28*x),value=(loss?-1:1)*Math.round(size*u)
  const gear=Math.floor(u*(1+rank*.5))
  const pitch=(loss?1.24-.045*gear-.42*u:.762+.058*gear+.58*u+.23*rank/7*u)*[1.004,.99,1.017,.981,1.012][i%5]
  ticks.push({at,value,pitch,accent:i%4===0,gear,index:i})
 }
 if(count>1)ticks[count-1].at=end
 return {rank,amount,loss,ticks,hold,flight,arrive,end:count>1?end:arrive+.052,fast,soft}
}
const clamp=v=>Math.min(1,Math.max(0,v))
export function readout(plan,time){
 let i=plan.ticks.length
 while(i>0&&plan.ticks[i-1].at>time)i--
 const last=plan.ticks[i-1],done=time>=plan.end
 const pulse=last?Math.exp(-(time-last.at)*(i===plan.ticks.length?10:48)):0
 // Keep the contact visible between ticks without changing the payout clock.
 const impact=plan.soft||!last?0:Math.max(Math.exp(-11*(time-plan.arrive)),pulse*(.56+.04*plan.rank))
 const phase=done?'landed':time>=plan.arrive?'count':time>=plan.hold?'flight':'reveal'
 return {time,phase,flight:clamp((time-plan.hold)/plan.flight),value:last?.value??0,pulse,impact,progress:i/plan.ticks.length,done,index:i}
}
export const drawerTime=plan=>plan.end+.018
// A larger award physically runs the dispenser longer. Preserve the old
// small-throw positions, followed by three pairs of Neon and ship drawers.
export const drawerSample=(variation,sea,rank=0)=>{
 if(rank<3)return sea?15:11+(variation&1)
 return (rank>=7?20:rank>=5?18:16)+Number(sea)
}
export const drawerGain=rank=>.84+.038*rank
export function sounds(plan,variation=0,sea=false){
 const {rank,ticks,end,hold,flight,arrive,soft}=plan,t=[]
 const emit=(sample,at,gain,rate=1,pan=0)=>t.push({sample,at,gain,rate,pan})
 if(!soft){
  const sample=plan.fast?23:rank>=4?13:22
  const duration=plan.fast?.26:sample===13?.51:.39
  emit(sample,hold,.39+rank*.014,duration/flight,-.12)
 }
 emit(14,arrive,.39+rank*.022,1,-.06)
 // A full cycle visits eight separate teeth. Change the starting tooth and
 // direction on subsequent throws without transposing the whole mechanism.
 for(const {at,accent,index:i} of ticks){
  const u=(i+1)/ticks.length
  const tooth=(i*(variation&1?3:5)+rank+variation)&7
  emit(tooth,at,(accent?.36:.25)+.092*u,.973+.05*u+.003*(tooth-3),Math.sin(i*2.17)*.21)
  if(i%4===2&&i<ticks.length-1)emit(8+((i>>2)&1),at+.007,.135+.035*u,.97+.04*u,i%8===2?-.33:.33)
 }
 if(rank>=5){
  const span=end-arrive
  const length=plan.fast?.55:.82
  const rate=Math.max(.9,length/span)
  emit(plan.fast?25:24,arrive+Math.max(0,(span-length/rate)*.56),.205+.024*(rank-5),rate)
 }
 if(rank>=3)emit(10,end-Math.min(.41,end-arrive),.15+.013*rank,1)
 // One rendered key, drawer, bill carriage, bell and tray. No parallel slam.
 emit(drawerSample(variation,sea,rank),drawerTime(plan),drawerGain(rank))
 return t
}
