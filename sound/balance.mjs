// Search attack balance on recorded inserts, offline. Work only on the first
// 42 ms. The bell, count, room and coin tails are outside the search.
import {rate,frames,print} from './mix.mjs'
const length=2*frames(.042)
export function attack(dst,bed,direct,[front,hold,frame]){
 for(let i=0;i<Math.min(length,dst.length);i+=2){
  const t=i/(2*rate)
  const release=Math.max(0,Math.min(1,(hold-t)/(.65*hold)))
  const a=1+(front-1)*release,b=1+(frame-1)*release
  for(let j=i;j<i+2;j++)dst[j]=bed[j]*b+direct[j]*a
 }
}
// Two stereo, broad-band RMS measures matched to the time of the
// contact, independent of the louder moving carriage that follows.
function levels(x){
 let high=0,body=0,air=0,total=0
 for(let k=0;k<2;k++){
  let x1=0,x2=0,hi=0,lo=0
  const c1=1-Math.exp(-2*Math.PI*1350/rate),c2=1-Math.exp(-2*Math.PI*6000/rate)
  const c3=1-Math.exp(-2*Math.PI*440/rate),c4=1-Math.exp(-2*Math.PI*85/rate)
  for(let i=k;i<x.length;i+=2){
   const s=x[i]
   x1+=c1*(s-x1);x2+=c2*(s-x2);hi+=c3*(s-hi);lo+=c4*(s-lo)
   if(i<2*frames(.018)){high+=(x2-x1)**2;air+=(s-x2)**2}
   body+=(hi-lo)**2;total+=s*s
  }
 }
 return [high,body,air,total].map(v=>10*Math.log10(1e-10+v))
}
export function search(rows){
 const train=[],check=[],tmp=new Float32Array(length)
 for(const {id,bed,direct,prior} of rows){
  const baseline=levels(prior)
  const set=id.includes('sea-')||/counter-(12|15|17|19|21)$|push2$/.test(id)?check:train
  set.push({id,bed,direct,baseline})
 }
 const score=(set,p)=>{
  let loss=0
  for(const {bed,direct,baseline} of set){
   attack(tmp,bed,direct,p)
   const [edge,weight,air,full]=levels(print(tmp)).map((l,i)=>l-baseline[i])
   // Relative level makes boosting the whole file unprofitable. Penalize
   // loss of low-mid weight and excessive upper fizz on dense wheel stops.
   loss+=(edge-full-5.8)**2+.75*(weight+.65)**2+.6*Math.max(0,air-full-9)**2
        +1.6*Math.max(0,full-2.6)**2
  }
  return loss/set.length
 }
 const cache=new Map(),history=[]
 function evaluate(p){
  const key=p.join()
  if(!cache.has(key))cache.set(key,score(train,p))
  return cache.get(key)
 }
 let p=[1,.037,.68]
 const record=()=>history.push({p,train:evaluate(p),validation:score(check,p)})
 record()
 for(const step of [1,.5,.25,.125]){
  const moves=[.12,.008,.12].map(x=>x*step)
  for(;;){
   let winner=p
   for(let i=0;i<3;i++)for(const sign of [-1,1]){
    const q=p.slice();q[i]=+(p[i]+sign*moves[i]).toFixed(5)
    if(q[i]<[.86,.012,.55][i]||q[i]>[1.47,.042,1.03][i])continue
    if(evaluate(q)<evaluate(winner)-.0001)winner=q
   }
   if(winner===p)break
   p=winner;record()
  }
 }
 return {train:train.map(v=>v.id),validation:check.map(v=>v.id),candidates:cache.size,history,selected:p}
}
export {length}
