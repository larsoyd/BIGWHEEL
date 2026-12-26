import {quench} from './flow.js'
import {wrap} from './run.js'

// A wedge is indexed in the rotating dial. The pointer always reads idx at rest.
export const suitPositions=(kinds,suit,idx,skulls)=>kinds.flatMap((set,i)=>set>>suit+1&1&&!skulls.includes(i)?[wrap(i-idx)]:[])
export function cabinet(soft){
 const node=id=>document.getElementById(id)
 const jobs=new WeakMap()
 function animate(el,frames,duration,delay=0){
  if(!el||soft())return
  jobs.get(el)?.cancel()
  jobs.set(el,el.animate(frames,{duration,delay,easing:'ease-out'}))
 }
 function pop(el,size=1.16,delay=0){
  animate(el,[{scale:'.91'},{scale:String(size),offset:.28},{scale:'.987',offset:.72},{scale:'1'}],355,delay)
 }
 const dial=node('wheel')
 let highlights
 // The glow goes out from the strength that it shows
 function stop(){
  if(!highlights)return
  const {svg,fade}=highlights
  highlights=null
  quench(svg,fade,.09,()=>svg.remove())
 }
 function suit(id,kinds,idx,skulls){
  stop()
  if(soft())return
  const key=node('suits').children[id]
  const gem=key.querySelector('.suit')
  const color=['#ff326c','#37dfff','#cf86ff'][id]
  animate(gem,[
   {transform:'translateY(0) scale(.8)'},
   {transform:'translateY(-13%) scale(1.23) rotate('+[-12,26,10][id]+'deg)',offset:.28},
   {transform:'translateY(3%) scale(.98) rotate(-4deg)',offset:.73},
   {transform:'none'}],405)
  pop(key.querySelector('.odds'),1.34,68)
  // Trace only matching live wedges. Removing the overlay before a spin
  // prevents a stale highlight while the dial is moving.
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','-100 -100 200 200')
  svg.setAttribute('aria-hidden','true')
  svg.classList.add('suitPulse')
  svg.style.color=color
  svg.innerHTML=suitPositions(kinds,id,idx,skulls).map(slot=>
   '<g transform="rotate('+slot*22.5+')"><path d="M-14.2 -74.6Q0 -77.4 14.2 -74.6L5 -28H-5Z" fill="currentColor" fill-opacity=".29" stroke="#fff9cd" stroke-width=".92"/><path d="M-4 -80L0 -76L4 -80M-4 -27L0 -30L4 -27" fill="none" stroke="#fff" stroke-width="1.7"/></g>').join('')
  dial.appendChild(svg)
  const fade=svg.animate([{opacity:0},{opacity:1,offset:.12},{opacity:.83,offset:.45},{opacity:0}],{duration:560,fill:'forwards'})
  highlights={svg,fade}
  fade.onfinish=stop
 }
 function spent(left,count){
  const lamps=node('pips').children
  for(let i=0;i<count;i++){
   animate(lamps[left+i],[{background:'#fffac7',scale:'1.38',boxShadow:'0 0 1.1em #ffd052'},
    {scale:'.54',offset:.6},{scale:'1'}],315,46*i)
  }
  pop(node('remaining'),1.1)
 }
 function nudge(dir){
  animate(node('nudges'),[{translate:'0'},{translate:dir*5+'% 0',offset:.31},{translate:'0'}],320)
 }
 function floor(){
  pop(node('floor'),1.16,40)
  Array.from(node('pips').children).forEach((lamp,i)=>pop(lamp,1.35,62*i))
  const last=Array.from(node('slots').querySelectorAll('.have')).at(-1)
  if(!last?.classList.contains('awaited'))pop(last,1.42,150)
 }
 function style(){pop(node('style').querySelector('.art'),1.21)}
 function proc(el){
  animate(el,[{scale:'1'},{scale:'1.22',rotate:'-7deg',offset:.35},{scale:'1',rotate:'0deg'}],286)
 }
 return {suit,stop,pop,spent,nudge,floor,style,proc}
}
