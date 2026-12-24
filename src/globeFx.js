import {sumLine} from './chainFx.js'
import {red} from './signs.js'
const TAU=Math.PI*2
const sat=x=>Math.min(1,Math.max(0,x))
const hue=['#ff1a68','#04dbff','#ae37ff','#ffba09']
const width=[.542,.366,.548,.539,.574,.543,.543,.527,.533,.543,.885]
export function layout(text,t){
 const ids=[...text].map(c=>c==='+'?10:c==='−'?11:+c)
 const span=ids.map(c=>(c>9?.51:width[c])+.065),total=span.reduce((s,n)=>s+n,0),h=Math.min(.658,1.71/total)
 let x=-total*h/2
 return ids.map((id,j)=>{
  let u=sat((t-.124-j*.044)/.314),q=1-u,y=-.061-.36*q*q+.104*Math.sin(u*Math.PI*2.15)*q
  let z=1.11+.2*q,angle=-1.52*q*q+.18*Math.sin(Math.PI*2*u)*q+.055*Math.sin(t*5+j*.35)*u
  let size=h*(1-q**2*Math.cos(u*6.28))*(id>9?.53:1)
  let info={id,x:x+span[j]*.5*h,y,z,angle,size}
  x+=span[j]*h;return info
 })
}
// The sheet has no minus, so the bar of its plus stands in for one
export function glyph(c,sheet,id,row,x,y,d){
 const bar=id===11,h=bar?62:192
 c.drawImage(sheet,(id-bar)*192,row*192+(192-h)/2,192,h,x-d/2,y-d*h/384,d,d*h/192)
}
const circ=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,TAU)}
// Gradient coordinates are evaluated under the current transform at paint time.
const palettes=new WeakMap()
function paints(c,suit,col){
 let list=palettes.get(c)
 if(!list)palettes.set(c,list=[])
 if(list[suit])return list[suit]
 const metal=c.createLinearGradient(-.64,-.91,.73,.92)
 ;['#ff9b06','#fffed6','#ffa30b','#8b2600','#fff49b','#ffb914','#ffe895'].forEach((v,i)=>metal.addColorStop(i/6,v))
 const glow=c.createRadialGradient(0,0,.7,0,0,1.57)
 glow.addColorStop(0,'#000322e6');glow.addColorStop(.33,col+'ee');glow.addColorStop(.68,col+'54');glow.addColorStop(1,col+'00')
 const g=c.createLinearGradient(0,-286,0,-136)
 g.addColorStop(0,'#fffbc1');g.addColorStop(.43,'white');g.addColorStop(.48,'#ffec92');g.addColorStop(1,'#ffbe13')
 return list[suit]={glow,metal,headlineInk:g}
}
// The word above the globe
function title(c,headline,inks){
 c.save()
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 c.font='124px Head';c.scale(.00268,.00268)
 const n=headline.toUpperCase()
 c.strokeStyle=inks.edge;c.lineWidth=24;c.strokeText(n,0,-204,919)
 c.strokeStyle=inks.rim;c.lineWidth=13;c.strokeText(n,0,-212,919)
 c.fillStyle=inks.under;c.fillText(n,0,-211,919)
 c.fillStyle=inks.face;c.fillText(n,0,-220,919);c.restore()
}
// The way each crack runs from the point where the ball was struck, as turns and lengths
const cracks=[[.35,[.32,.3,.34],[.5,-.7,.4]],[1.5,[.26,.36,.3],[-.5,.6,-.4]],[2.6,[.34,.24,.36],[.6,-.5,.5]],[3.6,[.24,.34,.38],[-.6,.5,-.3]],[4.7,[.3,.3,.3],[.4,-.6,.6]],[5.6,[.28,.32,.34],[-.4,.7,-.5]]]
// A ball that has gone out: it drops in, cracks and goes down. It has no gold, no rays and no orbits
function deadGlobe(c,{headline,sub},t,layer,soft){
 const w=c.canvas.width,k=w/3.35,leave=soft?0:sat((t-1.69)/.36)
 const land=soft?1:sat(t/.2),knock=soft?0:.045*Math.sin(sat((t-.2)/.26)*Math.PI),split=soft?1:sat((t-.19)/.16)
 c.save();c.translate(w/2,w/2+k*(-.75*(1-land)**2+knock+.34*leave**2));c.scale(k*(1-.12*leave),k*(1-.12*leave))
 c.globalAlpha=sat(t*14)*(1-leave**2)
 const smoke=c.createRadialGradient(0,0,.8,0,0,1.6)
 smoke.addColorStop(0,'#120003f2');smoke.addColorStop(.4,'#46060daa');smoke.addColorStop(1,'#46060d00')
 c.fillStyle=smoke;c.fillRect(-1.6,-1.6,3.2,3.2)
 c.save();c.rotate(.04)
 if(layer)layer(c,null,2,4)
 else{
  const g=c.createRadialGradient(-.3,-.4,.1,0,0,1)
  g.addColorStop(0,'#8c2a2e');g.addColorStop(.5,'#4a0a12');g.addColorStop(1,'#170005')
  circ(c,0,0,1);c.fillStyle=g;c.fill()
 }
 circ(c,0,0,.97);c.clip()
 for(const [ink,width] of [['#080001',.06],['#ff5a36',.016]]){
  c.strokeStyle=ink;c.lineWidth=width;c.lineJoin='bevel';c.beginPath()
  for(const [start,lengths,turns] of cracks){
   let a=start,x=.12,y=-.1,left=split*3
   c.moveTo(x,y)
   for(const [i,length] of lengths.entries()){
    const part=sat(left-i)
    if(!part)break
    a+=turns[i]*(i?1:.3);x+=Math.cos(a)*length*part;y+=Math.sin(a)*length*part;c.lineTo(x,y)
   }
  }
  c.stroke()
 }
 c.restore()
 circ(c,0,0,.999);c.strokeStyle='#1c0408';c.lineWidth=.075;c.stroke()
 circ(c,0,0,.985);c.strokeStyle='#8d3a35';c.lineWidth=.02;c.stroke()
 const head=soft?1:sat((t-.16)/.14)
 if(head){
  c.save();c.globalAlpha*=head
  title(c,headline,{edge:'#1a0004',rim:'#5c0a10',under:'#a5201d',face:'#ffb9a4'});c.restore()
 }
 if(t>.34&&sub){
  c.save();c.scale(.0025,.0025)
  c.fillStyle='#1d0208';c.strokeStyle='#b8443a';c.lineWidth=5
  c.beginPath();c.roundRect(-250,211,500,86,14);c.fill();c.stroke()
  const [,text,amount='']=/^(.*?)( [+−×÷≤]\S+)?$/.exec(sub)
  sumLine(c,[[text,'#ffcdbc'],[amount,red]],254,460,56)
  c.restore()
 }
 c.restore()
}
export function drawGlobe(c,assets,data,t,layer,soft=false){
 if(data.loss){
  c.clearRect(0,0,c.canvas.width,c.canvas.width)
  if(t<=2.05)deadGlobe(c,data,t,layer,soft)
  return
 }
 const {suit,value,headline,sub}=data,col=hue[suit]
 const w=c.canvas.width,center=w/2,k=w/3.35
 c.clearRect(0,0,w,w)
 const u=sat(t/.39),leave=sat((t-1.69)/.36)
 if(t>2.05)return
 const size=soft?1:Math.max(.001,(1-(1-u)**2*Math.cos(u*5.77))*(1-leave**3))
 const rise=soft?0:-.19*Math.sin(u*Math.PI)+.038*Math.sin(t*5.3)-.19*leave
 c.save();c.translate(center,center+rise*k);c.scale(k*size,k*size);c.globalAlpha=sat(t*18)*(1-leave**2)
 const {glow,metal,headlineInk}=paints(c,suit,col)
 c.fillStyle=glow;c.fillRect(-1.6,-1.6,3.2,3.2)
 c.save()
 for(let j=0;j<40;j++){
  const a=TAU*j/40+t*.47
  c.save();c.rotate(a)
  let L=1.2+.22*Math.sin(5.4*t+3.1*j)
  let g=c.createLinearGradient(0,-.8,0,-L)
  g.addColorStop(0,'#fffec7de');g.addColorStop(1,'#ffffff00')
  c.fillStyle=g;c.beginPath();c.moveTo(0,-.74);c.lineTo(-.049,-L);c.lineTo(.049,-L);c.fill();c.restore()
 }
 c.restore()
 function orbit(j,front){
  c.save()
  const a=(j===0?1:-1)*(.377+.13*Math.cos(t*3))+1.6*(1-u)**2
  c.rotate(a)
  const rx=1.29+j*.076,ry=.64+.13*Math.sin(t*3.1+j)
  c.beginPath();c.ellipse(0,0,rx,ry,0,front?0:Math.PI,front?Math.PI:TAU)
  c.strokeStyle=metal;c.lineWidth=j?.017:.034;c.stroke()
  c.strokeStyle='#ffffe5';c.lineWidth=.006;c.stroke()
  for(let n=0;n<3;n++){
   const h=(t*4.85*(1+j*.21)+n*TAU/3+j*.9)%TAU
   if((h<Math.PI)!==front)continue
   const x=Math.cos(h)*rx,y=Math.sin(h)*ry
   circ(c,x,y,.054);c.fillStyle=metal;c.fill()
   circ(c,x-.01,y-.01,.028);c.fillStyle='#fffbea';c.fill()
  }
  c.restore()
 }
 orbit(0,false);orbit(1,false)
 // Live awards render their digits once on the flight stamp. Only
 // the standalone globe needs animated glyph geometry in this pass.
 const digits=data.noDigits?null:layout(value,t)
 if(digits)for(const d of digits)d.size*=1+(data.pulse||0)*.061
 if(layer)layer(c,digits,t,suit)
 else{
  c.save();c.rotate(-3.17*(1-u)**3)
  c.drawImage(assets.orbs,512*(suit%2),512*(suit>>1),512,512,-1,-1,2,2)
  c.restore()
 }
 circ(c,0,0,.999);c.strokeStyle=metal;c.lineWidth=.048;c.stroke()
 circ(c,0,0,.966);c.strokeStyle='#fffcb5';c.lineWidth=.009;c.stroke()
 function chips(){
  for(let j=0;j<32;j++){
   const a=j*TAU/32+t*.46
   circ(c,Math.sin(a)*.923,Math.cos(a)*.923,.018+.009*Math.sin(a*7-t*7))
   c.fillStyle='#fffabe';c.fill()
  }
 }
 chips()
 orbit(0,true);orbit(1,true)
 // The screen-space type has its own depth pass so the orbit cannot obscure the award.
 if(!data.noDigits&&layer)layer(c,digits,t,'+−'.indexOf(value[0])+1,true)
 else if(!data.noDigits)for(const {id,x,y,angle,size:h} of digits){
  if(h<.01)continue
  let d=h*1.17
  c.save();c.translate(x,-y);c.shadowColor='#22012d';c.shadowBlur=k*.032;c.shadowOffsetY=k*.042
  glyph(c,assets.numerals,id,Math.min(9,Math.round(Math.abs(angle)/.168)),0,0,d);c.restore()
 }
 const headU=sat((t-.12)/.245)
 if(headU>0){
  c.save()
  c.scale(1-(1-headU)**2,1-(1-headU)**2)
  c.rotate(-.07+.085*(1-headU))
  title(c,headline,{edge:'#370329',rim:'#bd2416',under:'#ff8922',face:headlineInk});c.restore()
  const icon=assets.charms[suit],f=2*Math.floor(t*12)%48
  if(icon&&icon.width>0){
   const q=f/2,sz=.557
   c.drawImage(icon,q%6*160,Math.floor(q/6)*160,160,160,-sz/2,-1.28,sz,sz)
  }
 }
 if(t>.34){
  c.save();c.scale(.0025,.0025)
  c.fillStyle='#280634';c.strokeStyle='#ffd65c';c.lineWidth=5
  c.beginPath();c.roundRect(-218,211,436,86,40);c.fill();c.stroke()
  c.font='56px Tall';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffed94';c.fillText(sub,0,254,384)
  c.restore()
 }
 for(let j=0;j<4;j++){
  let a=j*1.56+.61+.12*Math.sin(t*4.2+j),v=.098+.043*Math.sin(t*7+j)
  c.save();c.translate(Math.sin(a),Math.cos(a));c.rotate(.33*t)
  c.fillStyle='#fffce3';c.beginPath()
  for(let b=0;b<8;b++){let q=b%2?v*.19:v;c.lineTo(q*Math.sin(b*TAU/8),q*Math.cos(b*TAU/8))}
  c.fill();c.restore()
 }
 c.restore()
}
