import {sectorBatch} from './sectors.js'
import {markAt} from './blacktide.js'
import {symbol} from './run.js'
import {step} from './motion.js'
import {seats} from './dial.js'
import {stamped} from './tokens.js'
import {ornament,prize} from './prizes.js'
import {Group,BufferGeometry,BufferAttribute,Mesh,Vector3,Matrix3} from 'three'
import atlas from '../art/inlay.webp'
import print from '../art/blank.webp'
const models={cache:'Dead Man’s Chest',cannon:'Broadside',saber:'Cutlass'}
export const badgeFor=id=>prize(models[id])
const kinds=Object.keys(models)

// Numbers, pips and treasure figures share the same rotor and occlusion.
export function inlay(rotor,chart){
 const figures=[],jewel=[],treasure=[]
 const vertex=new Vector3(),normal=new Vector3(),lighting=new Matrix3()
 // Only two draw calls, one per finish. Keep a contiguous index range
 // per wedge so overtime skulls can hide its raised pips instantly.
 function batch(pieces){
  let vertices=0,count=0
  for(const [,node] of pieces)for(const {geometry} of node.children){
   vertices+=geometry.attributes.position.count
   count+=geometry.index.count
  }
  const geom=new BufferGeometry()
  const pos=new Float32Array(3*vertices),nor=new Float32Array(3*vertices),ink=new Float32Array(3*vertices)
  const sectors=sectorBatch([geom],vertices,count)
  let base=0
  for(const [i,node] of pieces){
   node.updateWorldMatrix(true,true)
   for(const mesh of node.children){
    const g=mesh.geometry,a=g.attributes
    lighting.getNormalMatrix(mesh.matrixWorld)
    for(let k=0;k<a.position.count;k++){
     vertex.fromBufferAttribute(a.position,k).applyMatrix4(mesh.matrixWorld).toArray(pos,3*(base+k))
     normal.fromBufferAttribute(a.normal,k).applyMatrix3(lighting).normalize().toArray(nor,3*(base+k))
    }
    ink.set(a.pigment.array,3*base)
    sectors.append(g.index.array,base)
    base+=a.position.count
   }
   sectors.close(i)
  }
  for(const [name,a] of Object.entries({position:pos,normal:nor,pigment:ink}))geom.setAttribute(name,new BufferAttribute(a,3))
  rotor.add(new Mesh(geom,pieces[0][1].children[0].material))
  figures.push(sectors.finish())
 }
 for(let i=0;i<16;i++){
  const mount=new Group(),mark=markAt(chart,i)
  const put=(list,piece,size,x,y,z)=>{
   piece.scale.setScalar(size);piece.position.set(x,y,z)
   mount.add(piece);list.push([i,piece])
  }
  // the suits of a casino floor are printed, those of the sea are not
  if(chart.sea!==false){
   put(jewel,ornament(1+symbol(i)),mark?.221:.297,0,mark?1.697:1.526,.139)
   if(mark)put(treasure,ornament(mark),mark==='saber'?.236:.22,0,1.24,.183)
  }
  for(const {token,x,y,r} of seats(chart,i)){
   if(token<4)put(jewel,ornament(1+token),.64*r,x,y,.07+.15*r)
   else put(treasure,ornament(kinds[token-4]),.98*r,x,y,.07+.5*r)
  }
  mount.rotation.z=-i*step
 }
 for(const pieces of [jewel,treasure])if(pieces.length)batch(pieces)
 return spots=>figures.forEach(show=>show(spots))
}

// The painted wedges of a floor at sea, around the origin and in the units of the wheel
export function ground(c,chart){
 function circle(r,color,x=0,y=0){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 function sector(r,inside,offset){
  const a=-Math.PI/2,b=step*.5-offset
  c.beginPath();c.arc(0,0,r,a-b,a+b);c.arc(0,0,inside,a+b,a-b,true);c.closePath()
 }
 const colors=[
  ['#fb6a40','#c72228','#7d1229','#381123'],
  ['#59fffc','#038ca3','#00617b','#04233d'],
  ['#ad8eff','#6244bb','#302370','#180e3c'],
  ['#fff78c','#f1aa20','#bd5105','#461505']
 ]
 circle(2.846,'#7d3d0c')
 circle(.988,'#091727')
 for(let i=0;i<16;i++){
  c.save();c.rotate(i*step)
  const suit=symbol(i),ink=colors[suit],mark=markAt(chart,i)
  const fill=c.createLinearGradient(0,-2.825,0,-.875)
  ink.forEach((h,j)=>fill.addColorStop([0,.16,.52,1][j],h))
  sector(2.822,.924,.002)
  c.fillStyle=fill;c.fill();c.strokeStyle='#ffc264';c.lineWidth=.018;c.stroke()
  sector(2.743,1.034,.021)
  c.strokeStyle=mark?'#ffe289':ink[0];c.lineWidth=.012;c.stroke()
  // Faceted inlay down each side, clear of the raised digit meshes.
  for(const sign of [-1,1]){
   c.beginPath();c.moveTo(.435*sign,-2.67);c.lineTo(.18*sign,-1.09);c.lineTo(.259*sign,-1.87)
   c.fillStyle='#fff5c837';c.fill()
  }
  if(mark){
   circle(.208,'#ffc456',0,-1.247);circle(.186,'#121726',0,-1.247)

  }else{
   circle(.037,'#ffee90',0,-1.135)
  }
  c.restore()
 }
}
let stamps
export function seaDial(chart,baked=false){
 const cv=document.createElement('canvas')
 cv.width=cv.height=baked?1560:1536
 const c=cv.getContext('2d')
 c.translate(cv.width/2,cv.height/2)
 const scale=baked?208:cv.width/5.694
 c.scale(scale,scale)
 if(baked){
  stamps??=new Image()
  if(!stamps.src)stamps.src=atlas
 }
 function gem(i,r,width){
  const draw=()=>{
   c.save()
   c.setTransform(scale,0,0,scale,cv.width/2,cv.height/2)
   c.rotate(i*step)
   const y=markAt(chart,i)?1.697:1.526
   c.drawImage(stamps,symbol(i)*160,0,160,160,-width/2,-y-width/2,width,width)
   if(r)c.drawImage(stamps,r*160,0,160,160,-.236,-1.476,.472,.472)
   c.restore()
  }
  if(stamps.naturalWidth)draw()
  else stamps.addEventListener('load',draw,{once:true})
 }
 ground(c,chart)
 if(baked)for(let i=0;i<16;i++){
  const mark=markAt(chart,i)
  c.save();c.rotate(i*step)
  gem(i,({cache:4,cannon:5,saber:6})[mark],mark?.45:.6)
  c.font='bold 96px Arial';c.textAlign='center';c.textBaseline='middle'
  c.save();c.translate(0,-2.24);c.scale(.005,.0066)
  c.strokeStyle='#320f19';c.lineWidth=13;c.lineJoin='round'
  c.strokeText(chart.values[i],0,0,143);c.fillStyle='#fff7de';c.fillText(chart.values[i],0,0,143)
  c.restore()
  c.restore()
 }
 if(baked)stamped(c,chart)
 return cv
}
// A printed dial whose numbers or suits a relic has changed, for pages without WebGL
export function repainted(dial){
 const cv=document.createElement('canvas'),paper=new Image();cv.width=cv.height=1560
 paper.onload=()=>{
  const c=cv.getContext('2d')
  c.translate(780,780);c.scale(208,208)
  c.beginPath();c.arc(0,0,2.847,0,7);c.save();c.clip();c.drawImage(paper,-2.847,-2.847,5.694,5.694);c.restore()
  c.font='bold 96px Arial';c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
  stamped(c,dial)
  dial.values.forEach((n,i)=>{
   c.save();c.rotate(i*step);c.translate(0,-2.24);c.scale(.0054,.007)
   c.strokeStyle='#2a0b3f';c.lineWidth=15;c.strokeText(n,0,0,143);c.fillStyle='#fffbe9';c.fillText(n,0,0,143)
   c.restore()
  })
 }
 paper.src=print
 return cv
}
