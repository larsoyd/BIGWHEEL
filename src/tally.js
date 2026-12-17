// One transport for the unchanging prize, its flight and the score it feeds.
export function tally(amount,fast=false,soft=false){
 const rank=[50,100,150,300,500,1000,2500].filter(v=>amount>=v).length
 const rate=fast?1.66:1
 const hold=(.52+.055*rank)/rate,flight=(soft?.075:.36+.024*rank)/rate
 const arrive=hold+flight
 const span=[.295,.346,.422,.525,.65,.79,.925,1.08][rank]/rate,end=arrive+span
 const count=Math.max(1,Math.min(amount,Math.round([7,9,12,16,20,25,31,38][rank]/rate)))
 const ticks=[]
 for(let i=0;i<count;i++){
  const u=(i+1)/count,x=i/Math.max(count-1,1)
  const at=arrive+span*x*(1.28-.28*x),value=Math.round(amount*u)
  const gear=Math.floor(u*(1+rank*.5))
  const pitch=(.762+.058*gear+.58*u+.23*rank/7*u)*[1.004,.99,1.017,.981,1.012][i%5]
  ticks.push({at,value,pitch,accent:i%4===0,gear,index:i})
 }
 if(count>1)ticks[count-1].at=end
 return {rank,amount,ticks,hold,flight,arrive,end:count>1?end:arrive+.052,fast,soft}
}
const clamp=v=>Math.min(1,Math.max(0,v))
export function readout(plan,time){
 let i=plan.ticks.length
 while(i>0&&plan.ticks[i-1].at>time)i--
 const last=plan.ticks[i-1],done=time>=plan.end
 const pulse=last?Math.exp(-(time-last.at)*(i===plan.ticks.length?10:48)):0
 const phase=done?'landed':time>=plan.arrive?'count':time>=plan.hold?'flight':'reveal'
 return {time,phase,flight:clamp((time-plan.hold)/plan.flight),value:last?.value??0,pulse,progress:i/plan.ticks.length,done,index:i}
}
export const drawerTime=plan=>plan.end+.018
export function sounds(plan){
 const {rank,ticks,end,hold,flight,arrive,soft}=plan,t=[]
 const emit=(sample,at,gain,rate=1,pan=0)=>t.push({sample,at,gain,rate,pan})
 if(!soft)emit(13,hold,.54+rank*.034,.51/flight,-.12)
 emit(14,arrive,.47+rank*.044,1.11-rank*.031,-.16)
 for(const {at,pitch,accent,index:i} of ticks){
  const u=(i+1)/ticks.length
  emit((i*5+rank)%8,at,(accent?.63:.44)+.1*u,pitch*.86,Math.sin(i*2.17)*.23-.13)
  if(rank>=3&&accent)emit(8,at,.26+.084*u,.82+u*.15)
  if(i%2===0)emit(15,at,.59+.19*u,.8+u*.29,-.08)
  if(rank>=4&&u>.52)emit(9,at+.009,.11+.085*u,pitch*.72,i%2?-.44:.44)
 }
 if(rank>=3)emit(10,arrive,.19+rank*.023,1.79/(end-arrive))
 emit(11,drawerTime(plan),.4+.03*rank,1.02-rank*.021)
 if(rank>=4)emit(12,end+.133,.54+(rank-4)*.085,1.16-(rank-4)*.043)
 return t
}
