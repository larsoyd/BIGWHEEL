// The two crests extend past a fully opaque panel. Switch renderers only
// while the panel covers the viewport, including on very wide displays.
const crest=`<svg viewBox="0 0 1440 180" preserveAspectRatio="none">
 <path fill="#26b7c1" opacity=".52" d="M0 54Q135 -20 324 72T675 82T990 64T1440 34V180H0Z"/>
 <path fill="#74f9ed" d="M0 86Q152 0 351 81T766 70Q948 6 1110 79T1440 52V180H0Z"/>
 <path fill="#00778e" d="M0 94Q152 7 351 89T766 74Q948 18 1110 88T1440 61V180H0Z"/>
 <path fill="#07415c" d="M0 75Q122 39 319 109T715 106Q911 46 1137 99T1440 84V180H0Z"/>
 <path fill="#032039" d="M0 103Q150 68 338 128T746 123Q941 60 1117 116T1440 107V180H0Z"/>
 <path fill="none" stroke="#f4ca77" stroke-width="2" d="M0 104Q150 69 338 129T746 124Q941 61 1117 117T1440 108"/>
</svg>`

// Arrive gets everything ready behind the tide, which only goes out once that is done
export async function crossTide(soft,arrive,leaving=()=>{}){
 if(soft||matchMedia('(prefers-reduced-motion: reduce)').matches||!Element.prototype.animate){
  await arrive(false);leaving()
  return
 }
 const tide=document.createElement('div')
 tide.id='tide'
 tide.setAttribute('aria-hidden','true')
 tide.innerHTML=crest+crest
 document.body.append(tide)
 const sweep=(from,to,duration,easing)=>tide.animate(
  [{transform:'translateY('+from+'%)'},{transform:'translateY('+to+'%)'}],
  {duration,easing,fill:'forwards'}
 ).finished.catch(()=>{})
 try{
  await sweep(128,0,860,'cubic-bezier(.5,.05,.25,1)')
  await arrive(true)
  // Let the harbor and the logo paint before revealing the new scene.
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
  const out=sweep(0,-128,1150,'cubic-bezier(.5,0,.25,1)')
  leaving()
  await out
 }finally{
  tide.remove()
 }
}
