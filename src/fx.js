import {painted} from './ready.js'
const TAU=Math.PI*2,r=Math.random
// The stand-alone CPU artwork/export tools keep their exact Skia stroke.
// For live canvases the game supplies a ring painter with no stroked paths.
function strokeWave(c,x,y,r,width){
 c.lineWidth=width;c.strokeStyle='#ffec85'
 c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()
}
export function cabinetWave(c,x,y,r,width){
 const a=r-width*.5,b=r+width*.5
 const right=c.canvas.width,bottom=c.canvas.height
 const far=Math.hypot(Math.max(x,right-x),Math.max(y,bottom-y))
 // A hidden preview can start with a one-pixel canvas. Its inner
 // antialiasing radius would be negative and stop the payout animation.
 if(a<.5||a>=far+1)return
 // Alpha falls over one backing pixel on each edge. Skip the transparent
 // central square to keep the number of shaded pixels bounded.
 const g=c.createRadialGradient(x,y,a-.5,x,y,b+.5)
 const edge=Math.min(.5,1/(width+1))
 g.addColorStop(0,'#ffec8500');g.addColorStop(edge,'#ffec85')
 g.addColorStop(1-edge,'#ffec85');g.addColorStop(1,'#ffec8500')
 c.fillStyle=g
 const outer=Math.ceil(b+1),inner=Math.floor((a-1)*Math.SQRT1_2)
 const l=Math.floor(x-inner),t=Math.floor(y-inner),w=Math.floor(2*inner)
 const X=Math.floor(x-outer),Y=Math.floor(y-outer),d=outer*2+2
 c.fillRect(X,Y,d,t-Y);c.fillRect(X,t+w,d,Y+d-t-w)
 c.fillRect(X,t,l-X,w);c.fillRect(l+w,t,X+d-l-w,w)
}
export function makeFX(paintWave=strokeWave){
 const back=document.querySelector('#skyFX'),front=document.querySelector('#effects'),bg=back.getContext('2d'),fg=front.getContext('2d')
 const wheel=document.querySelector('#wheel')
 const particles=[],free=[],bulbs=[],beams=[],rings=[]
 let w,h,x,y,rad,start=0,amount=0
 const glow=document.createElement('canvas');glow.width=glow.height=100
 const gc=glow.getContext('2d'),hue=gc.createRadialGradient(50,50,0,50,50,50)
 hue.addColorStop(0,'#ffffcd');hue.addColorStop(.22,'#ffb128cc');hue.addColorStop(.51,'#ff670068');hue.addColorStop(1,'#ff5e0000')
 gc.fillStyle=hue;gc.fillRect(0,0,100,100)
 const token=document.createElement('canvas')
 token.width=token.height=96
 const face=token.getContext('2d')
 face.setTransform(32,0,0,32,48,48)
 const gold=face.createLinearGradient(-1,-1,.78,1)
 gold.addColorStop(0,'#fff992')
 gold.addColorStop(.46,'#ffd600')
 gold.addColorStop(.49,'#ff9b00')
 gold.addColorStop(1,'#ffcb08')
 face.fillStyle=gold
 face.strokeStyle='#fffb9b'
 face.lineWidth=.2
 face.beginPath()
 face.arc(0,0,1.3,0,TAU)
 face.fill()
 face.stroke()
 face.strokeStyle='#df7600'
 face.beginPath()
 face.arc(0,0,.83,0,TAU)
 face.stroke()
 face.fillStyle='#fff5a8'
 face.beginPath()
 for(let j=0;j<10;j++){
  const a=j*TAU/10,h=j%2?.31:.74
  face.lineTo(Math.sin(a)*h,-Math.cos(a)*h)
 }
 face.fill()
 const colors=['#ffde41','#ffffad','#ff3a98','#fff','#40eeff','#d886ff']
 const dots=Array.from({length:42},()=>[r()*TAU,r(),r()*5+1,r()*2])
 function resize(){
  w=innerWidth;h=innerHeight
  const b=wheel.getBoundingClientRect()
  x=w/2;y=b.top+b.height*.51;rad=b.width*.45
  for(const canvas of [back,front]){
   if(canvas.width!==w)canvas.width=w
   if(canvas.height!==h)canvas.height=h
  }
  for(let i=0;i<48;i++){
   const a=i*TAU/48
   bulbs[i]={phase:6*a,x:x+Math.sin(a)*rad*.918,y:y-Math.cos(a)*rad*.918}
  }
  // cones and rings are drawn once here and stamped, a path on these layers multisamples the whole screen
  for(let i=0;i<3;i++){
   const W=rad*(i%2?.27:.064),L=rad*2.35,color=i?'#1dbdff':'#fe1b94'
   const cone=beams[i]?.cone??document.createElement('canvas'),c=cone.getContext('2d')
   cone.width=Math.ceil(2*W);cone.height=Math.ceil(L)
   c.scale(cone.width/(2*W),cone.height/L);c.translate(W,L)
   const g=c.createLinearGradient(-W,0,W,0)
   g.addColorStop(0,color+'00');g.addColorStop(.38,color+'64');g.addColorStop(.5,i%2?color:'#d9eaff');g.addColorStop(.62,color+'64');g.addColorStop(1,color+'00')
   c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(-W,-L);c.lineTo(W,-L);c.fill()
   beams[i]={W,L,cone}
  }
  for(let i=0;i<3;i++){
   const radius=rad*(1.017+.044*i),width=rad*(.01+.009*i),half=Math.ceil(radius+width/2+1)
   const ring=rings[i]?.ring??document.createElement('canvas'),c=ring.getContext('2d')
   ring.width=ring.height=2*half
   c.strokeStyle=['#fd2388','#19ddff','#ffc45c'][i];c.lineWidth=width
   c.beginPath();c.arc(half,half,radius,0,5.7);c.stroke()
   rings[i]={radius,half,ring}
  }
 }
 resize();addEventListener('resize',resize)
 function burst(t,size,soft){
   if(soft)return
   start=t;amount=size
   for(let i=0;i<Math.floor(43*size);i++){
    let a=r()*TAU,v=(r()*1.95+.42)*rad
    const p=free.pop()||{}
    p.x=x;p.y=y;p.vx=Math.cos(a)*v;p.vy=Math.sin(a)*v-rad*.86
    p.z=r()*rad*.027+3;p.angle=r()*TAU;p.life=1.04+r()*.86
    p.c=colors[i%6];p.coin=i%4===0;p.age=0
    particles.push(p)
   }
 }
 function lights(t,heat,beat){
  bg.globalCompositeOperation='lighter'
  for(let i=0;i<dots.length;i++){
    const [angle,j,s,k]=dots[i],a=angle+t*.055,prog=(j+t*.088)%1,dist=rad*(.8+prog*1.53)
    const sin=Math.sin(a),cos=Math.cos(a),width=s*.51
    bg.globalAlpha=(.03+Math.pow(Math.cos(k+t*s*.45),4)*.37)*Math.sin(prog*3.14)
    // a butt-capped streak is a rect laid along its spoke
    bg.setTransform(sin,cos,-cos,sin,x+sin*dist,y+cos*dist)
    bg.fillStyle=colors[i%6];bg.fillRect(0,-width/2,1+heat*rad*.22*(s/6),width)
  }
  bg.setTransform(1,0,0,1,0,0)
  bg.globalCompositeOperation='source-over';bg.globalAlpha=1
  if(heat+beat>.025){
   for(let i=0;i<3;i++){
    const {radius,half,ring}=rings[i],k=1+rad*beat*.024/radius,a=t*(2+i)
    bg.globalAlpha=(heat*.38+beat*.083)*(1-i*.22)
    bg.setTransform(k*Math.cos(a),k*Math.sin(a),-k*Math.sin(a),k*Math.cos(a),x,y)
    bg.drawImage(ring,-half,-half)
   }
   bg.setTransform(1,0,0,1,0,0)
  }
  // Paired searchlights follow the kick. They stay behind the cabinet and HUD.
  const energy=amount?Math.max(0,1-Math.max(0,t-start)/1.44)*Math.min(1,amount*.38):0
  const mix=Math.min(1,.08*beat+.46*heat+energy)
  if(mix>0){
   bg.save();bg.globalCompositeOperation='lighter'
   for(let sign of [-1,1]){
    const ox=x+sign*rad*.72,oy=y+rad*.86
    for(let i=0;i<3;i++){
     let a=sign*(.056+i*.25+.26*Math.sin(t*1.52+i*.25))
     bg.save();bg.translate(ox,oy);bg.rotate(a)
     bg.globalAlpha=(i%2?.28:.49)*mix
     const {W,L,cone}=beams[i]
     bg.drawImage(cone,-W,-L,2*W,L);bg.restore()
    }
   }
   bg.restore()
  }
  // Incandescent halo and anamorphic glints on the bulbs, also active on baked plates.
  fg.save();fg.globalCompositeOperation='lighter'
  const baked=wheel.dataset.renderer==='blender'
  const phase=t*3.3+heat*.85
  for(let i=0;i<48;i++){
   const bulb=bulbs[i],ch=Math.max(0,Math.cos(bulb.phase+phase))**3
   const xx=bulb.x,yy=bulb.y-(baked?rad*.022:0)
   const size=rad*(.09+.037*ch+.04*energy)
   fg.globalAlpha=(baked?.53:.23)*(.27+.6*ch+.33*beat+heat*.42+energy)
   fg.drawImage(glow,xx-size,yy-size,2*size,2*size)
   if(i%3!==0)continue
   let b=Math.max(0,Math.cos(t*2.71+1.9*i))**34
   if(b>.05){
    fg.save();fg.globalAlpha=b*.84;fg.translate(xx,yy);fg.rotate(.28*Math.cos(t+i))
    fg.fillStyle='#fffdc8'
    for(let n=0;n<2;n++){
     fg.rotate(Math.PI/2);const u=size*(n?.87:.65)
     // the diamond is a square turned 45 degrees and squashed
     fg.save();fg.scale(u,size*.081);fg.rotate(Math.PI/4);fg.fillRect(-Math.SQRT1_2,-Math.SQRT1_2,Math.SQRT2,Math.SQRT2);fg.restore()
    }
    fg.restore()
   }
  }
  fg.restore()
  if(t-start<.9&&amount>0){
   // A click can timestamp a burst after this frame started on a busy device.
   const f=Math.max(0,t-start)/.9
   fg.globalAlpha=(1-f)**3*.88
   paintWave(fg,x,y,rad*(.28+f*2.7),rad*(.06*(1-f)));fg.globalAlpha=1
  }
 }
 let shown=false
 function draw(t,dt,heat,beat,soft,hidden=false){
  // Clear once when covered. Keep integrating so a brief menu visit
  // never pauses a shower of coins or replays it on the next run.
  const visible=!hidden&&!soft
  if(shown||visible){bg.clearRect(0,0,w,h);fg.clearRect(0,0,w,h)}
  shown=visible
  if(soft){while(particles.length)free.push(particles.pop());return}
  if(visible)lights(t,heat,beat)
  if(!particles.length)return
  const drag=Math.exp(-dt*.6)
  let alive=0
  if(visible)fg.save()
  for(let i=0;i<particles.length;i++){
   const p=particles[i]
   p.age+=dt
   if(p.age>=p.life){free.push(p);continue}
   particles[alive++]=p
   p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=rad*2.57*dt;p.vx*=drag
   if(hidden)continue
   // Same operation order as translate / rotate / scale. Multiplying
   // these in JS changes subpixel coverage on Skia.
   fg.setTransform(1,0,0,1,p.x,p.y)
   fg.rotate(p.angle+p.age*7);fg.scale(p.z*Math.max(.2,Math.abs(Math.cos(p.angle+p.age*10))),p.z)
   fg.globalAlpha=Math.min(1,(p.life-p.age)*3)
   if(p.coin)fg.drawImage(token,-1.5,-1.5,3,3)
   else{fg.fillStyle=p.c;fg.fillRect(-.46,-.75,.92,1.5)}
  }
  if(visible)fg.restore()
  particles.length=alive
 }
 // one faint burst while the lobby covers both layers, the first frame of the game ends it
 let trial=false
 function unveil(){
  trial=false;amount=0
  for(const el of [back,front])el.classList.remove('faint')
  while(particles.length)free.push(particles.pop())
 }
 function* rehearse(covered){
  yield ()=>{
   if(!covered())return
   trial=true;burst(0,1,false)
   for(const el of [back,front])el.classList.add('faint')
  }
  for(let i=0;i<20;i++)yield ()=>{
   if(!trial)return
   draw(i*.1,.1,i%4/3,i%3/2,false)
   return painted()
  }
  yield ()=>{if(trial)unveil()}
 }
 function paint(t,dt,heat,beat,soft,hidden=false){
  if(trial&&hidden)return
  if(trial)unveil()
  draw(t,dt,heat,beat,soft,hidden)
 }
 return {burst,paint,rehearse}
}
