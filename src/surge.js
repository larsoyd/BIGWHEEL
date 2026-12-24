const clamp=v=>Math.min(1,Math.max(0,v)),tau=Math.PI*2
const tint=['#ff5835','#28eaff','#fc1570','#a853ff']
const rainbow=['#ff2258','#ffac18','#fff672','#68ffc7','#2adaff','#9459ff','#ff67df']
export function tier(r,win,out,award=0){
 if(out)return 'out'
 if(award<0)return 'loss'
 if(win||r.i===0||r.points>=500||r.link||r.flash==='Prism burst')return 'royal'
 if(r.hit||r.points>=300||r.flash)return 'match'
 return r.details.length?'perk':''
}
export function punch(t,kind){
 const k=kind==='royal'?1:kind==='match'?.68:.33
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 if(kind==='loss'){
  const sag=ease(t/.15)*Math.exp(-Math.max(0,t-.15)*3.2)*(1-ease((t-1.5)/.4))
  return {x:0,y:.011*sag,scale:1-.05*sag,roll:-.011*sag}
 }
 const p=d=>ease((t-d)/.085)*Math.exp(-Math.max(0,t-d)*6.7)
 const tail=1-ease((t-(kind==='royal'||kind==='match'?1.77:.84))/.26)
 const hit=k*tail*(p(.013)+.5*p(.211)+(kind==='royal'?.64*p(1.235)+.25*p(1.697):0))
 const swell=kind==='royal'?.034*ease(t*3)*ease((2-t)*2):0
 return {x:.006*Math.sin(41*t)*hit,y:.007*Math.cos(35*t)*hit,scale:1+hit*.082+swell,roll:hit*.014*Math.sin(36*t)}
}
function line(c,a,b,x,y){
 c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()
}
// Each shell reuses the same 42 directions and velocities throughout its life.
const shells=new Map([-9,-1,1,9].map(seed=>[seed,Array.from({length:42},(_,j)=>{
 const a=j*2.39996+seed,v=.54+.48*Math.abs(Math.sin(j*157.16+seed))
 return {x:v*Math.cos(a),y:v*Math.sin(a),phase:a*11}
})]))
const streaks=Array.from({length:115},(_,j)=>{
 const a=j*2.399963
 return {dx:Math.cos(a),dy:Math.sin(a),opacity:.45+.44*Math.sin(j*56)**2}
})
function firework(c,x,y,t,r,seed,color){
 if(t<=0||t>=1.12)return
 c.save();c.translate(x,y)
 const shell=shells.get(seed),old=Math.max(0,t-.11)
 const d=1-Math.exp(-t*3.1),last=1-Math.exp(-old*3.1)
 c.lineWidth=r*.018
 for(let j=0;j<shell.length;j++){
  const p=shell[j],dx=r*p.x,dy=r*p.y
  const px=dx*d,py=dy*d+r*.48*t*t
  c.globalAlpha=clamp(1.25-t*1.14)*(.65+.35*Math.cos(p.phase+t*17))
  if(j%3!==2)c.strokeStyle=j%3?color:'#fff389'
  line(c,dx*last,dy*last+r*.48*old*old,px,py)
  c.fillStyle=j%2?'#ffffff':'#ffffa8';c.fillRect(px,py,r*.021,r*.021)
 }
 c.restore()
}
function lightning(c,t,r,sign,col){
 c.save();c.scale(sign,1);c.lineCap='round';c.lineJoin='round'
 c.beginPath()
 for(let i=0;i<28;i++){
   const a=t*3+i*.29,x=i/27
   const j= Math.sin(a*3+Math.sin(7*i+t*22)*3)
   c.lineTo(r*(.885+.86*x+.065*j),r*(.2+.22*Math.sin(t*7+x*5)+.07*Math.sin(92*i+t*29)-.93*x))
 }
 for(let [width,hue,alpha] of [[.096,col,.16],[.036,col,.78],[.011,'#fffae5',1]]){
  c.save();c.strokeStyle=hue;c.lineWidth=r*width;c.globalAlpha*=alpha;c.stroke();c.restore()
 }
 c.restore()
}
const banners=new WeakMap()
function ribbonInk(c,style){
 let inks=banners.get(c)
 if(!inks)banners.set(c,inks=[])
 if(inks[style])return inks[style]
 const g=c.createLinearGradient(0,-56,0,50)
 g.addColorStop(0,tint[style]);g.addColorStop(.51,'#4d1258');g.addColorStop(1,'#1b0736')
 return inks[style]=g
}
function charm(c,img,phase,x,y,size,theta){
 if(!img||!img.width)return
 let n=Math.floor(phase*14)%24
 c.save();c.translate(x,y);c.rotate(theta)
 const g=c.createRadialGradient(0,0,0,0,0,size*.68)
 g.addColorStop(0,'#fffee6');g.addColorStop(.28,'#ffab1ebd');g.addColorStop(1,'#ff631300')
 c.fillStyle=g;c.fillRect(-size,-size,size*2,size*2)
 c.drawImage(img,n%6*160,Math.floor(n/6)*160,160,160,-size/2,-size/2,size,size)
 c.restore()
}
// The light goes out from the edges and ash comes down
function sink(c,t,w,h){
 const u=Math.min(1,t/.24),out=clamp((t-1.3)/.7),dark=u*(2-u)*(1-out*out*(3-2*out))
 const far=Math.hypot(w,h)*.54,g=c.createRadialGradient(w/2,h/2,h*.3,w/2,h/2,far)
 g.addColorStop(0,'#26000500');g.addColorStop(.42,'#3d040b8c');g.addColorStop(1,'#120003ee')
 c.save();c.globalAlpha=dark;c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let j=0;j<54;j++){
  const {dx,dy,opacity}=streaks[j],fall=(j*.618+t*(.34+.2*Math.abs(dy)))%1
  c.globalAlpha=dark*opacity*Math.sin(fall*Math.PI);c.fillStyle=j%3?'#8e1a1c':'#e0533c'
  c.fillRect(w*(.5+.5*dx)+w*.01*Math.sin(t*3+j),h*fall,h*.0022,h*(.006+.013*Math.abs(dx)))
 }
 c.restore()
}
export function drawSurge(c,assets,result,t,w,h){
 if(!result||t<0||t>=2.05)return
 if(result.kind==='loss'){sink(c,t,w,h);return}
 const {kind,style=0,icons=[],tag,charge,plan}=result
 const big=kind==='royal',minor=kind==='perk'||kind==='out'
 const end=minor?1.12:2.05
 if(t>=end)return
 const mobile=w/h<=1.1,unit=mobile?Math.min(.01*w,.0057*h):Math.min(.01*h,.00618*w)
 const r=unit*36.5,x=w/2,y=h*.5-unit*(mobile?11.6:6)
 const fade=clamp(t*11)*clamp((end-t)*3.2)
 c.save()
 c.globalCompositeOperation='lighter'
 if(big){
  const u=Math.min(w*.28,h*.285)
  for(const s of [-1,1]){
   firework(c,x+s*w*.351,h*.25,t-.15-(s+1)*.063,u,s,tint[style])
   firework(c,x+s*w*.33,h*.705,t-.665-(s-1)*.093,u*.84,s,'#ffb111')
   firework(c,x+s*w*.235,h*.154,t-1.196,u*.72,s*9,'#52dfff')
  }
 }
 c.translate(x,y)
 // A turbine of light grows with the actual number of impacts. The last beat releases the ring.
 if(plan&&plan.rank>=2&&!minor){
  const progress=charge?.progress??1,hit=charge?.pulse||0
  const rad=r*(.745+.086*progress+.041*hit)
  c.save()
  c.rotate(t*1.67+progress*.54)
  c.lineWidth=r*(.014+hit*.008)
  // Group equal paint states without merging antialiased path edges.
  for(let i=0;i<64;i++){
   c.rotate(tau/64)
   const filled=i<progress*64
   if(!i||(!filled&&i-1<progress*64)){
    c.globalAlpha=fade*(filled?.92:.18)
    if(!filled)c.strokeStyle='#fff6cd'
   }
   if(filled&&i%4<2)c.strokeStyle=i%4?tint[style]:'#fff9a3'
   const len=.022+(filled?.026+.024*Math.sin(t*21+i*.37)+.07*hit:0)
   line(c,0,rad,0,rad+r*len)
  }
  c.restore()
 }
 for(let j=0;j<(big?115:44);j++){
  const {dx,dy,opacity}=streaks[j],dr=(j*.618+t*1.71)%1
  const d=r*(.68+dr*(big?1.93:1.04)),len=r*(.064+.36*dr)
  c.strokeStyle=j%3?rainbow[(j+style)%7]:'#fffbd2';c.globalAlpha=fade*(1-dr)*opacity
  c.lineWidth=unit*(j%4?.29:.82)
  line(c,dx*d,dy*d,dx*(d+len),dy*(d+len))
 }
 if(!minor){
  for(let j=0;j<3;j++){
   const age=t-[.04,.25,1.235][j]
   if(age<=0||age>.7||(!big&&j===2))continue
   c.globalAlpha=fade*(1-age/.7)**2;c.lineWidth=r*.032
   c.strokeStyle=j===1?tint[style]:'#ffdf77'
   c.beginPath();c.arc(0,0,r*(.5+2.35*age),0,tau);c.stroke()
  }
  for(const s of [-1,1]){
   c.globalAlpha=fade*.78
   lightning(c,t,r,s,style===1?rainbow[Math.floor(t*5)%7]:tint[style])
   for(let j=0;j<(big?5:3);j++){
    c.save();c.scale(s,1);c.rotate(-.56+.28*j+.15*Math.sin(t*3))
    c.globalAlpha=fade*.63;c.lineWidth=r*.013
    c.strokeStyle=style===1?rainbow[j]:j%2?'#ffe890':tint[style]
    const q=(t*4.3+j*1.8)%tau
    c.beginPath();c.ellipse(0,0,r*(.9+j*.047),r*(.72+j*.05),0,q,q+.79);c.stroke()
    c.restore()
   }
  }
 }
 c.globalCompositeOperation='source-over';c.globalAlpha=fade
 if(!minor)for(const s of [-1,1]){
  const i=s<0?0:1,dist=Math.min(w*.397,r*(.923+.11*Math.cos(5*t+i*.34)))
  const pos=clamp((t-.05)/.4)
  const sz=r*(big?.421:.292)*(1-(1-pos)**2*Math.cos(pos*6))*(.96+.12*Math.sin(t*9))
  charm(c,assets[icons[i]],t+i,dist*s,-r*(.11+.48*Math.sin(3*t+i*.54))+r*(1-pos)**2,sz,s*.3*Math.sin(t*8))
 }
 // A compact enamel ribbon spells out the actual power that fired.
 if(tag&&!minor&&t>.395){
  const u=clamp((t-.395)/.31),k=unit*.082*(1-(1-u)**2*Math.cos(5.5*u))
  c.translate(0,r*(.756+.018*Math.sin(t*7)));c.rotate(-.044);c.scale(k,k)
  c.beginPath()
  const points=[[-285,-44],[-225,-39],[-213,-54],[213,-54],[225,-39],[285,-44],[248,3],[264,47],[188,39],[172,51],[-172,51],[-188,39],[-264,47],[-248,3]]
  for(let p of points)c.lineTo(...p)
  c.closePath();c.lineJoin='round';c.strokeStyle='#350331';c.lineWidth=19;c.stroke();c.strokeStyle='#ffdc59';c.lineWidth=7;c.stroke()
  c.fillStyle=ribbonInk(c,style);c.fill()
  c.font='61px Head';c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#ffcd48';c.fillText(tag.toUpperCase(),0,5,403)
  c.fillStyle='#fff9cc';c.fillText(tag.toUpperCase(),0,0,403)
  for(const s of [-1,1]){c.beginPath();c.moveTo(s*233,-17);c.lineTo(s*245,0);c.lineTo(s*233,17);c.lineTo(s*221,0);c.fill()}
 }
 c.restore()
}
