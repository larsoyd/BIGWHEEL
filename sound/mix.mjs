// Offline stereo edit desk. All inputs are recordings or the prior lossless
// mix. No procedural sound sources. Time positions in seconds, 44.1 kHz.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
export const rate=44100
export const frames=t=>Math.round(t*rate)
export const stereo=t=>new Float32Array(2*frames(t))
export const read=name=>JSON.parse(readFileSync(name))
export function verify(group){
 for(const row of readFileSync('sound/'+group+'/SHA256SUMS.txt','utf8').trim().split('\n')){
  const [sha,path]=row.split('  ')
  if(createHash('sha256').update(readFileSync(path)).digest('hex')!==sha)throw Error(path)
 }
}
function ffmpeg(args,input){
 return execFileSync('ffmpeg',['-nostdin','-v','error','-y',...args],{input,maxBuffer:128<<20})
}
export function decode(path,channels=2,filter='anull'){
 const buf=ffmpeg(['-i',path,'-af',filter,'-ar','44100','-ac',String(channels),'-f','f32le','pipe:1'])
 return new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
}
export function encode(name,data){
 // Leave inter-sample headroom in the encoded banks as well as the game.
 const trim={impact:.985,landing:.947,press:.952,feedback:.95,counter:.956,foil:.957}[name]??1
 for(let i=0;i<data.length;i++)data[i]*=trim
 for(const v of data)if(!Number.isFinite(v)||Math.abs(v)>=1)throw Error(name+' invalid sample '+v)
 ffmpeg(['-f','f32le','-ac','2','-ar','44100','-i','pipe:0','-codec:a','libmp3lame','-b:a','256k','art/'+name+'.mp3'],data)
}
const sources=new Map()
function original(id){
 if(!sources.has(id)){
  // Avoid collecting bass on hand-panned details. Full bandwidth for
  // the slot body and the contact microphone with a central image.
  const low=id===637820?55:id===812331?155:id===643500?190:385
  sources.set(id,decode('sound/foley/'+id+'.mp3',1,'highpass=f='+low+',lowpass=f=13500'))
 }
 return sources.get(id)
}
// Level each take from its hottest 12 ms so a single needle peak cannot
// make an entire performance disappear. Only move the selected recording.
export function cut(bus,id,start,at,duration,gain,pan=0,speed=1,tail=.38){
 const src=original(id),p=frames(start),offset=frames(at),n=Math.min(frames(duration),bus.length/2-offset)
 if(n<2||p<0||p+Math.ceil(n*speed)>=src.length)throw Error([id,start,at,duration,speed].join('/'))
 const a=new Float32Array(n)
 const width=Math.min(n,frames(.012))
 let power=0,hot=0,peak=0
 for(let i=0;i<n;i++){
  const pos=p+i*speed,j=Math.floor(pos)
  const fade=Math.min(1,i/12,(n-1-i)/(n*tail))
  const v=a[i]=(src[j]+(src[j+1]-src[j])*(pos-j))*fade
  power+=v*v
  if(i>=width)power-=a[i-width]**2
  hot=Math.max(hot,power)
  peak=Math.max(peak,Math.abs(v))
 }
 if(hot<1e-9)throw Error('Empty take '+id)
 const scale=gain/Math.max(Math.sqrt(hot/width),peak/5)
 const l=scale*Math.sqrt(1-pan),r=scale*Math.sqrt(1+pan)
 for(let i=0;i<n;i++){
  bus[2*(offset+i)]+=a[i]*l
  bus[2*(offset+i)+1]+=a[i]*r
 }
}
export function dub(bus,source,gain,at=0){
 const delay=frames(at)*2
 for(let j=0;j<Math.min(source.length,bus.length-delay);j++)bus[j+delay]+=source[j]*gain
}
// Short stereo reflections of the new recordings only. Keep the first
// contact dry and leave the room already printed in the bed alone.
export function reflect(bus){
 const direct=bus.slice()
 for(const [time,gain,swap] of [[.016,.092,1],[.031,.062,0],[.049,.055,1],[.086,.038,0],[.128,.024,1]]){
  const d=2*frames(time)
  for(let i=d;i<bus.length;i++)bus[i]+=direct[(i-d)^swap]*gain*Math.min(1,(bus.length-i)/2600)
 }
}
// Linked, instantaneous shoulder on exceptional peaks, linear below knee.
// Use a shared factor for both channels to preserve left/right placement.
export function print(x){
 for(let i=0;i<x.length;i+=2){
  const m=Math.max(Math.abs(x[i]),Math.abs(x[i+1]))
  if(m>.73){
   const k=(.73+.238*Math.tanh((m-.73)/.238))/m
   x[i]*=k;x[i+1]*=k
  }
 }
 return x
}
export function pack(name,samples){
 const index={},pieces=[stereo(.06)]
 let pos=pieces[0].length/2
 for(const [key,x] of Object.entries(samples)){
  index[key]=[pos/rate,x.length/(2*rate)]
  pieces.push(x,stereo(.062));pos+=x.length/2+frames(.062)
 }
 const tape=new Float32Array(2*pos)
 let offset=0
 for(const p of pieces){tape.set(p,offset);offset+=p.length}
 encode(name,tape)
 writeFileSync('art/'+name+'.json',JSON.stringify(index,null,1)+'\n')
}
