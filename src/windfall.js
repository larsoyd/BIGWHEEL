const rewards={
 nudge:['Nudge','M7 8h11a6 6 0 0 1 0 12H9m2-17L5 8l6 5'],
 spin:['Spin','M22 8a10 10 0 1 0 1 9M15 8h8V1'],
 reroll:['Reroll','M6 4h15v19H6ZM2 9v17h14M11 10h.3m5 7h.3']
}
export function surprise(kind,audio,react,soft){
 const node=document.getElementById('secret')
 const [label,path]=rewards[kind]
 node.innerHTML='<i><svg viewBox="-1 -1 30 30" aria-hidden="true"><path d="'+path+'" stroke="currentColor" fill="none" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/></svg></i><div><small>Hidden bonus</small><b>+1 '+label+'</b></div>'
 node.hidden=false
 audio.start()?.windfall(kind)
 react.hit(.86,'#5bffda')
 const fade=[{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.8},{opacity:0}]
 if(!soft){
  const motion=['translateY(-28%) scale(.67)','translateY(2%) scale(1.055)','scale(1)','translateY(-23%) scale(.95)']
  fade.forEach((v,i)=>v.transform=motion[i])
  node.firstChild.animate([{transform:'rotateY(-220deg)'},{transform:'rotateY(12deg)',offset:.75},{transform:'none'}],{duration:480,easing:'ease-out'})
 }
 const anim=node.animate(fade,{duration:1510})
 anim.onfinish=()=>{node.hidden=true}
}
