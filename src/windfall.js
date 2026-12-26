import {move,quench} from './flow.js'
import {prize} from './prizes.js'
const rewards={nudge:'Nudge',spin:'Spin',reroll:'Reroll'}
let current
export function hush(){
 if(!current)return
 const node=document.getElementById('secret')
 quench(node,current,.12,()=>{node.hidden=true});current=null
}
export function surprise(kind,audio,react,soft){
 const node=document.getElementById('secret')
 const label=rewards[kind]
 if(current){current.onfinish=null;current.cancel()}
 node.innerHTML='<i>'+prize(label)+'</i><div><small>Hidden bonus</small><b><span class="gain">+1</span> '+label+'</b></div>'
 node.hidden=false;move(node,{seen:1},{span:0})
 audio.start()?.windfall(kind)
 react.hit(.86,'#5bffda')
 const fade=[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.8},{opacity:0}]
 if(!soft){
  const motion=['translateY(-28%) scale(.67)','translateY(2%) scale(1.055)','scale(1)','translateY(-23%) scale(.95)']
  fade.forEach((v,i)=>v.transform=motion[i])
 }
 const run=current=node.animate(fade,{duration:1510,fill:'forwards'})
 run.onfinish=()=>{node.hidden=true;run.cancel();current=null}
 return '+1 '+label
}
