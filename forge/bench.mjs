// Writes a model down as the list of whole numbers that the modeler reads, for tests and trials.
// Lengths are in thousandths and angles in tenths of a degree
const whole=n=>{if(!Number.isInteger(n))throw Error('not a whole number: '+n);return n}
// a sign is kept in the lowest bit
export const signed=n=>whole(n)<0?-2*n-1:2*n
const places=list=>list.flat().map(signed)
export function bench(){
 const solids=[],parts=[],joints=[]
 // solids and joints are counted from one
 const add=(op,...words)=>solids.push([op,words.length,...words.map(whole)])
 const joint=slides=>([x=0,y=0,z=0],axis,low,high,parent=0)=>joints.push([parent,slides,...places([x,y,z]),axis,signed(low),signed(high)])
 return {
  box:(x,y,z,soft=0)=>add(0,x,y,z,soft),
  // a profile of [radius, height] round the z axis
  lathe:(profile,segs=40,phase=0)=>add(1,segs,signed(phase),...profile.flatMap(([r,z])=>[r,signed(z)])),
  slab:(line,low,high,soft=0)=>add(2,signed(low),signed(high),soft,...places(line)),
  ball:(x,y=x,z=x,segs=24)=>add(3,x,y,z,segs),
  ring:(big,thin,segs=40,rings=8)=>add(4,big,thin,segs,rings),
  tube:(path,wide,{to=wide,segs=10,bends=1,closed=0}={})=>add(5,wide,to,segs,bends,closed,...places(path)),
  gear:(teeth,root,tip,low,high,{share=620,soft=0}={})=>add(6,teeth,root,tip,share,signed(low),signed(high),soft),
  star:(points,inner,outer,low,high,soft=0)=>add(7,points,inner,outer,signed(low),signed(high),soft),
  coil:(radius,wire,height,turns,segs=6)=>add(8,radius,wire,height,turns,segs),
  // rounded outlines at rising heights: [height, width, depth, how round in thousandths]
  loft:rows=>add(9,...rows.flatMap(([z,x,y,c])=>[signed(z),x,y,c])),
  pipe:(outer,inner,height,segs=40)=>add(10,outer,inner,height,segs),
  text:(height,deep,...letters)=>add(11,height,deep,...letters),
  cut:(a,b)=>add(12,a,b),
  fuse:(a,b)=>add(13,a,b),
  meet:(a,b)=>add(14,a,b),
  set:(a,[x=0,y=0,z=0],rx=0,ry=0,rz=0)=>add(15,a,...places([x,y,z,rx,ry,rz])),
  scale:(a,x,y=x,z=x)=>add(16,a,...places([x,y,z])),
  round:(a,count,from=0)=>add(17,a,count,signed(from)),
  row:(a,count,[x=0,y=0,z=0])=>add(18,a,count,...places([x,y,z])),
  shell:(a,wall,open=0)=>add(19,a,wall,open),
  bevel:(a,edges,wide,segs=1)=>add(20,a,['all','top','vertical','rims'].indexOf(edges),wide,segs),
  group:(...list)=>add(21,...list),
  // what is seen of a solid: its ink from the palette, and the angle up to which it is shaded smooth
  part:(solid,ink,{crease=38,joint=0}={})=>parts.push([solid,ink,crease,joint]),
  // axis 0 is x, 1 is y and 2 is z
  turn:joint(0),
  slide:joint(1),
  finish({tilt=110,yaw=0,roll=0,sway=150,lift=25}={}){
   return {words:[1,...places([tilt,yaw,roll,sway]),lift,solids.length,parts.length,joints.length,...solids.flat(),...parts.flat(),...joints.flat()],view:{tilt,yaw,roll,sway,lift}}
  }
 }
}
