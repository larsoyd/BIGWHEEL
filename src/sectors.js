import {BufferAttribute} from 'three'

// Keep one immutable index list per batch. Only the visible prefix is sent
// to the GPU when a skull moves. Both layers of the digits share this list.
export function sectorBatch(geometries,vertices,count){
 const source=vertices>65535?new Uint32Array(count):new Uint16Array(count)
 const index=new BufferAttribute(new source.constructor(count),1)
 const sectors=[]
 let end=0
 function append(indices,base){
  for(let j=0;j<indices.length;j++)source[end++]=indices[j]+base
 }
 function close(wedge){
  const start=sectors.at(-1)?.end??0
  sectors.push({wedge,end,range:source.subarray(start,end)})
 }
 function finish(){
  index.array.set(source)
  for(const geometry of geometries){geometry.setIndex(index);geometry.setDrawRange(0,count)}
  let mask=0
  return spots=>{
   let next=0
   for(const i of spots)next|=1<<i
   if(mask===next)return
   mask=next
   let size=0
   for(const {wedge,range} of sectors){
    if(mask&(1<<wedge))continue
    index.array.set(range,size)
    size+=range.length
   }
   for(const geometry of geometries)geometry.setDrawRange(0,size)
   index.clearUpdateRanges()
   if(size)index.addUpdateRange(0,size)
   index.needsUpdate=true
  }
 }
 return {append,close,finish}
}
