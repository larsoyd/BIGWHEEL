import {later,move,quench} from './flow.js'
const fmt=new Intl.NumberFormat('en-US')
const wing='<path d="M128 95 5 70l25 30 88 17-70-7 22 23 55 5-38 4 25 17 42-10Z" fill="url(#awardGold)" stroke="#652109" stroke-width="4"/><path d="m18 77 19 14 82 18M60 116l55 7" fill="none" stroke="#fffacc" stroke-width="3"/>'
const star='<path d="M0-15 4-4 14 0 4 4 0 15-4 4-14 0-4-4Z" fill="#ffffcd"/>'
const rays=Array.from({length:32},(_,i)=>'<path d="M-5-142 0-'+(i%4?162:194)+' 5-142Z" transform="rotate('+i*11.25+')" />').join('')

// A small retained SVG. The artwork animates with transforms and opacity. The meter and
// the wheel stay clickable through every phase, including delayed overages.
export function awardDisplay(onImpact){
 const host=document.getElementById('award'),track=document.getElementById('track')
 host.innerHTML=`<svg viewBox="0 0 660 252" aria-hidden="true">
 <defs>
 <linearGradient id="awardGold" x2="0" y2="1">
 <stop stop-color="#fffdd5"/><stop offset=".26" stop-color="#ffd453"/><stop offset=".5" stop-color="#df700d"/>
 <stop offset=".57" stop-color="#fff5bb"/><stop offset=".83" stop-color="#ffbf3d"/><stop offset="1" stop-color="#bb4c0a"/>
 </linearGradient>
 <linearGradient id="awardText" x2="0" y2="1">
 <stop stop-color="white"/><stop offset=".46" stop-color="#fff9cd"/><stop offset=".49" stop-color="var(--figure,var(--gleam))"/><stop offset="1" stop-color="var(--ink,var(--glint))"/>
 </linearGradient>
 </defs>
 <g transform="translate(330 126)"><g class="raysGold" fill="var(--gleam)">${rays}
 <circle r="130" fill="none" stroke="var(--gleam)" stroke-width="3" stroke-dasharray="80 7 11 4"/></g></g>
 <g class="medal">
 <g class="wings">${wing}<g transform="translate(660) scale(-1 1)">${wing}</g></g>
 <path d="M102 91 132 61 276 53 330 10 384 53 528 61 558 91V162L522 191 369 203 330 227 291 203 138 191 102 162Z" fill="#260e1d" stroke="#2b0d1a" stroke-width="15"/>
 <path d="M102 84 132 54 276 46 330 3 384 46 528 54 558 84V155L522 184 369 196 330 220 291 196 138 184 102 155Z" fill="var(--edge)" stroke="url(#awardGold)" stroke-width="9"/>
 <path d="M115 89 137 66 284 57 330 23 376 57 523 66 545 89V149L518 171 365 184 330 206 295 184 142 171 115 149Z" fill="var(--enamel)" stroke="#ffe7a7" stroke-width="2"/>
 <g transform="translate(330 39)"><path d="M-26-10 -10 1 0-18 10 1 26-10 20 12H-20Z" fill="url(#awardGold)"/><path d="M-18 16H18" stroke="#ffe48d" stroke-width="3"/></g>
 <g fill="#fff3ac">${[-1,1].map(s=>Array.from({length:5},(_,i)=>'<circle cx="'+(330+s*(62+i*28))+'" cy="'+(54+i*1.65)+'" r="3.3"/>').join('')).join('')}</g>
 <text class="headline" x="330" y="138" text-anchor="middle" fill="url(#awardText)" stroke="var(--edge)" stroke-width="7" paint-order="stroke"></text>
 <text class="caption" x="330" y="174" fill="#fff6c2" text-anchor="middle"></text>
 <g class="shine"><g transform="translate(132 57)">${star}</g><g transform="translate(527 180)">${star}</g><g transform="translate(81 95)">${star}</g><g transform="translate(549 80)">${star}</g></g>
 </g></svg><span role="status"></span>`
 const title=host.querySelector('.headline'),sub=host.querySelector('.caption')
 const raysNode=host.querySelector('.raysGold'),wings=host.querySelector('.wings'),shine=host.querySelector('.shine')
 let stop=()=>{},active=[]
 function clear(){
  stop()
  if(!host.hidden&&active.length)quench(host,active.shift(),.12,end)
 }
 function end(){
  for(const part of active)part.cancel()
  active=[];host.hidden=true
 }
 function play(cue,floor,soft){
  stop();end()
  onImpact(cue,soft)
  const over=cue.kind==='over',duration=cue.span*1000
  host.hidden=false;move(host,{seen:1},{span:0});host.className=cue.kind+(cue.repeat?' extra':'')
  title.textContent=over?'+'+fmt.format(cue.excess):'FLOOR '+floor
  // Fit the engraved surface in SVG units. Leave room for both side rivets.
  title.removeAttribute('textLength')
  const width=title.getComputedTextLength()
  if(width>386){
   title.setAttribute('lengthAdjust','spacingAndGlyphs')
   title.setAttribute('textLength','386')
  }
  sub.textContent=over?'OVER GOAL':'CLEARED'
  host.lastElementChild.textContent=title.textContent+' '+sub.textContent
  const run=(node,frames,length=duration)=>active.push(node.animate(frames,{duration:length,fill:'both',easing:'linear'}))
  const fade=[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.77},{opacity:0}]
  run(host,fade)
  if(!soft){
   run(host.querySelector('.medal'),[
    {transform:over?'translateY(12%) scale(.66)':'scale(.5) rotate(-8deg)'},
    {transform:'scale(1.09) rotate(1deg)',offset:.18},
    {transform:'scale(1)',offset:.32},{transform:'scale(1.025)',offset:.77},
    {transform:'translateY(-13%) scale(.92)'}])
   run(wings,[{transform:'scaleX(.45)'},{transform:'scaleX(1.065)',offset:.7},{transform:'scaleX(1)'}],duration*.37)
   run(raysNode,[{transform:'scale(.55)',opacity:0},{transform:'scale(1.1) rotate(13deg)',opacity:1,offset:.23},{transform:'scale(1.38) rotate(34deg)',opacity:0}])
   run(shine,[{opacity:0},{opacity:1},{opacity:.2},{opacity:1},{opacity:0}])
   run(track,[{boxShadow:'0 0 .1em #fff0'},{boxShadow:'0 0 1.65em .5em '+(over?'#ffbf25':'#45ffe5'),offset:.18},{boxShadow:'0 0 1em #fff0'}])
  }
  active[0].onfinish=end
 }
 return {clear,show(cue,delay,floor,soft){
  if(delay>0){stop();stop=later(delay,()=>play(cue,floor,soft))}
  else play(cue,floor,soft)
 }}
}
