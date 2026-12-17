import {prize} from './prizes.js'
import {fusions,gift} from './run.js'
const bonuses=[
 ['Nudge','Move one wedge after a spin or dodge a skull. The extra nudge lasts for this floor.'],
 ['Spin','Take one more spin on this floor.'],
 ['Reroll','Refresh the choices in a relic pack. Keep an unused reroll for a later floor.']
]
const names=bonuses.map(b=>b[0]).concat(fusions.map(f=>f[2]))
const owned=(i,s)=>i<3?s.windfall?.kind===names[i].toLowerCase():fusions[i-3].slice(0,2).every(id=>s.rel.includes(id))
export function artifactCase(s){
 return '<div class="artcase">'+names.map((name,i)=>{
  const active=owned(i,s)
  return '<button data-action="artifact-'+i+'"'+(active?' class="found"':'')+'>'+
   '<small>'+(i<3?(active?'Found':'Secret'):(active?'Active':'Fusion'))+'</small>'+prize(name)+'<b>'+name+'</b></button>'
 }).join('')+'</div>'
}
export function inspectArtifact(i,s){
 const head=names[i],item=fusions[i-3]
 const sub=i<3?'Hidden bonus · +1 '+head:owned(i,s)?'Active relic pair':'Relic pair'
 const info=i<3?bonuses[i][1]:item[3]
 const need=i<3?'One hidden bonus can appear per floor.':gift(item[0])[1]+' + '+gift(item[1])[1]
 return {head,sub,body:'<div class="artifactModel">'+prize(head)+'</div><p><strong>'+need+'</strong><br>'+info+'</p>'}
}
