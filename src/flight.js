import {smooth} from './chain.js'
import {glyph,layout} from './globeFx.js'
import {green,red} from './signs.js'
const clamp=x=>Math.min(1,Math.max(0,x)),tau=2*Math.PI
const stamps=new WeakMap()
// Metals for the raised digits: gold for nothing, green for a gain and red for a loss
export const shade=value=>['+','−'].indexOf(value[0])+1
const dyes=['none','hue-rotate(74deg)','hue-rotate(-42deg) saturate(1.3)']
// Render one immutable face of the actual award. The score is a separate instrument.
export function stampPrize(c,assets,result,layer,ratio=1){
 const w=c.canvas.width,u=w/2.58
 c.clearRect(0,0,w,w);c.save();c.translate(w/2,w/2);c.scale(u,u)
 const digits=layout(result.value,1.3).map(d=>({...d,y:0,angle:0}))
 if(layer)layer(c,digits,1.3,shade(result.value),true)
 else if(assets.numerals.width){
  c.filter=dyes[shade(result.value)]
  for(const {id,x,size} of digits){
   glyph(c,assets.numerals,id,0,x,0,size*1.17)
  }
  c.filter='none'
 }else{
  c.fillStyle=['#ffde53',green,red][shade(result.value)];c.font='90px Head';c.textAlign='center'
  c.scale(.008,.008);c.fillText(result.value,0,31,205)
 }
 c.restore()
 // Rasterize the shadow once in local coordinates. Leave the stamp itself
 // unchanged for the digit renderer and retain the padding around its edge.
 let plate=stamps.get(c.canvas)?.plate
 const pad=Math.ceil(w*.09)
 if(!plate){
  plate=document.createElement('canvas')
  plate.width=plate.height=w+pad*2
 }
 const ctx=plate.getContext('2d')
 ctx.clearRect(0,0,plate.width,plate.height)
 ctx.shadowBlur=u*.046/ratio;ctx.shadowOffsetY=u*.039/ratio;ctx.shadowColor='#300128'
 ctx.drawImage(c.canvas,pad,pad)
 stamps.set(c.canvas,{plate,ratio})
}
// The value pass has no suit-specific lighting. Keep a small, bounded LRU
// of resolved meshes and their exact shadows. Recycle the oldest surface on
// a miss, including the shadow plane stored by stampPrize. Fallback sprites
// may still be decoding, so only remember successful WebGL faces.
export function prizeFaces(first,assets){
 const recent=new Map()
 return (result,layer,ratio)=>{
  if(!layer){
   recent.clear()
   stampPrize(first.getContext('2d'),assets,result,layer,ratio)
   return first
  }
  const key=result.value
  let face=recent.get(key)
  if(face){
   recent.delete(key)
   recent.set(key,face)
   if(face.ratio===ratio)return face.canvas
  }else{
   let canvas=first
   if(recent.size===4){
    const oldest=recent.keys().next().value
    canvas=recent.get(oldest).canvas
    recent.delete(oldest)
   }else if(recent.size){
    canvas=document.createElement('canvas')
    canvas.width=canvas.height=first.width
   }
   face={canvas}
   recent.set(key,face)
  }
  stampPrize(face.canvas.getContext('2d'),assets,result,layer,ratio)
  face.ratio=ratio
  return face.canvas
 }
}
// A flat arc toward the side panel on desktop, bank right toward the top on portrait.
export function path(a,b,p,spread=0,out={}){
 // Brake in the last few frames so even a fast payout visibly reaches the digits.
 const t=clamp(p),u=t*(.48+.52*t)+t**4*(1-t),arc=Math.sin(Math.PI*u)
 const v=Math.abs(a.y-b.y)>Math.abs(a.x-b.x)
 out.x=a.x+(b.x-a.x)*u+(v?.68+spread:.06*spread)*a.r*arc
 out.y=a.y+(b.y-a.y)*u+(v?spread*.25:-.68+spread)*a.r*arc
 return out
}
const star=Array.from({length:8},(_,j)=>[Math.cos(j*tau/8),Math.sin(j*tau/8)])
const sparks=Array.from({length:39},(_,i)=>({
 x:Math.cos(i*2.3999),y:Math.sin(i*2.3999),travel:.26+.78*Math.abs(Math.sin(i*15)),
 size:.021+.042*Math.abs(Math.cos(i))
}))
function spark(c,x,y,r){
 c.beginPath()
 for(let j=0;j<8;j++){
  const d=(j%2?.185:1)*r
  c.lineTo(x+d*star[j][0],y+d*star[j][1])
 }
 c.closePath();c.fill()
}
const palette=['#ff42ae','#ff9400','#ffdc3c','#ffffd7']
const widths=[.23,.117,.066,.021],gains=[.23,.51,.85,.98]
function ribbon(c,a,b,head,tail,s,gain,width,point,inks=palette){
 if(head<=tail)return
 c.save();c.lineCap='round';c.lineJoin='round'
 c.beginPath()
 for(let i=0;i<=24;i++){
  const p=path(a,b,tail+(head-tail)*i/24,s,point)
  c.lineTo(p.x,p.y)
 }
 for(let i=0;i<4;i++){
  c.strokeStyle=inks[i];c.lineWidth=a.r*width*widths[i]
  c.globalAlpha=gain*gains[i];c.stroke()
 }
 c.restore()
}
function burst(c,b,t,scale,final){
 if(t<0||t>.46)return
 const u=t/.46,spread=1-(1-u)**4
 c.save();c.translate(b.x,b.y);c.globalAlpha=(1-u)**1.55
 c.lineWidth=scale*.018;c.strokeStyle='#ffea86'
 c.beginPath();c.ellipse(0,0,scale*(.44+u*.88),scale*(.19+u*.72),0,0,tau);c.stroke()
 for(let i=0;i<(final?39:25);i++){
  const ray=sparks[i],dist=scale*(.41+ray.travel*spread)
  const x=dist*ray.x,y=dist*.61*ray.y+scale*.33*u*u
  c.fillStyle=i%3?'#ffcd28':'#ffffe0'
  spark(c,x,y,scale*ray.size*(1-u*.48))
 }
 c.restore()
}
// Each animated coin has the same glow relative to its size. Rasterize the
// 24 poses once at source resolution instead of blurring every flying chip.
// Padding keeps the whole penumbra, even when the stream crosses the HUD.
const coinCaches=new WeakMap()
function coinAtlas(coin,ratio){
 let cache=coinCaches.get(coin)
 if(!cache||cache.ratio!==ratio){
  cache={ratio,frames:[]}
  coinCaches.set(coin,cache)
 }
 return cache
}
function pose(cache,coin,index){
 const tile=document.createElement('canvas')
 tile.width=tile.height=320
 const ink=tile.getContext('2d')
 ink.translate(160,160)
 ink.shadowColor='#ff830b';ink.shadowBlur=160*.22/cache.ratio
 ink.drawImage(coin,index%6*160,Math.floor(index/6)*160,160,160,-80,-80,160,160)
 ink.fillStyle='#fffad4';spark(ink,160*.23,-160*.19,160*.17)
 cache.frames[index]=tile
}
// Use otherwise idle frames for preparation. The live path is identical to
// the original renderer if a pose is requested before it has been prepared.
export function warmCoins(coin,ratio,schedule){
 const cache=coinAtlas(coin,ratio)
 if(cache.warming||cache.frames.length===24)return
 cache.warming=true
 let index=0
 function next(){
  if(coinCaches.get(coin)!==cache)return
  pose(cache,coin,index++)
  if(index<24)schedule(next)
 }
 schedule(next)
}
function face(c,stamp,size,ratio){
 const width=size*2.58,cache=stamps.get(stamp)
 if(cache?.ratio===ratio){
  const w=width*cache.plate.width/stamp.width
  c.drawImage(cache.plate,-w*.5,-w*.5,w,w)
 }else{
  c.shadowColor='#300128';c.shadowBlur=size*.046;c.shadowOffsetY=size*.039
  c.drawImage(stamp,-width*.5,-width*.5,width,width)
  c.shadowBlur=0;c.shadowOffsetY=0
 }
}
// Where a chip is that has dropped out of the score. It leaves with its tick and falls off
const FALL=.6
export function falling(b,r,{at,index},t){
 const age=t-at
 if(age<0||age>=FALL)return null
 const side=Math.cos(index*2.4)
 return {x:b.x+side*(b.size*.2+r*1.3*age),y:b.y+r*(6.4*age*age-.3*age),alpha:1-(age/FALL)**3,age}
}
const embers=['#4a0410','#930f1a','#df3029','#ffc0a4']
function drawLoss(c,stamp,coin,a,b,plan,{time:t,flight:f},ratio){
 const {arrive,flight,hold,soft}=plan,r=a.r,after=t-arrive
 if(!soft&&t>=hold&&after<flight){
  const tail=clamp((after+flight*.3)/flight)
  ribbon(c,a,b,f,tail,0,smooth((t-hold)*13)*(1-smooth(after/flight)),.52,{},embers)
 }
 if(after>=0){
  if(soft)return
  if(after<.42){
   const u=after/.42
   c.save();c.globalAlpha=(1-u)**2;c.strokeStyle='#ff4a3d';c.lineWidth=r*.03
   c.beginPath();c.ellipse(b.x,b.y,b.size*(.52+.2*u),r*(.3+.2*u),0,0,tau);c.stroke();c.restore()
  }
  for(const tick of plan.ticks){
   const chip=falling(b,r,tick,t)
   if(!chip)continue
   const size=r*(.19+.05*Math.cos(tick.index)),frame=Math.floor(chip.age*26+tick.index*2)%24
   c.save();c.globalAlpha=chip.alpha;c.translate(chip.x,chip.y);c.rotate(chip.age*5+tick.index)
   if(coin?.width)c.drawImage(coin,frame%6*160,Math.floor(frame/6)*160,160,160,-size/2,-size/2,size,size)
   else{c.fillStyle='#d8a04a';c.fillRect(-size*.3,-size*.3,size*.6,size*.6)}
   c.restore()
  }
  return
 }
 // It drops into place, hangs there and sinks into the score
 const down=clamp(t/.17),p=soft?a:path(a,b,f),size=r*1.2*(soft?1:1-.74*f**1.7)
 const drop=soft?0:-r*.62*(1-down)**2+r*.05*Math.sin(Math.PI*clamp((t-.17)/.2))
 c.save();c.translate(p.x,p.y+drop)
 c.globalAlpha=soft?1-smooth(f):smooth(t/.09)*(1-smooth((f-.8)/.2))
 if(!soft)c.rotate(.05*smooth((t-.2)/.3))
 face(c,stamp,size,ratio);c.restore()
}
export function drawFlight(c,stamp,coin,a,b,plan,ctr,ratio=1){
 if(plan.loss){drawLoss(c,stamp,coin,a,b,plan,ctr,ratio);return}
 const {time:t,flight:f}=ctr,{rank,arrive,end,soft,hold,flight}=plan
 const r=a.r,energy=rank/7,after=t-arrive
 if(!soft&&t>=hold&&t<end){
  const gain=smooth((t-hold)*13)*smooth((end-t+.09)*5)
  const tail=clamp((t-end+flight*.74)/(flight*.74))
  const point={}
  ribbon(c,a,b,f,tail,0,gain,.8,point)
  for(const s of [-1,1])ribbon(c,a,b,f,tail,s*(.083+.033*Math.sin(t*21)),.87*gain,.18,point)
  const atlas=coinCaches.get(coin),frames=atlas?.ratio===ratio?atlas.frames:null
  for(let i=ctr.index;i<plan.ticks.length;i++){
   const tick=plan.ticks[i]
   const u=1+(t-tick.at)/flight
   if(u<=0)break
   if(u>=1)continue
   const j=tick.index,n=path(a,b,u,.28*Math.sin(j*2.9),point)
   const size=r*(.19+.051*Math.cos(j))*clamp(7*u)*clamp((1-u)*16)
   const frame=Math.floor(23*u+j*2)%24
   c.save();c.translate(n.x,n.y);c.rotate(u*5+j*.23)
   if(frames?.[frame])c.drawImage(frames[frame],-size,-size,2*size,2*size)
   else{
    c.shadowColor='#ff830b';c.shadowBlur=size*.22
    if(coin?.width)c.drawImage(coin,frame%6*160,Math.floor(frame/6)*160,160,160,-size/2,-size/2,size,size)
    else{c.fillStyle='#fff399';spark(c,0,0,size*.45)}
    c.fillStyle='#fffad4';spark(c,size*.23,-size*.19,size*.17)
   }
   c.restore()
  }
  // Keep every coin on the same path to the score. Let the lit digits
  // show through the trail instead of moving the endpoint away from them.
  if(after>=0){
   const radius=Math.min(r*.59,(b.size??r)*.43)
   const fade=c.createRadialGradient(b.x,b.y,0,b.x,b.y,radius)
   fade.addColorStop(0,'#000');fade.addColorStop(.38,'#000e');fade.addColorStop(1,'#0000')
   c.save();c.globalCompositeOperation='destination-out';c.fillStyle=fade
   c.fillRect(b.x-radius,b.y-radius,radius*2,radius*2);c.restore()
  }
 }
 if(!soft&&after>=0){
  burst(c,b,after,r*.83,false);burst(c,b,t-end,r*(.87+.28*energy),true)
 }
 if(after>=0)return
 const p=soft?a:path(a,b,f)
 const pop=clamp(t/(plan.fast?.095:.158)),wind=clamp((t-hold+.115)/.115)
 const kick=1-.29*Math.cos(pop*5.2)*(1-pop)**2+.078*wind*(1-f)
 const size=r*(1.22+.07*energy)*(soft?1:kick*(1-.74*f**1.82))
 c.save();c.translate(p.x,p.y)
 c.globalAlpha=(soft?1-smooth(f):1-smooth((f-.78)/.22))*(.63+.37*smooth(t/.065))
 if(!soft)c.rotate(-.048*(1-pop)-.026*Math.sin(t*7)*(1-f)-.145*Math.sin(Math.PI*f))
 face(c,stamp,size,ratio)
 if(!soft&&t<hold){
  c.globalCompositeOperation='lighter'
  for(let i=0;i<3;i++){
   const k=Math.sin(t*10+i*2.07)**12
   c.fillStyle='#fff8bf';spark(c,(i-1)*size*.48,-size*(i%2?.31:.236),size*(.018+.099*k))
  }
 }
 c.restore()
}
