import {drawChain} from './chainFx.js'
import {globePass} from './numbers.js'
import {drawGlobe} from './globeFx.js'
import {drawFlight,stampPrize} from './flight.js'
import orbs from '../art/globes.webp'
import numerals from '../art/numeric.webp'
import chart from './sheets.js'
function load(src){let img=new Image();img.src=src;return img}
export function bonus(){
 const canvas=document.getElementById('globe'),c=canvas.getContext('2d')
 const game=document.getElementById('game'),score=document.getElementById('score')
 const stream=document.getElementById('haul'),ink=stream.getContext('2d')
 const stamp=document.createElement('canvas');stamp.width=stamp.height=768
 const assets={orbs:load(orbs),numerals:load(numerals),coin:load(chart[1]),charms:[10,11,12,8].map(i=>load(chart[i]))}
 const images=[]
 let layer,result,plan,chain
 function clear(){result=null;stream.hidden=canvas.hidden=true;game.classList.remove('celebrate')}
 function show(data,sequence,order){
  chain=order
  for(const step of order.steps)for(const id of step.icon)images[id]??=load(chart[id])
  if(layer===undefined)layer=globePass()
  result={...data,noDigits:true};plan=sequence
  stampPrize(stamp.getContext('2d'),assets,result,layer)
  canvas.hidden=stream.hidden=false;game.classList.add('celebrate')
 }
 function tick(count){
  if(!result||!count)return
  const w=innerWidth,h=innerHeight,r=Math.min(devicePixelRatio,2560/w,1660/h)
  if(stream.width!==Math.round(w*r)||stream.height!==Math.round(h*r)){
   stream.width=Math.round(w*r);stream.height=Math.round(h*r)
  }
  ink.setTransform(r,0,0,r,0,0);ink.clearRect(0,0,w,h)
  const {time,flight}=count
  const g=canvas.getBoundingClientRect(),d=score.getBoundingClientRect()
  const origin={x:g.left+g.width/2,y:g.top+g.height*.516,r:g.width/3.35}
  if(time<.16&&chain.length){
   const slots=chain.steps.map(step=>{
    const nodes=step.source.map(id=>document.querySelector('.slot[data-relic="'+id+'"]')).filter(Boolean)
    if(!nodes.length)return
    const box=nodes[0].getBoundingClientRect()
    return {x:box.x+box.width/2,y:box.y+box.height/2}
   })
   drawChain(ink,images,origin,chain,count.elapsed,plan.soft,slots)
  }
  if(time<0){c.clearRect(0,0,canvas.width,canvas.height);return}
  const age=time<plan.hold?.175+1.515*time/plan.hold:1.69+.36*Math.min(1,flight*1.9)
  canvas.style.opacity=plan.soft?Math.max(0,1-flight*2):Math.min(1,.54+time*11)
  if(flight<.53&&(layer||assets.orbs.naturalWidth)){
   drawGlobe(c,assets,result,plan.soft?.84:age,layer,plan.soft)
  }else if(!canvas.hidden){c.clearRect(0,0,canvas.width,canvas.height);game.classList.remove('celebrate')}
  drawFlight(ink,stamp,assets.coin,origin,
   {x:d.left+d.width/2,y:d.top+d.height/2},plan,count)
 }
 return {show,clear,tick}
}
