// The ring of numbers of a wheel, cut out of a picture of the page and rolled flat.
// Its numbers are white, so the weakest of the three colours tells them from the wedges
import {createCanvas} from '@napi-rs/canvas'
export const TURN=32*16
const ROWS=28,INNER=1.9,OUTER=2.55,HALF=3.68,AWAY=14
// The live wheel leans back from the eye and stands a little low, the plates are flat
export const LIVE={lean:.087,low:.075},PLATES={lean:0,low:0}
export function ring(image,{lean,low}=LIVE){
 const w=image.width,canvas=createCanvas(w,w),c=canvas.getContext('2d')
 c.drawImage(image,0,0)
 const {data}=c.getImageData(0,0,w,w),flat=new Float32Array(TURN*ROWS)
 for(let r=0;r<ROWS;r++){
  const far=INNER+(OUTER-INNER)*r/(ROWS-1)
  let sum=0
  for(let i=0;i<TURN;i++){
   const a=2*Math.PI*i/TURN,up=far*Math.cos(a),size=w/2/HALF*AWAY/(AWAY+up*Math.sin(lean)),x=w/2+far*Math.sin(a)*size,y=w/2-(up*Math.cos(lean)-low)*size,x0=Math.floor(x),y0=Math.floor(y),u=x-x0,v=y-y0
   for(const [dx,dy,part] of [[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){
    const k=4*((y0+dy)*w+x0+dx)
    flat[r*TURN+i]+=part*Math.min(130,data[k],data[k+1],data[k+2])
   }
   sum+=flat[r*TURN+i]
  }
  for(let i=0;i<TURN;i++)flat[r*TURN+i]-=sum/TURN
 }
 return flat
}
// How alike two pieces are, from these steps on, each against its own middle
function alike(a,b,pieces,shift,count){
 let ab=0,aa=0,bb=0,sa=0,sb=0,n=0
 for(const from of pieces)for(let r=0;r<ROWS;r++)for(let i=0;i<count;i++){
  const p=a[r*TURN+(from+i+TURN)%TURN],q=b[r*TURN+(from+i+shift+2*TURN)%TURN]
  ab+=p*q;aa+=p*p;bb+=q*q;sa+=p;sb+=q;n++
 }
 return (ab-sa*sb/n)/Math.sqrt((aa-sa*sa/n)*(bb-sb*sb/n))
}
const WIDE=TURN/16,INK=24
// By how many wedges the wheel stands further than in the first picture, told by those without a
// skull, and how much better that fits than any other turn
export function turned(still,now,covered=[]){
 const open=Array.from({length:16},(_,i)=>i).filter(i=>!covered.includes(i)).map(i=>i*WIDE-INK/2)
 const all=Array.from({length:TURN},(_,s)=>alike(still,now,open,-s,INK)),s=all.indexOf(Math.max(...all)),[a,b,c]=[-1,0,1].map(k=>all[(s+k+TURN)%TURN])
 const other=Math.max(...all.filter((_,k)=>Math.min((k-s+TURN)%TURN,(s-k+TURN)%TURN)>WIDE/2))
 return {far:(s+(a-c)/2/(a-2*b+c))/WIDE,sure:b-other}
}
// Which wedge is on top, told only by which of them bear the same number
export function sight(now,faces,covered=[]){
 const near=Array.from({length:16},(_,i)=>Array.from({length:16},(_,j)=>i<j?Math.max(...[-2,-1,0,1,2].map(d=>alike(now,now,[i*WIDE-INK/2],(j-i)*WIDE+d,INK))):0))
 const score=Array.from({length:16},(_,at)=>{
  const same=[],other=[]
  for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){
   const p=(i+at)%16,q=(j+at)%16
   if(!covered.includes(p)&&!covered.includes(q))(faces[p]===faces[q]?same:other).push(near[i][j])
  }
  const mean=list=>list.reduce((a,b)=>a+b,0)/list.length
  return mean(same)-mean(other)
 }),order=[...score.keys()].sort((a,b)=>score[b]-score[a])
 return {at:order[0],lead:score[order[0]]-score[order[1]]}
}
