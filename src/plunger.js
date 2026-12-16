// The switch travels on contact. Only the normal click handler commits a spin.
export function plunger(button,wheel,audio,react,soft,allowed){
 const cap=button.querySelector('.cap'),ring=button.querySelector('.ripple')
 let down=null,pointer=null,upAt=0
 function depress(){
  reset()
  const now=performance.now()
  down=now
  audio.start()?.switchDown()
  button.classList.add('pressed')
  react.hit(.49,'#ffcd64')
  if(!soft()){
   cap.animate([{transform:'translateY(0)'},{transform:'translateY(12%) scale(.965,.88)',offset:.71},{transform:'translateY(10%) scale(.97,.9)'}],{duration:67,easing:'ease-out'})
   ring.animate([{transform:'scale(.86)',opacity:0},{opacity:.92,offset:.16},{transform:'scale(1.38,1.59)',opacity:0}],{duration:331,easing:'cubic-bezier(.12,.63,.28,1)'})
   if(audio.config.enabled&&navigator.vibrate)navigator.vibrate(17)
  }
 }
 function reset(){
  clearTimeout(upAt)
  down=null
  for(const part of [cap,ring])for(const a of part.getAnimations())a.cancel()
  button.classList.remove('pressed')
 }
 function release(){
  if(down===null)return
  const wait=Math.max(0,89-(performance.now()-down))
  clearTimeout(upAt)
  upAt=setTimeout(()=>{
   button.classList.remove('pressed');down=null
   audio.start()?.switchUp()
   if(!soft())cap.animate([{transform:'translateY(10%) scale(.97,.90)'},{transform:'translateY(-2.9%) scale(1,1.035)',offset:.39},{transform:'translateY(1.1%) scale(1,.989)',offset:.7},{transform:'none'}],{duration:196,easing:'ease-out'})
  },wait)
 }
 for(const surface of [button,wheel]){
  surface.addEventListener('pointerdown',e=>{
   if(!allowed()||e.button!==0||!e.isPrimary||pointer!==null)return
   pointer=e.pointerId;depress()
  })
 }
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{
  if(pointer!==e.pointerId)return
  pointer=null;release()
 },true)
 window.addEventListener('blur',()=>{pointer=null;reset()})
 return {tap(){depress();release()}}
}
