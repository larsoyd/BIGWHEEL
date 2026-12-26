// Finds breaks in the way of things from the frames of a trace, whatever the rate they came at
// How hard a thing may set off from rest, in pixels a second each second
const PUSH=70000
const SEEN=.03,FAST=19,SHORT=.05,LANES=['x','y','w','h']
const middle=list=>{const all=[...list].sort((a,b)=>a-b);return all.length?all[all.length>>1]:0}
const near=(all,i,own)=>[i-3,i-2,i-1,i+1,i+2,i+3].filter(k=>!own.includes(k)&&all[k]!==undefined).map(k=>all[k])
// Whether one stack of layers lies below another one
const below=(one,other)=>{const [a,b]=[one,other].map(s=>s.split('/').map(Number)),k=[0,1,2,3,4,5].find(k=>(a[k]??0)!==(b[k]??0));return k!==undefined&&(a[k]??0)<(b[k]??0)}
const meet=(a,b)=>2*Math.abs(a.x-b.x)<a.w+b.w&&2*Math.abs(a.y-b.y)<a.h+b.h
// A cut that is meant names its thing, kind and time, what it takes over from, or what hides it
export function faults({frames},cuts=[],wanted=[],aids=[],above=[]){
 if(!frames.length)throw Error('[detect] refused: no frames')
 const t0=frames[0].t,time=frames.map(f=>(f.t-t0)/1000),found=[],names=new Set(frames.flatMap(f=>Object.keys(f.all)))
 for(const name of wanted)if(![...names].some(own=>own.split(':')[0]===name))throw Error('[detect] refused: never seen: '+name)
 const told=(name,kind,i,by)=>{
  if(!cuts.some(cut=>[name.split(':')[0],'*'].includes(cut.name)&&[].concat(cut.kind).includes(kind)&&time[i]>=(cut.after??0)&&time[i]<=(cut.until??Infinity)
   &&(!cut.from||heir(name,cut.from,i,kind==='pop',cut.scale))&&(!cut.behind||[i-1,i].every(k=>covers(frames[k],cut.behind)))))found.push({name,kind,at:+time[i].toFixed(4),by:+by.toFixed(2)})
 }
 const covers=({all,wide,high},name)=>Object.entries(all).some(([own,b])=>own.split(':')[0]===name&&b.seen>.99&&b.x-b.w/2<1&&b.x+b.w/2>wide-1&&b.y-b.h/2<1&&b.y+b.h/2>high-1)
 // the one that comes stands where the other one was, in about the same size
 function heir(name,other,i,comes,scale=1){
  const [k,m]=comes?[i,i-1]:[i-1,i],b=frames[k].all[name]
  return Object.entries(frames[m].all).some(([own,a])=>own.split(':')[0]===other&&a.seen>.3&&Math.hypot(a.x-b.x,a.y-b.y)<9&&Math.abs(a.w*scale/b.w-1)<.2)
 }
 frames.forEach(({blank=0},i)=>{if(blank&&!frames[i-1]?.blank)told('picture','blank',i,blank)})
 for(const name of names){
  if(aids.includes(name.split(':')[0]))continue
  const own=frames.map(f=>f.all[name]),inside=(b,i)=>b.x+b.w/2>1&&b.x-b.w/2<frames[i].wide-1&&b.y+b.h/2>1&&b.y-b.h/2<frames[i].high-1
  const shows=i=>own[i]?.seen>SEEN,seen=own.map((b,i)=>b&&b.w*b.h>0&&inside(b,i)?b.seen:0)
  for(let i=1;i<own.length;i++){
   const step=seen[i]-seen[i-1],most=FAST*(time[i]-time[i-1])+.03,a=own[i-1],b=own[i]
   if(Math.abs(step)<=most)continue
   // a thing that comes or goes over the edge of the screen needs no fade
   if(a&&b&&(!inside(a,i-1)||!inside(b,i)))continue
   const until=seen.findIndex((s,k)=>k>i&&Math.abs(s-seen[i-1])<=.1)
   told(name,until>0&&time[until]-time[i]<=SHORT+1e-6||seen.slice(0,i).some((s,k)=>time[i]-time[k]<=SHORT&&Math.abs(s-seen[i])<=.1&&Math.abs(seen[i-1]-s)>most)?'flash':step<0?'vanish':'pop',i,step)
  }
  for(const {over} of above.filter(rule=>rule.name===name.split(':')[0])){
   const i=own.findIndex((b,i)=>seen[i]>SEEN&&Object.entries(frames[i].all).some(([other,c])=>other.split(':')[0]===over&&c.seen>SEEN&&meet(b,c)&&below(b.layer,c.layer)))
   if(i>=0)told(name,'under',i,1)
  }
  for(let i=1;i<own.length;i++)if(own[i]&&own[i-1]&&seen[i]>SEEN&&seen[i-1]>SEEN&&own[i].layer!==own[i-1].layer)told(name,'layer',i,1)
  // Runs of frames in which it can be seen, each looked at by its speed from one frame to the next
  for(let from=0;from<own.length;from++){
   if(!shows(from))continue
   let to=from;while(shows(to+1)&&frames[to+1].wide===frames[from].wide&&frames[to+1].high===frames[from].high)to++
   for(const lane of LANES)along(name,lane,from,to)
   from=to
  }
  function along(name,lane,from,to){
   const at=own.map(b=>b?.[lane]),speed=[],turn=[]
   for(let i=from+1;i<=to;i++)speed[i]=(at[i]-at[i-1])/(time[i]-time[i-1])
   // how far off it is from where its last speed would have brought it
   for(let i=from+2;i<=to;i++)turn[i]=(speed[i]-speed[i-1])*(time[i]-time[i-1])
   // a speed holds for the middle of its frame, so the force acts from one middle to the next
   const over=i=>(time[i]-time[i-1])*(time[i]-time[i-2])/2,force=turn.map((v,i)=>v===undefined?undefined:Math.abs(v)/over(i))
   for(let i=from+2;i<=to;i++){
    const gap=time[i]-time[i-1]
    if(Math.max(seen[i],seen[i-1])<=SEEN||Math.abs(turn[i])<2.5)continue
    const usual=middle(near(force,i,[i+1]))*over(i),next=time[i+1]-time[i],after=(turn[i+1]??0)*gap/next||0
    const rested=[1,2,3,4,5,6].some(k=>i-k>from&&time[i-1]-time[i-k]<Math.max(.055,1.01*(time[i-1]-time[i-2]))&&Math.abs(speed[i-k])*gap<.02),single=Math.abs(speed[i-1])*gap<.02&&Math.abs(speed[i+1]??0)*gap<.02
    if(!single&&Math.abs(turn[i])<=Math.max(4.5*usual+2.5,rested?PUSH*over(i):0))continue
    const stands=Math.abs(at[i]-at[i-1])<.02&&Math.abs(speed[i-1])*gap>2.5,back=Math.abs(at[i+1]-at[i-1]-(speed[i-1]??0)*(gap+next))<.35*Math.abs(turn[i])
    const kind=stands?'stall':'wh'.includes(lane)?'size':back?'reset':Math.abs(turn[i]+after)<.4*Math.abs(turn[i])?'teleport':'speed'
    told(name,kind,i,turn[i])
    i+=back||kind==='teleport'||kind==='size'?2:1
   }
  }
 }
 return found
}
// Pairs what is heard with what is seen, in order
export function drift(heard,sight,most){
 if(heard.length!==sight.length)return [{kind:'drift',by:heard.length-sight.length,at:-1}]
 return heard.flatMap((at,i)=>Math.abs(at-sight[i])>most?[{kind:'drift',at,by:+(sight[i]-at).toFixed(4)}]:[])
}
