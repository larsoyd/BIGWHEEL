// Artwork has a smaller usable surface than a button's rectangular hit area.
// Observe the actual typeface, including late font loads, outside the paint loop.
const fit=new ResizeObserver(entries=>{
 const scales=new Map()
 for(const {target} of entries){
  const area=target.closest('.inscription')
  if(!area?.isConnected)continue
  const label=area.firstElementChild
  if(scales.has(label))continue
  const width=label.offsetWidth
  if(width)scales.set(label,Math.min(1,area.clientWidth/width))
 }
 for(const [label,scale] of scales)label.style.scale=String(scale)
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
