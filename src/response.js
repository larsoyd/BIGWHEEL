import {accents} from './energy.js'
import {move,now,through} from './flow.js'
import {rarity} from './run.js'
export const grades=['deal','rare','epic','legend']
export const shades=['#ecdaff','#49dfff','#f399ff','#ffbf27']
// Impulses use the wheel's individual translate property. This keeps them independent
// of the main win camera, the controls and the payout's measured flight destination.
export function reactions(audio,soft){
 const game=document.getElementById('game'),wheel=document.getElementById('wheel')
 const stage=document.getElementById('lights')
 // The light of one tier goes out while that of the next comes up. Each is painted once
 const change={}
 let lit='',share=1,spent=[]
 through(change,values=>{share=values.share;wheel.style.setProperty('--share',share)})
 function relight(){
  if(lit===tone||spent.length)return
  if(lit&&!soft()){
   const old=stage.cloneNode(),ring=document.createElement('i')
   ring.className='ring';stage.after(old);wheel.append(ring);spent=[old,ring]
   for(const lamp of spent)lamp.style.setProperty('--energy',lit)
  }
  lit=tone;game.style.setProperty('--energy',lit)
  move(change,{share:1},{pose:{share:[spent.length?0:1,0,0]},span:.3,slow:true,done(){for(const lamp of spent)lamp.remove();spent=[];relight()}})
 }
 let tone=0,last=-1,e=0,kicks=[],glow=.06
 let previousOpacity,previousPop,previousShift,away=[0,0],shake=[0,0]
 const ui=audio.ui
 // Late is how long ago the hit was, when a frame only meets it now
 function hit(amt=.5,tint=accents[e],late=0){
  if(soft())return
  kicks.push({at:now()-late,amp:amt,sign:kicks.length%2?-1:1})
  if(kicks.length>8)kicks.shift()
  stage.style.setProperty('--beam',tint)
 }
 // The wheel travels between the pages, and the kicks come on top of that
 function shift(){
  const [x,y]=away.map((way,i)=>way+shake[i]),next=x||y?x.toFixed(2)+'px '+y.toFixed(2)+'px':''
  if(next!==previousShift){wheel.style.translate=next;previousShift=next}
 }
 function place(x,y){away=[x,y];shift()}
 function tick(t,beat,rolling){
  if(soft()){
   kicks.length=0
   if(last!==-2){
    shake=[0,0];shift();stage.style.opacity='0';wheel.style.removeProperty('--impact')
    stage.style.setProperty('--pop',0);last=-2
    previousOpacity=previousPop=undefined
   }
   return
  }
  const dt=last<0?.016:Math.max(0,t-last);last=t
  // Hits are appended in clock order and capped at eight.
  while(kicks.length&&t-kicks[0].at>=.63)kicks.shift()
  let dx=0,dy=0,impact=0
  for(const k of kicks){
   const a=Math.max(0,t-k.at),u=Math.min(1,a/.071)
   const env=k.amp*u*u*(3-2*u)*Math.exp(-a*7.9)*Math.max(0,1-a/.63)
   dx+=Math.sin(a*43)*env*k.sign;dy+=Math.sin(a*36+.47)*env
   impact+=env
  }
  const amp=Math.min(2.64,innerWidth/370)
  shake=[Math.tanh(dx)*amp,Math.tanh(dy)*amp*.75];shift()
  const target=.018+e*.014+beat*(.017+.012*e)+rolling*.097+.26*impact
  glow+=(target-glow)*(1-Math.exp(-dt*12.7))
  const opacity=glow.toFixed(3),own=(glow*share).toFixed(3),pop=Math.min(1,impact).toFixed(3)
  if(opacity!==previousOpacity){
   previousOpacity=opacity
   wheel.style.setProperty('--impact',opacity)
  }
  if(own!==stage.style.opacity)stage.style.opacity=own
  if(spent.length)spent[0].style.opacity=glow*(1-share)
  if(pop!==previousPop){previousPop=pop;stage.style.setProperty('--pop',pop)}
 }
 function level(next){
  audio.level(next)
  if(next===e&&tone)return
  e=next;tone=accents[e]
  game.dataset.energy=next;relight()
  stage.style.setProperty('--beam',tone)
 }
 function touch(el){
  if(!el||soft())return
  el.animate([{filter:'brightness(1.65) saturate(1.16)'},{filter:'brightness(1)'}],{duration:230,easing:'ease-out'})
 }
 const selector='button,#wheel'
 document.addEventListener('pointerover',event=>{
  const el=event.target.closest(selector)
  if(!el||el.contains(event.relatedTarget)||el.disabled||event.pointerType==='touch')return
  const id=el.dataset.action?.split('-').at(-1)
  ui(el===wheel?'wheel':'hover',el.matches('.face,.tile')?.144:.089,event.clientX/innerWidth-.5,.97+(rarity(id)||0)*.124)
 })
 document.addEventListener('pointerdown',event=>{
  const el=event.target.closest(selector)
  if(!el||event.button!==0)return
  if(el.disabled){ui('reject',.18);return}
  if(el.id==='spin'||el===wheel)return
  ui('press',.22,event.clientX/innerWidth-.5)
  touch(el)
 },true)
 let back=false
 document.addEventListener('focusin',event=>{
  if(!back&&event.target.matches('button:focus-visible'))ui('hover',.108)
 })
 function relic(id,volume=.47){
  const grade=rarity(id)
  ui(grades[grade],volume);hit(.47+.24*grade,shades[grade])
 }
 // Gives a key the focus without a sound, and with a ring only for who goes from key to key
 let going=false
 document.addEventListener('keydown',event=>{if(event.key==='Tab'){going=true;document.activeElement?.classList.remove('quiet')}},true)
 document.addEventListener('pointerdown',()=>{going=false},true)
 function focus(node){
  node.classList.toggle('quiet',!going);node.addEventListener('blur',()=>node.classList.remove('quiet'),{once:true})
  back=true;node.focus({preventScroll:true});back=false
 }
 return {level,hit,tick,touch,relic,place,focus}
}
