import {dealPlan} from './deal.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const tau=Math.PI*2
const shards=Array.from({length:159},(_,j)=>({
 x:Math.cos(j*2.39996),y:Math.sin(j*2.39996),v:.63+.42*Math.cos(j*135.52),
 delay:(j%13)*.017,color:['#fff8c6','#ffc047','#ff8628','#fffef2'][j%4]
}))
const rays=Array.from({length:52},(_,j)=>({angle:j*2.39996,outer:.7*Math.sin(23*j),inner:.968+.15*Math.sin(j)}))
const star=Array.from({length:8},(_,j)=>[Math.cos(j*tau/8),Math.sin(j*tau/8)])
export function goldBurst(c,cx,cy,r,time,w,h){
 if(time<-.79||time>1.74)return
 c.save();c.translate(cx,cy)
 const build=ease((time+.79)/.78),u=Math.max(0,time),env=1-ease((u-.39)/1.31)
 const peak=ease((time+.08)/.165)*(1-ease((u-.12)/.51))
 c.globalAlpha=env*build
 c.globalCompositeOperation='lighter'
 const halo=c.createRadialGradient(0,0,r*.09,0,0,3.8*r)
 halo.addColorStop(0,'#ffb00e05');halo.addColorStop(.26,'#ff9b0a34');halo.addColorStop(.45,'#ff730b33');halo.addColorStop(1,'#ff681000')
 c.fillStyle=halo;c.fillRect(-w,-h,2*w,2*h)
 for(let j=0;j<52;j++){
  const ray=rays[j],a=ray.angle+.241*time,outer=(1.87+2.6*peak+ray.outer)*r,inner=ray.inner*r
  c.save();c.rotate(a)
  const g=c.createLinearGradient(0,inner,0,Math.max(inner+.1,outer))
  g.addColorStop(0,j%3?'#ff8b1931':'#fff49695');g.addColorStop(1,'#ffa31800')
  c.fillStyle=g;c.beginPath();c.moveTo(-2,inner);c.lineTo(-.111*r,outer);c.lineTo(.11*r,outer);c.lineTo(3,inner);c.fill();c.restore()
 }
 for(let j=0;j<3;j++){
  const p=clamp((time-.133*j)/.83)
  if(!p||p===1)continue
  c.globalAlpha=env*(1-p)**2;c.beginPath();c.arc(0,0,r*(.58+3.89*p**.73),0,tau)
  c.strokeStyle=j%2?'#ff9810':'#fff7b0';c.lineWidth=(1-p)*r*.041;c.stroke()
 }
 for(let j=0;j<159;j++){
  const shard=shards[j],v=shard.v,age=time-shard.delay
  const alpha=env*(age<0?.65*build:1-ease((age-.37-v*.4)/.59))
  if(!alpha)continue
  const p=age<0?build:1-Math.exp(-age*3.47)
  const dist=r*(age<0?(4.22-3.74*p)*v:.63+(1.15+3.1*v)*p)
  const x=dist*shard.x,y=dist*shard.y-.19*r+Math.max(0,age)**2*r*(.98+v)
  if(Math.abs(x)<r*.83&&Math.abs(y)<r*1.42)continue
  c.globalAlpha=alpha
  c.fillStyle=shard.color
  c.save();c.translate(x,y);c.rotate(j+time*(4+v*5))
  const k=r*(.014+v*.025)
  if(j%4===0){
   c.beginPath()
   for(let p=0;p<8;p++){
    const d=k*(p%2?.28:1.55)
    c.lineTo(d*star[p][0],d*star[p][1])
   }
   c.fill()
  }else c.fillRect(-k*.33,-k,k*.66,2*k)
  c.restore()
 }
 c.restore()
}
// Turns the cards of a hand over one by one. Early ones can be taken while the rest is dealt,
// laid ones lie face up at once, and a pack that waits is dealt when it is told to begin
export function openPack(root,hand,audio,{fast=false,soft=false,preview=false,early=false,laid=false,calm=false,wait=false,placed=wait,hint='',turned=()=>{},done=()=>{}}={}){
 const plan=dealPlan(hand,fast,soft,calm),{cards,scale}=plan,middle=(hand.length-1)/2
 const board=root.querySelector('.hand'),veil=document.getElementById('flare')
 const flares=soft?[]:cards.filter(card=>card.gold)
 const slots=Array.from(board.children)
 const buttons=slots.map(node=>node.querySelector('.face'))
 const up=new Set()
 let finished=false,last=0,stopped=false,frame=0,begun=false,clock=null,origin=0
 function cancel(){
  stopped=true;cancelAnimationFrame(frame);veil.hidden=true
  audio.start()?.endDeal()
 }
 function unlock(){
  if(finished)return
  finished=true
  for(const button of buttons)button.disabled=preview
  const help=root.querySelector('.dealhint')
  if(help)help.textContent=hint
  board.classList.add('dealt')
  done()
 }
 function draw(forced=false){
  if(stopped)return
  const time=forced?plan.unlock+2:begun?Math.max(last,clock?.()??performance.now()/1000-origin):0
  last=time
  for(const {id,i,charge,gold,hit} of cards){
   const age=(time-hit)/scale,k=slots[i],turn=k.firstElementChild,off=i-middle
   const arrive=placed?1:ease((time/scale-.098*i)/.39)
   const t=ease((age+.213)/.43)
   const focus=gold?ease((time-charge)/(.592*scale))*(1-ease((age-.65)/.559)):0
   const bump=ease((age+.11)/.211)*(1-ease((age-.095)/.287))
   k.style.opacity=arrive
   k.style.zIndex=String(focus>.01?5:i+1)
   if(!soft){
    k.style.transform='translate3d('+(-off*(1-arrive)*105)+'%,'+((1-arrive)*-11-3.46*focus-1.6*bump)+'%,0) rotate('+(off*11*(1-arrive))+'deg) scale('+(1+.059*bump+.088*focus)+')'
    turn.style.transform='rotateY('+((1-t)*-180)+'deg)'
   }else turn.style.transform=t>=.5?'rotateY(0deg)':'rotateY(180deg)'
   if(t>=.5&&!up.has(i)){
    up.add(i);k.classList.add('up');buttons[i].removeAttribute('aria-hidden');turned(id)
   }
   if(early&&t===1)buttons[i].disabled=false
   k.style.setProperty('--fire',focus.toFixed(3))
   k.style.setProperty('--shine',bump.toFixed(3))
  }
  // Finish every card transform before measuring. Ordinary deals never
  // need a full-screen drawing surface, even on high-DPI displays.
  let active=false
  for(const {i,hit} of flares){
   const age=(time-hit)/scale
   if(age<-.849||age>=1.75)continue
   const box=slots[i].querySelector('.art').getBoundingClientRect()
   const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,1.58)
   const c=veil.getContext('2d')
   if(!active){
    if(veil.width!==Math.round(w*dpr))veil.width=Math.round(w*dpr)
    if(veil.height!==Math.round(h*dpr))veil.height=Math.round(h*dpr)
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
    active=true
   }
   goldBurst(c,box.left+box.width*.5,box.top+box.height*.5,box.width*.9,age,w,h)
  }
  veil.hidden=!active
  if(time>=plan.unlock)unlock()
  if(!begun&&!forced)return
  if(time<plan.unlock+.65)frame=requestAnimationFrame(()=>draw())
  else {
   veil.hidden=true;board.classList.add('still')
   for(const k of slots)k.style.removeProperty('transform'),k.style.removeProperty('z-index')
  }
 }
 function begin(){
  if(begun||stopped||finished)return
  begun=true
  clock=laid?null:audio.start()?.deal(plan);origin=performance.now()/1000
  draw(laid)
 }
 if(wait)draw()
 else begin()
 return {cancel,begin,get ready(){return finished},skip(){
  if(finished)return
  cancelAnimationFrame(frame);draw(true);audio.start()?.endDeal();audio.ui('deal',.26)
 }}
}
