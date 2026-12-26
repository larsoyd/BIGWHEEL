import {dice} from '../../verified/flow/tapes.mjs'
// How long each frame lasts on a steady screen, on one that is never steady, and on a fast one
// that loses every third frame or a few in a row
export function gaps(hz){
 const roll=dice(5)
 if(hz==='any')return ()=>4+roll(60)
 if(hz==='dropped')return ()=>1000/180*(roll(3)?1:2+roll(6))
 return ()=>1000/(hz==='hidden'?60:hz)
}
const LANES=['x','y','w','h'],SEEN=.03,MOST=.1,FAINT=.02,SAMPLE=1/240+1e-4
// A thing may turn between two frames of the finest trace, past both of them by half a step
const past=list=>Math.max(0,...list.slice(1).map((v,i)=>Math.abs(v-list[i])))/2
// Where a trace leaves the way of the finest one. It may be late by the frame a click waits for,
// by each that has to be painted first, and by one for what the browser moves itself
export function against(fine,own,waits=0,sheets=[]){
 if(!fine.frames.length||!own.frames.length)throw Error('[rates] refused: no frames')
 const times=trace=>trace.frames.map(f=>(f.t-trace.zero)/1000),clock=times(fine),mine=times(own),worst=new Map
 const longest=Math.max(...mine.map((s,i)=>i&&s>0?s-mine[i-1]:0))
 const told=(name,kind,at,by,most)=>{if(by>most&&by>(worst.get(name+kind)?.by??0))worst.set(name+kind,{name,kind,at:+at.toFixed(3),by:+by.toFixed(2)})}
 for(const [i,s] of mine.entries()){
  const span=waits=>fine.frames.filter((_,k)=>clock[k]>=s-waits*longest-SAMPLE&&clock[k]<=s+SAMPLE).map(f=>f.all),all=own.frames[i].all
  const [usual,longer]=[1+waits,2+waits].map(span)
  if(s<0||!usual.length)continue
  const off=(value,list)=>Math.max(0,Math.min(...list)-value,value-Math.max(...list))
  for(const name of new Set([all,...usual].flatMap(Object.keys))){
   const is=all[name],was=(sheets.includes(name.split(':')[0])?longer:usual).map(f=>f[name]),strong=is?.seen??0,strengths=was.map(b=>b?.seen??0)
   if(strong>SEEN&&strengths.every(v=>v<=SEEN))told(name,'extra',s,strong,0)
   else if(strong<=SEEN&&strengths.every(v=>v>SEEN))told(name,'missing',s,Math.min(...strengths),0)
   else told(name,'seen',s,off(strong,strengths),FAINT+past(strengths))
   // other words have another width
   if(strong>SEEN&&was.some(b=>b?.seen>SEEN))for(const lane of name.startsWith('words')?['x','y']:LANES){
    const ways=was.filter(Boolean).map(b=>b[lane])
    told(name,'place',s,off(is[lane],ways),MOST+past(ways))
   }
  }
 }
 return [...worst.values()].sort((a,b)=>b.by-a.by)
}
