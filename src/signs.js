// Numbers that help are green and carry a plus, numbers that cost are red and carry a minus
export const green='#5fe88a',red='#ff5f57'
const fmt=new Intl.NumberFormat('en-US').format
export const signed=n=>(n<0?'−':n>0?'+':'')+fmt(Math.abs(n))
export const way=n=>n>0?'gain':n<0?'cost':''
// Whether a step such as ×2 or ÷2 helps
export const lean=sign=>/^[−÷≤]/.test(sign)?'cost':'gain'
export const tint=sign=>lean(sign)==='cost'?red:green
const span=text=>'<span class="'+lean(text)+'">'+text+'</span>'
// The same colours for the signed numbers in a line of plain words
export const toned=text=>text.replace(/(?<!\d )[+−]\d[\d,.]*[½%×]?/g,span)
