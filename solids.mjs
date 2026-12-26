// The closed pieces of a mesh, each with the box around it
export function pieces(m,mesh){
 const row=m.packed.subarray(mesh.from/2,mesh.from/2+7*mesh.vertices),index=m.packed.subarray(mesh.from/2+7*mesh.vertices,mesh.from/2+7*mesh.vertices+mesh.indices)
 const spots=new Map,own=[],over=[]
 const top=n=>{while(over[n]!==n)n=over[n]=over[over[n]];return n}
 for(let v=0;v<mesh.vertices;v++){
  const key=row.slice(7*v,7*v+3).join()
  if(!spots.has(key)){spots.set(key,over.length);over.push(over.length)}
  own.push(spots.get(key))
 }
 for(let i=0;i<index.length;i+=3)for(const j of [1,2])over[top(own[index[i]&65535])]=top(own[index[i+j]&65535])
 const out=new Map
 for(let v=0;v<mesh.vertices;v++){
  const n=top(own[v]),at=[0,1,2].map(c=>row[7*v+c]/14000)
  if(!out.has(n))out.set(n,{low:[...at],high:[...at]})
  const box=out.get(n)
  at.forEach((x,c)=>{box.low[c]=Math.min(box.low[c],x);box.high[c]=Math.max(box.high[c],x)})
 }
 return [...out.values()]
}
// The meshes with a piece that no chain of neighbours joins to the first one
export function adrift(m){
 const all=m.meshes.flatMap((mesh,at)=>pieces(m,mesh).map(box=>({...box,at}))),held=new Set([all[0]])
 const apart=(a,b)=>Math.hypot(...[0,1,2].map(c=>Math.max(0,a.low[c]-b.high[c],b.low[c]-a.high[c])))
 for(const a of held)for(const b of all)if(!held.has(b)&&apart(a,b)<.05)held.add(b)
 return [...new Set(all.filter(box=>!held.has(box)).map(box=>box.at))]
}
