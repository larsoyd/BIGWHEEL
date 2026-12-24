// Lays the hits over the beds of a bank, at the attack and the loudness that each bed has
import {decode,rate,reflect,frames,read,verify} from './mix.mjs'
import {writeFileSync} from 'node:fs'
verify('hits');verify('booms')
const same=(ids,...hit)=>Object.fromEntries(ids.map(id=>[id,hit]))
// a hit, how much of the bed stays above 320 Hz, and the dB off where much else sounds at once
const plan={
 impact:{stop:['stop',.22,1],unlock:['unlock',.22],key:['key',.4],punch:['punch',.36],clear:['clear',.6,-1,'clear'],vault:['vault',.275,-2.5,'vault'],nova:['nova',.275,-3.5,'nova']},
 press:{push0:['button0',.165],push1:['button1',.165],push2:['button2',.165],escape:['escape',.55],death:['death',.55]},
 foil:{common:['card0',.55],rare:['card1',.6,1],epic:['card2',.6,1.5],...same(['gold','gold2','gold3'],'card3',.62,1.5)},
 loss:Object.fromEntries(['land','settle','step','fall0','fall1','fall2','fall3'].map(id=>[id,[id,.4]])),
 counter:same([11,12,15,16,17,18,19,20,21],'drawer',.7),
 'cabinet-fx':{slam:['out',.5]},
 feedback:{press:['press',.5]},
 broadside:{all:['cannon',.6]}
}
// a second sample from the same bed, under another hit or bare
const twins={
 impact:{match:['punch','match',.2,0,'match'],prize:['vault','prize',.5,-1,'prize'],link0:['key'],link1:['punch']},
 press:{nudge:['push0','nudge',.2]}
}
// A link of a chain is a bare bed and keeps its own level
export const isHit=(bank,id)=>{const name=id.replace(/^sea-/,'');return !!plan[bank]?.[name]||twins[bank]?.[name]?.length>1}
function filter(x,[b0,b1,b2],[a1,a2]){
 const y=new Float32Array(x.length)
 for(let c=0;c<2;c++)for(let i=c,p=0,q=0,u=0,v=0;i<x.length;i+=2){
  const n=b0*x[i]+b1*p+b2*q-a1*u-a2*v
  q=p;p=x[i];v=u;y[i]=u=n
 }
 return y
}
// loudness as BS.1770 weighs it, in the hottest 120 ms
function loud(x){
 const y=filter(filter(x,[1.53084,-2.65098,1.16908],[-1.66366,.712595]),[1,-2,1],[-1.98917,.989199]),n=frames(.12)
 const energy=i=>i<0?0:y[2*i]**2+y[2*i+1]**2
 let sum=0,top=0
 for(let i=0;i<y.length/2;i++){sum+=energy(i)-energy(i-n);top=Math.max(top,sum)}
 return Math.sqrt(top/n)
}
function onset(x){
 const w=88,env=[]
 for(let i=0;i+w<=x.length/2;i+=w){let m=0;for(let j=i;j<i+w;j++)m=Math.max(m,Math.abs(x[2*j]+x[2*j+1])/2);env.push(m)}
 const early=env.slice(0,Math.floor(.35*rate/w)),top=Math.max(...early)
 let j=early.indexOf(top)
 while(j>0&&Math.max(...env.slice(Math.max(0,j-4),j))>.12*top)j--
 return j*w
}
export const ceiling=.86
// The game's names of the banks. Hits are stored at the ceiling, the game plays them louder
const played={press:'switch',feedback:'ui',counter:'meter','cabinet-fx':'deck',broadside:'cannon'}
function store(bank,id,x){
 let peak=0
 for(const v of x)peak=Math.max(peak,Math.abs(v))
 const lift=Math.max(1,peak/ceiling),all=read('art/lift.json'),name=played[bank]??bank
 for(let i=0;i<x.length;i++)x[i]/=lift
 all[name]={...all[name],[bank==='broadside'?0:id]:+lift.toFixed(3)}
 writeFileSync('art/lift.json',JSON.stringify(all,null,1)+'\n')
 return x
}
const high=(()=>{const w=2*Math.PI*320/rate,c=Math.cos(w),a=Math.sin(w)*Math.SQRT1_2,k=1+a;return [[(1+c)/2/k,-(1+c)/k,(1+c)/2/k],[-2*c/k,(1-a)/k]]})()
// A hit starts where it already has a third of its height, a slow rise only takes the punch out of it
function prompt(x){
 let peak=0
 for(const v of x)peak=Math.max(peak,Math.abs(v))
 const from=2*Math.max(0,(x.findIndex(v=>Math.abs(v)>peak/3)>>1)-frames(.0005)),y=x.slice(from),ramp=frames(.0005)
 if(from)for(let i=0;i<ramp;i++){y[2*i]*=i/ramp;y[2*i+1]*=i/ramp}
 return y
}
// Stereo recordings under the big hits: the sound, dB, delay in ms and a filter
const crash='highpass=f=450'
const booms={
 vault:[[255111,0],[212768,-6,25],[45102,-10,0,crash]],
 nova:[[259300,0],[427803,-3],[212768,-5,20],[45102,-8,0,crash],[187535,-10,0,crash]],
 clear:[[671306,0],[369394,-5],[45102,-10,0,crash]],
 prize:[[255111,-1],[45102,-9,0,crash]],
 match:[[486140,0],[102130,-3]]
}
function under(bus,at,layers){
 for(const [id,db,delay=0,band='highpass=f=28'] of layers){
  const x=prompt(decode('sound/booms/'+id+'.mp3',2,band)),o=at+2*frames(delay/1000),n=Math.min(x.length,bus.length-o),tail=.4*n
  let peak=0
  for(const v of x)peak=Math.max(peak,Math.abs(v))
  const g=10**(db/20)/peak
  for(let i=0;i<n;i++)bus[o+i]+=x[i]*g*Math.min(1,(n-i)/tail)
 }
}
function lay(bed,[hit,keep,off=0,boom]){
 const x=prompt(decode('sound/hits/'+hit+'.flac')),bus=new Float32Array(bed.length),at=2*onset(bed),level=loud(bed),fade=2*frames(.02)
 bus.set(x.subarray(0,bed.length-at),at)
 if(x.length>=bed.length-at)for(let i=0;i<fade;i++)bus[bus.length-fade+i]*=1-i/fade
 reflect(bus)
 if(boom)under(bus,at,booms[boom])
 const k=level/loud(bus),air=filter(bed,...high)
 for(let i=0;i<bus.length;i++)bus[i]=bus[i]*k+air[i]*keep
 const trim=10**(-(2.5+off)/20)*level/loud(bus)
 for(let i=0;i<bus.length;i++)bus[i]*=trim
 return bus
}
export const struck=(bank,id,x)=>{const hit=plan[bank]?.[id.replace(/^sea-/,'')];return hit?store(bank,id,lay(x,hit)):x}
// the samples of a bank that have a bed of their own
export const beds=(bank,file)=>Object.entries(read(file)).filter(([id])=>!twins[bank]?.[id.replace(/^sea-/,'')])
export function strike(bank,tape,index,file){
 const cut=([at,span])=>tape.subarray(2*frames(at),2*(frames(at)+frames(span))),map=Object.fromEntries(index),more=[]
 let end=tape.length/2
 for(const stage of ['','sea-'])for(const [id,[bed,...hit]] of Object.entries(twins[bank]??{})){
  if(!map[stage+bed])continue
  const x=cut(map[stage+bed]).slice()
  more.push(hit.length?store(bank,stage+id,lay(x,hit)):x,new Float32Array(2*frames(.062)))
  map[stage+id]=[end/rate,x.length/2/rate];end+=x.length/2+frames(.062)
 }
 for(const [id,span] of index)cut(span).set(struck(bank,id,cut(span)))
 if(!more.length)return tape
 const all=new Float32Array(2*end)
 let at=0
 for(const part of [tape,...more]){all.set(part,at);at+=part.length}
 writeFileSync(file,JSON.stringify(map,null,1)+'\n')
 return all
}
