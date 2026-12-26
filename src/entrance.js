import * as flow from './flow.js'
import {merge} from './glide.js'
// Each piece of the cabinet and of the foyer comes from its own edge of the screen
const panels=[['#left','x',-1],['#right','x',1],['.tools','y',-1],['#console','y',1]]
const pieces=[['.billboard','x',-1],['.marqueeFoot','y',1],['.houseKeys','y',-1],['.edition','y',-1],['h1','y',-1],['.hand','y',1],['p','y',1],['.launch','y',1],['.ticket','y',1]]
// The wheel crosses the place of the right panel first
const COME=.52,GO=.36,TRAVEL=.62,GAP=.035,MARGIN=30,LET=.24
// How far a piece has to go until nothing of it is seen
function beyond(node,lane,side){
 const {left,right,top,bottom}=node.getBoundingClientRect(),[place]=flow.pose(node)[lane]??[0]
 const [near,far,end]=lane==='x'?[left,right,innerWidth]:[top,bottom,innerHeight]
 return side<0?place-far-MARGIN:place+end-near+MARGIN
}
const come=(node,lane,side,how)=>flow.move(node,{[lane]:0,seen:1},{from:{[lane]:beyond(node,lane,side),seen:flow.isCalm()?0:1},span:COME,...how})
const go=(node,lane,side,how)=>flow.move(node,{[lane]:beyond(node,lane,side),seen:flow.isCalm()?0:1},{span:GO,...how})
export function entrance(wheel,carry){
 const game=document.getElementById('game'),foyer=document.getElementById('lobby'),brand=document.getElementById('brand'),rays=game.querySelector('.rays')
 const sides=panels.map(([name,...way])=>[game.querySelector(name),...way])
 let at='choose'
 // The kicks of the wheel and its camera have styles of their own on the same node
 flow.through(wheel,({x,y,size},home)=>{carry(x,y);wheel.style.transform=home?'':'scale('+size+') translate(-50%,-50%)'})
 flow.through(rays,({x,y})=>{rays.style.setProperty('--x',x+'px');rays.style.setProperty('--y',y+'px')})
 const among=nodes=>pieces.flatMap(([name,...way])=>nodes.filter(node=>node.matches(name)).map(node=>[node,...way]))
 // A page is one piece, or it is made of some
 const parts=page=>{const whole=among([page]);return whole.length?whole:among([...page.children])}
 // The frame stays while the page inside it changes, and one that is still leaving turns round
 function turn(name,html){
  const old=[...foyer.children].filter(node=>!node.inert),next=document.createElement('div')
  next.innerHTML=html
  for(const page of next.children)page.dataset.page=name
  const trim=next.querySelector('.trim'),kept=trim&&old.find(node=>node.matches('.trim'))
  if(kept)trim.replaceWith(kept)
  for(const page of old){
   if(page===kept)continue
   page.inert=true
   const list=parts(page)
   if(!list.length)flow.leave(page,{seen:0},{span:GO})
   list.forEach(([node,...way],i)=>go(node,...way,{delay:i*GAP,...i===list.length-1&&{done(){page.remove();foyer.hidden=!foyer.firstChild}}}))
  }
  const fresh=[...next.children].map(page=>{
   const back=[...foyer.children].find(node=>node.inert&&node.dataset.page==='home'&&node.dataset.page===name&&node.className===page.className)
   if(!back)return page
   merge(back,page);back.inert=false
   return back
  })
  foyer.prepend(...fresh.filter(page=>page.parentElement!==foyer));foyer.hidden=!foyer.firstChild
  return ()=>{
   for(const page of fresh){
    if(page===kept)continue
    const list=parts(page)
    if(!list.length)flow.move(page,{seen:1},{from:{seen:0},span:COME})
    list.forEach(([node,...way],i)=>{if(!node.matches('.hand:not(:has(.blank))'))come(node,...way,{delay:i*GAP})})
   }
  }
 }
 return {
  // The page of the foyer that is shown, or nothing for the cabinet
  get at(){return at},
  get rolling(){return flow.isMoving(wheel)||flow.isMoving(brand)},
  // Changes the stage and gives back the step that brings the new page in, once it's complete
  go(name,html=''){
   const before=at;at=name
   flow.flip([brand,wheel,rays],()=>{if(name)game.dataset.lobby=name;else delete game.dataset.lobby},{span:TRAVEL})
   if(!before!==!name)sides.forEach(([node,lane,side],i)=>{
    if(!name){node.classList.remove('away');come(node,lane,side,{delay:i*GAP+(before==='choose'&&lane==='x'&&side>0?LET:0)})}
    else go(node,lane,side,{done(){node.classList.add('away');flow.move(node,{[lane]:0,seen:1},{span:0})}})
   })
   return turn(name,html)
  }
 }
}
