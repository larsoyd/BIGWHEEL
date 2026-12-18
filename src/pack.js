import {dealPlan} from './deal.js'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const tau=Math.PI*2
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
  const a=j*2.39996+.241*time,outer=(1.87+2.6*peak+.7*Math.sin(23*j))*r,inner=(.968+.15*Math.sin(j))*r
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
  const a=j*2.39996,v=.63+.42*Math.cos(j*135.52),age=time-(j%13)*.017
  const p=age<0?build:1-Math.exp(-age*3.47)
  const dist=r*(age<0?(4.22-3.74*p)*v:.63+(1.15+3.1*v)*p)
  const x=dist*Math.cos(a),y=dist*Math.sin(a)-.19*r+Math.max(0,age)**2*r*(.98+v)
  if(Math.abs(x)<r*.83&&Math.abs(y)<r*1.42)continue
  c.globalAlpha=env*(age<0?.65*build:1-ease((age-.37-v*.4)/.59))
  c.fillStyle=['#fff8c6','#ffc047','#ff8628','#fffef2'][j%4]
  c.save();c.translate(x,y);c.rotate(j+time*(4+v*5))
  const k=r*(.014+v*.025)
  if(j%4===0){
   c.beginPath()
   for(let p=0;p<8;p++)c.lineTo(k*(p%2?.28:1.55)*Math.cos(p*tau/8),k*(p%2?.28:1.55)*Math.sin(p*tau/8))
   c.fill()
  }else c.fillRect(-k*.33,-k,k*.66,2*k)
  c.restore()
 }
 c.restore()
}
export function openPack(hand,audio,fast,soft,preview,boarding=false){
 const plan=dealPlan(hand,fast,soft),{cards,scale}=plan
 const sheet=document.getElementById('sheet'),board=sheet.querySelector('.hand'),skip=sheet.querySelector('[data-action="skip"]')
 const veil=document.getElementById('flare'),c=veil.getContext('2d')
 const slots=Array.from(board.children)
 const buttons=slots.map(node=>node.querySelector('.face'))
 const reroll=sheet.querySelector('[data-action="reroll"]')
 const clock=audio.start()?.deal(plan),origin=performance.now()/1000
 let finished=false,last=0,stopped=false,frame=0
 function cancel(){
  stopped=true;cancelAnimationFrame(frame);veil.hidden=true
  audio.start()?.endDeal()
 }
 function unlock(){
  if(finished)return
  finished=true
  for(const button of buttons)button.disabled=preview
  skip.hidden=true
  if(reroll)reroll.disabled=false
  if(!preview)buttons[0].focus({preventScroll:true})
  const help=sheet.querySelector('.dealhint')
  help.textContent=preview?'Preview only · No relics awarded':boarding?'Take one treasure to set sail':'Pick one to keep · 1 / 2 / 3'
  board.classList.add('dealt')
 }
 function draw(forced=false){
  if(stopped)return
  const time=forced?plan.unlock+2:Math.max(last,clock?.()??performance.now()/1000-origin)
  last=time
  const w=innerWidth,h=innerHeight
  const dpr=Math.min(devicePixelRatio,1.58)
  if(!soft){
   if(veil.width!==Math.round(w*dpr)||veil.height!==Math.round(h*dpr)){
    veil.width=Math.round(w*dpr);veil.height=Math.round(h*dpr)
   }
   c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
  }
  let active=false
  for(const {i,charge,gold,hit} of cards){
   const age=(time-hit)/scale,k=slots[i],turn=k.firstElementChild
   const arrive=ease((time/scale-.098*i)/.39)
   const t=ease((age+.213)/.43)
   const focus=gold?ease((time-charge)/(.592*scale))*(1-ease((age-.65)/.559)):0
   const bump=ease((age+.11)/.211)*(1-ease((age-.095)/.287))
   k.style.opacity=arrive
   k.style.zIndex=String(focus>.01?5:i+1)
   if(!soft){
    k.style.transform='translate3d('+((1-i)*(1-arrive)*105)+'%,'+((1-arrive)*-11-3.46*focus-1.6*bump)+'%,0) rotate('+((i-1)*11*(1-arrive))+'deg) scale('+(1+.059*bump+.088*focus)+')'
    turn.style.transform='rotateY('+((1-t)*-180)+'deg)'
   }else turn.style.transform=t>=.5?'rotateY(0deg)':'rotateY(180deg)'
   if(t>=.5){
    k.classList.add('up');buttons[i].removeAttribute('aria-hidden')
   }
   // Boarding cards have a visible Take control. A face that has
   // finished flipping can be claimed while later cards are dealt.
   if(boarding&&t===1)buttons[i].disabled=false
   if(gold&&!soft&&age>=-.849&&age<1.75){
    const box=k.getBoundingClientRect()
    goldBurst(c,box.left+box.width*.5,box.top+box.height*.414,Math.min(box.width*.54,box.height*.42),age,w,h)
    active=true
   }
   k.style.setProperty('--fire',focus.toFixed(3))
   k.style.setProperty('--shine',bump.toFixed(3))
  }
  veil.hidden=!active
  if(time>=plan.unlock)unlock()
  if(time<plan.unlock+.65)frame=requestAnimationFrame(()=>draw())
  else {veil.hidden=true;for(const k of slots){k.style.removeProperty('transform');k.style.removeProperty('z-index')}}
 }
 draw()
 return {cancel,get ready(){return finished},skip(){
  if(finished)return
  cancelAnimationFrame(frame);draw(true);audio.start()?.endDeal();audio.ui('deal',.26)
 }}
}
