import {activeSteps,smooth,unit} from './chain.js'
import {lean,red,tint} from './signs.js'
const tau=2*Math.PI
const digits=new Intl.NumberFormat('en-US',{maximumFractionDigits:5}).format,fmt=n=>(n<0?'−':'')+digits(Math.abs(n))
// A step that costs chips has a colour of its own, the others take turns
const GONE='#8f1a24',hue=(step,i)=>lean(step.sign)==='cost'?GONE:colors[i%colors.length]
const faces={gold:[[0,'#fff'],[.46,'#fffbd8'],[.48,'#ffe161'],[1,'#ffb20e']],gain:[[0,'#fff'],[.46,'#e4ffe2'],[.48,'#83f79b'],[1,'#22c55c']],cost:[[0,'#fff'],[.46,'#ffe3dc'],[.48,'#ff8f7d'],[1,'#e3261f']]}
const colors=['#09c0ff','#fe3088','#ff7705','#ac3afe','#33efbf','#ed2163']
function circ(c,r){c.beginPath();c.arc(0,0,r,0,tau)}
function disk(c,r,fill,edge,width=4){
 circ(c,r);c.fillStyle=fill;c.fill()
 if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke()}
}
function plate(c,x,y,width,h,fill,edge){
 c.beginPath();c.roundRect(x-width/2,y-h/2,width,h,h*.49)
 c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=3.5;c.stroke()
}
const tips=Array.from({length:8},(_,n)=>[Math.cos(n*tau/8),Math.sin(n*tau/8)])
function glint(c,x,y,rad){
 c.beginPath()
 for(let n=0;n<8;n++){
  const h=n%2?.2*rad:rad
  c.lineTo(x+h*tips[n][0],y+h*tips[n][1])
 }
 c.closePath();c.fillStyle='#fffee3';c.fill()
}
// Only paints are immutable. Re-rasterize text, glints, coin models and
// rotating geometry under the exact animated transform on every frame.
const ink=new WeakMap()
function palette(c){
 let entry=ink.get(c)
 if(!entry){
  const metal=c.createLinearGradient(0,-200,0,200)
  ;['#fffbd2','#ffb22b','#a84614','#fff8b6','#ffac17'].forEach((v,j)=>metal.addColorStop(j*.25,v))
  entry={metal,titles:new Map(),disks:new Map()}
  ink.set(c,entry)
 }
 return entry
}
function diskInk(c,col){
 const {disks}=palette(c)
 if(!disks.has(col)){
  const g=c.createRadialGradient(0,0,124,0,0,359)
  g.addColorStop(0,col);g.addColorStop(.54,col+'9e');g.addColorStop(1,col+'00')
  const face=c.createRadialGradient(0,-91,10,0,-48,255)
  face.addColorStop(0,col);face.addColorStop(.6,'#511155');face.addColorStop(1,'#19002e')
  disks.set(col,{g,face})
 }
 return disks.get(col)
}
function title(c,text,x,y,size,limit,tone,face='gold'){
 c.save();c.translate(x,y)
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 c.font=size+'px Head'
 const {titles}=palette(c)
 const key=face+size
 let g=titles.get(key)
 if(!g){
  g=c.createLinearGradient(0,-size*.55,0,size*.48)
  for(const [n,col] of faces[face])g.addColorStop(n,col)
  titles.set(key,g)
 }
 c.strokeStyle='#200526';c.lineWidth=size*.165;c.strokeText(text,0,size*.08,limit)
 c.strokeStyle=tone;c.lineWidth=size*.091;c.strokeText(text,0,size*.03,limit)
 c.fillStyle=g;c.fillText(text,0,-size*.02,limit)
 c.restore()
}
function model(c,img,x,y,k,frame,a){
 if(!img?.width)return
 c.save();c.translate(x,y);c.rotate(a)
 c.drawImage(img,frame%6*160,Math.floor(frame/6)*160,160,160,-k*.5,-k*.5,k,k)
 c.restore()
}
const spokes=[]
function spray(c,u,i,tone){
 const fade=1-smooth(u),radius=210+240*(1-(1-u)**3)
 if(!fade)return
 c.save()
 c.globalAlpha*=fade
 for(let j=0;j<28+i*5;j++){
  const spoke=spokes[j]??={distance:.76+.4*Math.abs(Math.sin(j*137)),size:Math.abs(Math.sin(j))}
  const a=j*2.399+i*3,rad=radius*spoke.distance
  c.save();c.rotate(a)
  c.fillStyle=j%3?tone:'#fff39a'
  c.fillRect(-3,-rad,5,14+50*fade*spoke.size)
  if(j%5===0)glint(c,0,-rad,17)
  c.restore()
 }
 c.restore()
}
const INK='#fff9de'
// One centered line whose parts have colours of their own
export function sumLine(c,parts,y,limit,size=39){
 c.font=size+'px Tall';c.textBaseline='middle';c.textAlign='left'
 const widths=parts.map(([text])=>c.measureText(text).width),all=widths.reduce((a,b)=>a+b,0)
 c.save();c.translate(0,y);c.scale(Math.min(1,limit/all),1)
 let x=-all/2
 for(const [i,[text,ink]] of parts.entries()){c.fillStyle=ink;c.fillText(text,x,0);x+=widths[i]}
 c.restore()
}
function panel(c,images,step,i,u,time,soft){
 const cost=lean(step.sign)==='cost',col=hue(step,i),m=step.strength
 const pop=soft?1:smooth(u/.15)+.115*Math.sin(unit((u-.15)/.32)*Math.PI)
 const fade=smooth(u/.13)*(1-smooth((u-.86)/.29))
 if(!fade)return
 c.save();c.globalAlpha*=fade
 c.translate(0,soft?0:34*(1-pop)-80*smooth((u-.86)/.29))
 const sc=soft?1:(.78+.22*pop+.09*Math.sin(Math.PI*unit((u-.14)/.33))-.19*smooth((u-.892)/.25))
 c.scale(sc,sc)
 const {g,face}=diskInk(c,col)
 c.fillStyle=g;c.fillRect(-362,-362,724,724)
 if(!soft&&!cost)spray(c,unit((u-.13)/.96),i,col)
 c.save();c.rotate((soft?0:.66*time))
 for(let n=0;n<34;n++){
  c.rotate(tau/34);c.fillStyle=cost?(n%2?'#5a0d14bb':'#a8322fab'):n%2?'#ffbd38bb':'#fff79aab'
  c.beginPath();c.moveTo(-14,-181);c.lineTo(0,-230-(n%3)*16);c.lineTo(14,-181);c.fill()
 }
 c.restore()
 const {metal}=palette(c)
 disk(c,208,'#40082e','#340420',15);disk(c,203,'#270634',metal,12)
 disk(c,177,face,col,5)
 for(let j=0;j<44;j++){
  c.save();c.rotate(j*tau/44);c.translate(0,-187)
  disk(c,5.6,(j+Math.floor(time*18))%3?'#fffad1':'#ff9b1b');c.restore()
 }
 // The name and arithmetic hold still while the model settles.
 const f=soft?2:Math.floor(time*19+step.sample*5)%24
 const both=step.icon.length===2
 c.save();c.shadowColor='#220528';c.shadowBlur=15;c.shadowOffsetY=9
 const size=(both?176:212)*(soft?1:1+.076*Math.sin(u*5.2))
 model(c,images[step.icon[0]],both?-53:0,-109,size,f,soft?0:-.14+.15*Math.sin(6*u))
 if(both)model(c,images[step.icon[1]],54,-95,size*.82,(f+5)%24,soft?0:.18)
 // both relics and their connector stay, the piece they form arrives with the panel and swells once
 if(both&&images[step.artifact]?.width){
  const k=soft?1:.52+.48*smooth(u/.17)+.16*Math.sin(Math.PI*unit((u-.12)/.3))
  model(c,images[step.artifact],0,-105,146*k,f,0)
 }
 c.restore()
 c.save();c.rotate(-.05)
 title(c,step.sign,0,43,134+12*m,403,cost?'#4d0509':'#0b4d28',cost?'cost':'gain')
 c.restore()
 plate(c,0,151,408,62,'#250632','#ffda6d')
 sumLine(c,[[fmt(step.from)+' ',INK],[step.sign,tint(step.sign)],[' '+(step.round?'≈':'=')+' '+fmt(step.total),step.total<0?red:INK]],152,378)
 title(c,step.name.toUpperCase(),0,-242,61,516,'#912050')
 if(!soft&&!cost)for(const d of [-1,1])glint(c,d*162,-35+16*d,11+10*Math.abs(Math.sin(time*8+d)))
 c.restore()
}
export function drawChain(c,images,origin,plan,time,soft=false,slots=[]){
 if(!plan.steps.length||time<0||time>plan.length+.21)return
 const {x,y,r}=origin,k=r/207
 const active=activeSteps(plan,time)
 if(!active.length)return
 const alpha=smooth(time/.078)*(1-smooth((time-plan.length+.03)/.145))
 c.save();c.translate(x,y);c.scale(k,k)
 for(const {step,i,progress} of active){
  const u=progress
  const p=slots[i]
  if(!soft&&p&&u<.36){
   c.save()
   const q=smooth(u/.21),sx=(p.x-x)/k,sy=(p.y-y)/k
   c.globalAlpha*=1-smooth((u-.12)/.24)
   c.strokeStyle='#fff5a2';c.lineWidth=5;c.shadowBlur=13;c.shadowColor=hue(step,i)
   c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(sx*(1-.5*q),sy-156*q,sx*(1-q),sy*(1-q)-72*q);c.stroke()
   model(c,images[step.icon[0]],sx*(1-q),sy*(1-q)-72*q,60+84*q,Math.floor(u*32)%24,-q)
   c.restore()
  }
  panel(c,images,step,i,u,soft?0:time,soft)
 }
 const current=active.at(-1).i
 c.globalAlpha=alpha
 const w=Math.min(106,504/plan.steps.length)
 for(let i=0;i<plan.steps.length;i++){
  const x=(i-(plan.steps.length-1)/2)*w,{sign}=plan.steps[i]
  c.save();c.translate(x,254)
  const lit=i<=current
  plate(c,0,0,w-6,52,'#1d0530',i===current?'#fffbe0':lit?tint(sign):'#7d5a9c')
  c.font='32px Head';c.textAlign='center';c.textBaseline='middle'
  if(lit){
   c.fillStyle=tint(sign)
   c.fillText(sign,0,3,w-17)
  }else{
   const item=plan.steps[i]
   model(c,images[item.icon[0]],0,0,47,soft?0:Math.floor(time*14)%24,0)
  }
  c.restore()
 }
 c.restore()
}
