import * as flow from './flow.js'
// The frame of a dialog moves to the size of its next page. Old pages fade where they
// stood and the new one comes up in its own place, so no text moves or wraps on the way
const least=.2,most=.4
export const span=(across,down)=>Math.min(most,least+.00024*Math.hypot(across,down))
// A key is known by what it does, a picture by what it shows. What is on its way out is let go
const named=({nodeName,inert,dataset:{take,action,model}={}})=>[nodeName,!!inert,take===undefined?action:'take',model].join()
// Writes only what differs, so that focus, movements and painted pictures stay on their nodes.
// A style that the page doesn't name belongs to a movement
export function merge(old,next){
 const from=[...old.childNodes]
 for(const [i,node] of [...next.childNodes].entries()){
  const was=from.find(own=>named(own)===named(node)),place=old.childNodes[i]??null
  if(was)from.splice(from.indexOf(was),1)
  if(place!==(was??node))old.insertBefore(was??node,place)
  if(!was)continue
  if(!node.attributes){if(was.data!==node.data)was.data=node.data}
  else if(!was.isEqualNode(node)){
   for(const {name} of [...was.attributes])if(name!=='style'&&!node.hasAttribute(name))was.removeAttribute(name)
   for(const {name,value} of [...node.attributes])if(was.getAttribute(name)!==value)was.setAttribute(name,value)
   merge(was,node)
  }
 }
 for(const node of from)node.remove()
}
// Other words in a line. The keys beside it make room
export function caption(line,words){
 flow.flip([...line.parentElement.children],()=>{line.textContent=words},{as:'text',span:.22})
}
// The veil over the cabinet and the page on it, turned round from where they are shown
export function veil(curtain,page){
 const depth={}
 flow.through(depth,({size},home)=>{
  if(home&&size===1)page.style.removeProperty('scale')
  else page.style.setProperty('scale',size)
 })
 const gone=()=>curtain.hidden&&!curtain.classList.contains('leaving')
 return {
  get gone(){return gone()},
  up({span=.2,slow=false}={}){
   const from=gone()?[{seen:0},{size:.94}]:[]
   curtain.hidden=false;curtain.classList.remove('leaving')
   flow.move(curtain,{seen:1},{from:from[0],span,slow});flow.move(depth,{size:1},{from:from[1],span:span&&.26})
  },
  down(){
   if(curtain.hidden)return
   curtain.hidden=true;curtain.classList.add('leaving')
   flow.move(depth,{size:.965},{span:.26});flow.move(curtain,{seen:0},{span:.2,done(){curtain.classList.remove('leaving');flow.move(curtain,{seen:1},{span:0});flow.move(depth,{size:1},{span:0})}})
  }
 }
}
export function glider(sheet){
 const past=new Set,sides=['w','h','corner','type'],type=node=>parseFloat(getComputedStyle(node).fontSize)
 const page=()=>[...sheet.children].find(node=>!past.has(node))
 const look=()=>({w:sheet.offsetWidth,h:sheet.offsetHeight,corner:parseFloat(getComputedStyle(sheet).getPropertyValue('--corner'))||0,type:type(sheet)})
 // The size that the style sheet gives it, without the one on its way or the pages that go
 function natural(){
  for(const name of ['width','height','--corner','font-size'])sheet.style.removeProperty(name)
  for(const node of past)node.remove()
  loose()
  const size=look()
  sheet.append(...past)
  return size
 }
 function loose(){
  const node=page()
  if(node)for(const key of ['position','left','top','width','fontSize'])node.style[key]=''
 }
 // Holds a page at the size and place it has in a frame at rest, with the letters of that frame
 function pin(node,at){
  node.style.position='absolute'
  node.style.left='calc(50% - '+at.x+'px)';node.style.top='calc(50% - '+at.y+'px)';node.style.width=at.w+'px'
  node.style.fontSize=at.type+'px'
 }
 function place(node){
  return {w:node.offsetWidth,type:type(node),x:sheet.offsetWidth/2-sheet.clientLeft,y:sheet.offsetHeight/2-sheet.clientTop+sheet.scrollTop}
 }
 let held=null
 function rest(){
  sheet.classList.remove('gliding');held=null
  loose()
 }
 // The frame goes on from the size and the speed that it has
 function frame(from,to,moving){
  sheet.classList.add('gliding')
  flow.move(sheet,to,{pose:Object.fromEntries(sides.map(side=>[side,moving[side]??[from[side],0,0]])),span:span(to.w-from.w,to.h-from.h),done:rest})
 }
 return {
  // Puts another page into the sheet and returns the step that sets it in motion,
  // to be taken once the page is complete
  turn(css,html,{open=false,same=false}={}){
   const old=page(),from=look(),going=flow.isMoving(sheet),moving=going?flow.pose(sheet):{}
   if(open&&same&&old){
    const next=document.createElement('div');next.innerHTML=html
    natural();merge(old,next);old.className='leaf '+css;sheet.className='glass '+css+(going?' gliding':'')
    return ()=>{
     const to=natural()
     if(!going&&sides.every(side=>to[side]===from[side]))return
     held=place(old);pin(old,held);frame(from,to,moving)
    }
   }
   const was=old&&(held??place(old)),node=document.createElement('div')
   node.className='leaf '+css;node.innerHTML=html
   if(!open){for(const gone of past)gone.remove();past.clear()}
   natural();sheet.className='glass '+css
   if(old)old.remove()
   sheet.prepend(node);sheet.scrollTop=0
   return ()=>{
    if(!old||!open){rest();return}
    const to=natural(),time=span(to.w-from.w,to.h-from.h)
    held=place(node);pin(node,held);pin(old,was)
    past.add(old);old.classList.add('past')
    for(const own of old.querySelectorAll('[id]'))own.removeAttribute('id')
    sheet.append(old)
    frame(from,to,moving)
    flow.move(node,{seen:1},{from:{seen:0},span:time*.62,delay:time*.16})
    old.inert=true;flow.move(old,{seen:0},{span:time*.45,done(){past.delete(old);old.remove()}})
   }
  },
  // Changes a part of the page and lets the frame follow
  part(change){
   const from=look(),going=flow.isMoving(sheet),moving=going?flow.pose(sheet):{}
   natural();change()
   const to=natural()
   if(going||from.h!==to.h||from.w!==to.w)frame(from,to,moving)
  }
 }
}
