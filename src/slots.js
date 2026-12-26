import * as flow from './flow.js'
// A relic keeps its slot as long as it is there, and moves up when the rows change
export function fill(row,relics,dress){
 const old=[...row.children],mine=new Map(old.map(node=>[node.dataset.relic,node])),empty=old.filter(node=>!node.dataset.relic)
 const nodes=Array.from({length:Math.max(5,relics.length)},(_,i)=>{
  const id=relics[i],node=id&&mine.get(id)||empty.shift()||document.createElement('span')
  if(!id)node.className='slot'
  else if(node.dataset.relic!==id)dress(node,id)
  return node
 })
 flow.flip(old.filter(node=>nodes.includes(node)),()=>{
  for(const node of old)if(!nodes.includes(node))node.remove()
  nodes.forEach((node,i)=>{if(row.children[i]!==node)row.insertBefore(node,row.children[i]??null)})
  row.style.setProperty('--columns',relics.length>5?Math.ceil(relics.length/2):5)
 },{span:.34})
 if(old.length)for(const node of nodes)if(!old.includes(node))flow.move(node,{size:1,seen:1},{from:{size:.6,seen:0},span:.34})
}
