const idle=()=>new Promise(done=>window.requestIdleCallback?requestIdleCallback(done,{timeout:34}):requestAnimationFrame(done))
export const painted=()=>new Promise(done=>requestAnimationFrame(done))
// makes things before they are shown, a few ms at a time, a failed piece is left to its first use
export async function ahead(pieces,{turn=idle,clock=()=>performance.now(),slice=3}={}){
 let made=0,end=-Infinity
 const failed=[]
 for(const piece of pieces){
  if(clock()>=end){await turn();end=clock()+slice}
  try{
   const wait=piece()
   if(wait)await wait
   made++
  }catch(e){failed.push(e.message)}
 }
 if(failed.length)console.warn('[ready] made='+made+' failed='+failed.length+' first="'+failed[0]+'"')
 return {made,failed}
}
