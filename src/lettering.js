// Artwork has a smaller usable surface than a button's rectangular hit area.
// Observe the actual typeface, including late font loads, outside the paint loop.
const fit=new ResizeObserver(entries=>{
 for(const {target} of entries){
  const area=target.closest('.inscription')
  if(!area||!area.isConnected)continue
  const label=area.firstElementChild
  const width=label.offsetWidth
  if(width)label.style.scale=String(Math.min(1,area.clientWidth/width))
 }
})
const mounted=new Set()
export function fitLabels(){
 for(const area of mounted){
  if(area.isConnected)continue
  fit.unobserve(area);fit.unobserve(area.firstElementChild);mounted.delete(area)
 }
 for(const area of document.querySelectorAll('.inscription')){
  if(mounted.has(area))continue
  fit.observe(area);fit.observe(area.firstElementChild);mounted.add(area)
 }
}
export const inscription=text=>'<span class="inscription"><em>'+text+'</em></span>'
