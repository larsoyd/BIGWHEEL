// Seconds on the existing counter clock. The cursor belongs to one award.
// The title "Supernova!" remains exclusive to the 3,200 preview in main.
export const novaTime=plan=>plan.rank===7?plan.hold*.28:Infinity
export function awardCues(emit,index,plan,steps,loss){
 let cursor=0,revealed=false,burst=false
 const reveal=steps.length?steps.at(-1).at+steps.at(-1).duration:0
 const burstAt=novaTime(plan)
 return elapsed=>{
  if(loss)return
  while(cursor<steps.length){
   const s=steps[cursor]
   if(elapsed<s.at+s.duration*.156)break
   emit('step',cursor++,s.strength)
  }
  const age=elapsed-reveal
  if(age<0)return
  if(!revealed){
   revealed=true
   emit(Number.isFinite(burstAt)?'gather':index===0?'gold':steps.length?'final':'wedge',index,plan.amount)
  }
  if(!burst&&Number.isFinite(burstAt)&&age>=burstAt){
   burst=true;emit('nova',index,plan.amount)
  }
 }
}
