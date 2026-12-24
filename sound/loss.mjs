// a landing that costs chips: a thud, a mechanism that runs down, chips that drop away
import {decode,frames,pack,print,rate,reflect,stereo,verify} from './mix.mjs'
import {struck} from './hits.mjs'
verify('foley')
const tapes=new Map()
const tape=(path,filter)=>{
 const key=path+filter
 if(!tapes.has(key))tapes.set(key,decode('sound/'+path,1,filter))
 return tapes.get(key)
}
// a take whose speed glides, so that its pitch falls
function lay(bus,path,filter,start,at,span,gain,{pan=0,from=1,to=from,attack=.0008,bend=1}={}){
 const src=tape(path,filter),n=Math.min(frames(span),bus.length/2-frames(at)),part=new Float32Array(n)
 let pos=start*rate,peak=0
 for(let i=0;i<n;i++){
  const u=i/n,j=Math.floor(pos)
  if(j+1>=src.length)break
  part[i]=(src[j]+(src[j+1]-src[j])*(pos-j))*Math.min(1,i/(attack*rate))*(1-u)**bend
  peak=Math.max(peak,Math.abs(part[i]));pos+=from+(to-from)*u
 }
 if(!peak)throw Error('Empty take '+path+' at '+start)
 const o=frames(at),k=gain/peak,l=k*Math.sqrt(1-pan),r=k*Math.sqrt(1+pan)
 for(let i=0;i<n;i++){bus[2*(o+i)]+=part[i]*l;bus[2*(o+i)+1]+=part[i]*r}
}
const WOOD='foley/637820.mp3',TRUNK='foley/271378.mp3',SAFE='foley/445100.mp3',COINS='foley/776506.mp3',RATCHET='foley/637736.mp3'
const DEEP='highpass=f=32,lowpass=f=420',WARM='highpass=f=45,lowpass=f=1500',DULL='highpass=f=140,lowpass=f=2600'
const clips={}
const land=clips.land=stereo(1.15)
lay(land,TRUNK,DEEP,3.022,0,.42,.62,{from:.82,to:.6,bend:1.4})
lay(land,WOOD,WARM,5.168,0,.36,.44,{from:.66,to:.5,bend:1.6})
lay(land,SAFE,DULL,1.082,.004,.3,.2,{pan:.12,from:.6,to:.46,bend:1.7})
lay(land,RATCHET,DULL,.1,.05,.86,.17,{pan:-.16,from:1.05,to:.3,attack:.03,bend:.8})
lay(land,COINS,DULL,1.258,.09,.9,.15,{pan:.3,from:.66,to:.42,attack:.02,bend:1.1})
for(let i=0;i<4;i++){
 const x=clips['fall'+i]=stereo(.2)
 lay(x,COINS,DULL,[1.258,1.712,12.408,12.802][i],0,.15,.36,{pan:i%2?.18:-.18,from:.62+.03*i,to:.44,bend:1.5})
 lay(x,WOOD,WARM,[.041,.704,2.545,2.844][i],0,.11,.3,{from:1.06,to:.8,bend:1.8})
}
const settle=clips.settle=stereo(.62)
lay(settle,WOOD,WARM,2.844,0,.34,.5,{from:.7,to:.52,bend:1.5})
lay(settle,TRUNK,DEEP,3.022,.004,.4,.46,{from:.68,to:.52,bend:1.3})
lay(settle,COINS,DULL,13.78,.05,.42,.1,{pan:-.25,from:.6,to:.4,bend:1})
const step=clips.step=stereo(.46)
lay(step,WOOD,WARM,3.512,0,.3,.56,{from:.82,to:.6,bend:1.6})
lay(step,SAFE,DULL,.874,.003,.24,.22,{pan:.1,from:.7,to:.5,bend:1.8})
lay(step,TRUNK,DEEP,3.022,0,.3,.34,{from:.9,to:.7,bend:1.5})
for(const [name,x] of Object.entries(clips)){
 reflect(x)
 let peak=0
 for(const v of x)peak=Math.max(peak,Math.abs(v))
 const k={land:.92,settle:.72,step:.8}[name]??.62
 for(let i=0;i<x.length;i++)x[i]*=k/peak
 clips[name]=struck('loss',name,print(x))
}
pack('loss',clips)
console.log('loss')
