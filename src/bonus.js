import {smooth,treasureBase} from './chain.js'
import {drawChain} from './chainFx.js'
import {globePass} from './numbers.js'
import {drawGlobe} from './globeFx.js'
import {drawFlight,prizeFaces,warmCoins} from './flight.js'
import orbs from '../art/globes.webp'
import numerals from '../art/numeric.webp'
import {picture,strip} from './sheets.js'
import {painted as frame} from './ready.js'
import {readout} from './tally.js'
function load(src){let img=new Image();img.src=src;return img}
const ratio=()=>Math.min(devicePixelRatio,2560/innerWidth,1660/innerHeight)
const idle=fn=>window.requestIdleCallback?requestIdleCallback(fn,{timeout:170}):requestAnimationFrame(fn)
function center(node){
 const box=node.getBoundingClientRect()
 return {x:box.x+box.width/2,y:box.y+box.height/2,size:box.width}
}
// Transform the cached anchors by the same camera as the cabinet. A rotated
// square's axis-aligned bounds grow by |cos| + |sin|.
function project(anchor,camera,w,h,globe=false){
 if(!camera)return anchor
 const dx=anchor.x-w/2,dy=anchor.y-h/2
 const sin=Math.sin(camera.roll),cos=Math.cos(camera.roll),s=camera.scale
 return {x:w/2+camera.x+s*(dx*cos-dy*sin),y:h/2+camera.y+s*(dy*cos+dx*sin),
  size:anchor.size*s*(globe?camera.zoom:1)*(Math.abs(cos)+Math.abs(sin))}
}
export function bonus(){
 const canvas=document.getElementById('globe'),c=canvas.getContext('2d')
 const game=document.getElementById('game'),score=document.querySelector('#stats .scoreline')
 const stream=document.getElementById('haul'),ink=stream.getContext('2d')
 const first=document.createElement('canvas');first.width=first.height=768
 stream.width=Math.round(innerWidth*ratio());stream.height=Math.round(innerHeight*ratio())
 const assets={orbs:load(orbs),numerals:load(numerals),coin:strip(1),charms:[10,11,12,8].map(strip)}
 const images=[],faceFor=prizeFaces(first,assets)
 let sea=false
 let layer,result,plan,chain,layout,slots,visible,empty
 const anchors=[]
 function prepare(){
  if(assets.coin.naturalWidth)warmCoins(assets.coin,ratio(),idle)
 }
 if(assets.coin.naturalWidth)prepare()
 else assets.coin.addEventListener('load',prepare,{once:true})
 addEventListener('resize',()=>{layout=null;prepare()})
 idle(()=>{
  if(layer!==undefined)return
  layer=globePass()
  // Compile both the globe and raised digits before the first payout.
  if(layer){
   const ctx=first.getContext('2d')
   layer(ctx,[],0,0)
   // Prime all 12 glyph buffers and both materials, signs included.
   layer(ctx,Array.from({length:12},(_,id)=>({x:(id-5)*.11,y:0,z:1,size:.05,id,angle:0})),0,0,true)
  }
 })
 function clear(){result=null;stream.hidden=canvas.hidden=true;game.classList.remove('celebrate')}
 function retireGlobe(){
  // Keep the layout anchor for the flight, but never composite the last
  // resolved WebGL frame after a long frame skips the end of the reveal.
  canvas.style.visibility='hidden'
  visible=false
  game.classList.remove('celebrate')
 }
 let stamp
 function show(data,sequence,order){
  chain=order;layout=null;visible=false;empty=false
  slots=order.steps.map(step=>{
   if(step.artifact!==undefined)images[step.artifact]=picture(step.artifact)
   for(const id of step.icon)images[id]=picture(id)
   for(const id of step.source){
    const node=document.querySelector('.slot[data-relic="'+id+'"],#style[data-relic="'+id+'"] .art')
    if(node)return node
   }
  })
  result={...data,noDigits:true,loss:sequence.loss};plan=sequence;stamp=null
  // A relic chain can start before the next globe. The first draw clears
  // its backing store, so there is no need for a separate full-size clear.
  canvas.style.visibility='hidden'
  for(const el of [canvas,stream]){el.classList.remove('faint');el.hidden=false}
  if(!plan.loss)game.classList.add('celebrate')
 }
 function tick(count,camera){
  if(!result||!count||empty)return
  const w=innerWidth,h=innerHeight,r=ratio()
  if(stream.width!==Math.round(w*r)||stream.height!==Math.round(h*r)){
   if(stream.width!==Math.round(w*r))stream.width=Math.round(w*r)
   if(stream.height!==Math.round(h*r))stream.height=Math.round(h*r)
   layout=null
  }
  ink.setTransform(r,0,0,r,0,0);ink.clearRect(0,0,w,h)
  const {time,flight}=count
  if(time>plan.end+(plan.loss?.62:.46)){retireGlobe();empty=true;return}
  // Resolve on the first render, before any part of the award needs it.
  if(!stamp){
   if(layer===undefined)layer=globePass()
   stamp=faceFor(result,layer?.lost()?null:layer,r)
  }
  const live=layer?.lost()?null:layer
  let g,d
  if(!layout){
   g=center(canvas);d=center(score)
   if(!camera||camera.scale===1)layout={g,d}
  }else{
   g=project(layout.g,camera,w,h,true);d=project(layout.d,camera,w,h)
  }
  const origin={x:g.x,y:g.y+g.size*.016,r:g.size/3.35}
  if(time<.16&&chain.length){
   // Only the relic that is currently leaving its slot needs a moving origin.
   anchors.length=0
   if(!plan.soft)for(const [i,step] of chain.steps.entries()){
    if(slots[i]&&count.elapsed>=step.at&&count.elapsed<step.at+step.duration*.36)anchors[i]=center(slots[i])
   }
   drawChain(ink,images,origin,chain,count.elapsed,plan.soft,anchors)
  }
  if(time<0)return
  const age=time<plan.hold?.175+1.515*time/plan.hold:1.69+.36*Math.min(1,flight*1.9)
  if(flight<.53&&(live||assets.orbs.naturalWidth)){
   canvas.style.opacity=plan.soft?Math.max(0,1-flight*2):Math.min(1,.54+time*11)*(1-smooth((flight-.14)/.39))
   // Reduced motion holds one pose. Only reuse it once all sources
   // (including late web fonts and the suit strip) are ready.
   if(!plan.soft||!result.staticReady){
    drawGlobe(c,assets,result,plan.soft?.84:age,live,plan.soft)
    result.staticReady=plan.soft&&assets.charms[result.suit]?.naturalWidth>0&&document.fonts.status==='loaded'
   }
   if(!visible)canvas.style.visibility=''
   visible=true
  }else if(visible||game.classList.contains('celebrate'))retireGlobe()
  drawFlight(ink,stamp,assets.coin,origin,d,plan,count,r)
 }
 function voyage(on){
  if(sea===on)return
  sea=on
  assets.coin=strip(sea?treasureBase:1)
  assets.charms=(sea?[6,3,5,1].map(i=>treasureBase+i):[10,11,12,8]).map(strip)
  if(assets.coin.naturalWidth)prepare()
  else assets.coin.addEventListener('load',prepare,{once:true})
 }
 // plays one prize too faint to see, so the first real one finds its pictures and shaders ready
 function* rehearse(plan,order){
  const layers=[canvas,stream],from=-order.length
  let mine
  yield ()=>{
   if(result)return
   show(plan.loss?{suit:0,value:'−100',headline:'Chips lost',sub:'50 − 150'}:{suit:0,value:'+100',headline:'Match!',sub:'50 × 2'},plan,order)
   game.classList.remove('celebrate')
   mine=result
   for(const el of layers)el.classList.add('faint')
  }
  for(let time=from+.02;time<plan.end+.4;time+=time<0?.21:.07)yield ()=>{
   if(!mine||result!==mine)return
   tick({...readout(plan,time),elapsed:time+order.length})
   return frame()
  }
  yield ()=>{
   if(!mine||result!==mine)return
   for(const el of layers)el.classList.remove('faint')
   clear()
  }
 }
 return {show,clear,tick,voyage,rehearse}
}
