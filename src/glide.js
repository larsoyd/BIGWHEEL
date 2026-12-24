// The frame of a dialog moves to the size of its next page. The old page fades where it
// stood and the new one comes up in its own place, so no text moves or wraps on the way
const curve='cubic-bezier(.32,.04,.12,1)'
const least=200,most=400
export const span=(across,down)=>Math.min(most,least+Math.round(.24*Math.hypot(across,down)))
export function glider(sheet){
 let moves=[],past=null
 const page=()=>[...sheet.children].find(node=>node!==past)
 const look=()=>({w:sheet.offsetWidth,h:sheet.offsetHeight,corner:getComputedStyle(sheet).getPropertyValue('--corner')})
 // Holds a page at the size and place it has in a frame at rest
 function pin(node,at){
  node.style.position='absolute'
  node.style.left='calc(50% - '+at.x+'px)';node.style.top='calc(50% - '+at.y+'px)';node.style.width=at.w+'px'
 }
 function place(node){
  return {w:node.offsetWidth,x:sheet.offsetWidth/2-sheet.clientLeft,y:sheet.offsetHeight/2-sheet.clientTop+sheet.scrollTop}
 }
 function rest(){
  for(const move of moves)move.cancel()
  moves=[];past?.remove();past=null
  sheet.classList.remove('gliding')
  const node=page()
  if(node)for(const key of ['position','left','top','width'])node.style[key]=''
 }
 function start(list){
  sheet.classList.add('gliding');moves=list
  list[0].finished.then(()=>{if(moves===list)rest()},()=>{})
 }
 let held=null
 return {
  // Puts another page into the sheet and returns the step that sets it in motion,
  // to be taken once the page is complete
  turn(css,html,{open=false,same=false,soft=false}={}){
   const old=page(),from=look(),was=old&&(moves.length&&held||place(old)),seen=old?getComputedStyle(old).opacity:'1'
   rest();held=null
   const node=document.createElement('div')
   node.className='leaf '+css;node.innerHTML=html
   sheet.className='glass '+css
   sheet.replaceChildren(node);sheet.scrollTop=0
   return ()=>{
    if(!old||!open||soft)return
    const to=look(),still=from.w===to.w&&from.h===to.h
    if(still&&same)return
    held=place(node);pin(node,held);pin(old,was)
    past=old;old.inert=true;old.classList.add('past')
    for(const own of old.querySelectorAll('[id]'))own.removeAttribute('id')
    sheet.append(old)
    const duration=span(to.w-from.w,to.h-from.h)
    const frame=({w,h,corner})=>({width:w+'px',height:h+'px','--corner':corner})
    start([
     sheet.animate([frame(from),frame(to)],{duration,easing:curve}),
     node.animate([{opacity:0},{opacity:1}],{duration:duration*.62,delay:duration*.16,fill:'backwards'}),
     old.animate([{opacity:seen},{opacity:0}],{duration:duration*.45,fill:'forwards'})
    ])
   }
  },
  // Changes a part of the page and lets the frame follow
  part(change,soft=false){
   if(moves.length)rest()
   const from=sheet.offsetHeight
   change()
   const to=sheet.offsetHeight
   if(soft||from===to)return
   start([sheet.animate([{height:from+'px'},{height:to+'px'}],{duration:span(0,to-from),easing:curve})])
  },
  rest
 }
}
