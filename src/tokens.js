import * as T from 'three'
import {step} from './motion.js'
import {seats} from './dial.js'
import {isMoving,move,through} from './flow.js'
import atlas from '../art/inlay.webp'

const inks=[['#ff7da6','#d1003e'],['#6fdcff','#0062bf'],['#c899ff','#5f0fbe'],['#ffe96b','#e08300'],['#46557f','#0b0f1f']]
const HIGH=768,WIDE=448
function sector(c,outer,inner,angle){
 c.beginPath();c.arc(0,0,outer,-Math.PI/2-angle,-Math.PI/2+angle)
 c.arc(0,0,inner,-Math.PI/2+angle,-Math.PI/2-angle,true);c.closePath()
}
// Each of these draws around the origin, in the units of the wheel
function disc(c,r,[light,dark]){
 const fill=c.createLinearGradient(0,-r,0,r)
 fill.addColorStop(0,light);fill.addColorStop(1,dark)
 c.beginPath();c.arc(0,0,r,0,7);c.fillStyle='#2a0b22';c.fill()
 c.beginPath();c.arc(0,0,r*.95,0,7);c.fillStyle='#ffe9a8';c.fill()
 c.beginPath();c.arc(0,0,r*.82,0,7);c.fillStyle=fill;c.fill()
}
// Two arrows at the rim of a wedge that comes up twice as often
function arrows(c){
 c.lineJoin='round'
 for(const [width,color] of [[.085,'#3a1005'],[.045,'#fff3b0']])for(const y of [-.035,.05]){
  c.beginPath();c.moveTo(-.1,y+.045);c.lineTo(0,y-.045);c.lineTo(.1,y+.045)
  c.lineWidth=width;c.strokeStyle=color;c.stroke()
 }
}
// A wedge that never comes up lies in the dark
function veil(c){
 sector(c,2.81,.93,step*.497);c.fillStyle='#0a0618b8';c.fill()
 sector(c,2.7,1.02,step*.44);c.lineWidth=.016;c.setLineDash([.07,.06]);c.strokeStyle='#c9bfe655';c.stroke();c.setLineDash([])
}
// The wedge where a relic sees the wheel stop
export function halo(c){
 sector(c,2.77,1.0,step*.462)
 c.save();c.clip()
 const glow=c.createRadialGradient(0,-1.9,.1,0,-1.9,1.05)
 glow.addColorStop(0,'#8ffff000');glow.addColorStop(1,'#8ffff0d0')
 c.fillStyle=glow;c.fillRect(-.6,-2.9,1.2,2);c.restore()
 c.lineJoin='round'
 for(const [width,color] of [[.07,'#22e6d288'],[.034,'#eafffb']]){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
}
// All of them on one sheet, so that a new wheel needs no new picture
function sheet(){
 const cv=document.createElement('canvas');cv.width=1024;cv.height=HIGH
 const c=cv.getContext('2d')
 for(const [k,paint] of [veil,halo].entries()){
  c.save();c.translate(k*WIDE,0);c.beginPath();c.rect(0,0,WIDE,HIGH);c.clip()
  c.scale(400,400);c.translate(.56,2.85);paint(c);c.restore()
 }
 for(let k=0;k<6;k++){
  c.save();c.translate(2*WIDE+64,128*k+64)
  if(k<5){c.scale(62,62);disc(c,1,inks[k])}else{c.scale(400,400);arrows(c)}
  c.restore()
 }
 return cv
}
const sectors=k=>({x:0,y:1.89,w:1.12,h:1.92,u:k*WIDE,v:0,uw:WIDE,vh:HIGH})
const cell=(k,x,y,size)=>({x,y,w:size,h:size,u:2*WIDE,v:128*k,uw:128,vh:128})
function pieces(dial,i){
 const list=[]
 if(dial.weight?.[i]===0)list.push(sectors(0))
 for(const {token,x,y,r} of seats(dial,i))list.push(cell(Math.min(token,4),x,y,2.06*r))
 if(dial.weight?.[i]===2)list.push(cell(5,0,2.655,.32))
 return list
}
function quads(all){
 const n=all.length,position=new Float32Array(12*n),uv=new Float32Array(8*n),index=new Uint16Array(6*n)
 all.forEach(([i,{x,y,w,h,u,v,uw,vh}],k)=>{
  const cos=Math.cos(i*step),sin=Math.sin(i*step)
  for(let j=0;j<4;j++){
   const right=j&1,low=j>>1,px=x+(right-.5)*w,py=y+(.5-low)*h
   position.set([px*cos+py*sin,py*cos-px*sin,.066],12*k+3*j)
   uv.set([(u+right*uw)/1024,1-(v+low*vh)/HIGH],8*k+2*j)
  }
  index.set([0,2,1,1,2,3].map(j=>4*k+j),6*k)
 })
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(position,3));g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setIndex(new T.BufferAttribute(index,1))
 return g
}
// The light on the wedge that is foreseen goes out there before it comes up on another
export function beacon(){
 const light={up:0};let at=0,want=0
 through(light,({up})=>{light.up=up});move(light,{up:0},{span:0})
 return i=>{
  const was=isMoving(light)
  if(!light.up&&i>=0)at=i
  const next=+(i>=0&&i===at)
  if(next!==want){want=next;move(light,{up:want},{span:.2})}
  return {at,up:light.up,changed:was||isMoving(light)}
 }
}
// What relics have changed on the wheel, and the wedge that one of them foresees
export function tokens(rotor){
 const ink=new T.CanvasTexture(sheet())
 ink.anisotropy=8;ink.colorSpace=T.SRGBColorSpace
 const surface=()=>new T.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false,toneMapped:false})
 const marks=new T.Mesh(quads([[0,sectors(0)]]),surface()),glow=new T.Mesh(quads([[0,sectors(1)]]),surface())
 for(const mesh of [marks,glow]){mesh.visible=false;rotor.add(mesh)}
 glow.position.z=.004
 const seek=beacon()
 return {
  ink,marks,
  lay(dial){
   const all=dial?Array.from({length:16},(_,i)=>pieces(dial,i).map(e=>[i,e])).flat():[]
   marks.visible=!!all.length
   if(all.length){marks.geometry.dispose();marks.geometry=quads(all)}
  },
  foresee(i,t){
   const {at,up,changed}=seek(i)
   glow.visible=up>0;glow.rotation.z=-at*step;glow.material.opacity=up*(.78+.22*Math.sin(t*5))
   return changed
  }
 }
}
// The same on a flat canvas whose origin is the hub, for pages without WebGL
let stamps
export function stamped(c,dial){
 const place=(i,x,y,run)=>{c.save();c.rotate(i*step);c.translate(x,-y);run();c.restore()}
 for(let i=0;i<16;i++){
  if(dial.weight?.[i]===0)place(i,0,0,()=>veil(c))
  if(dial.weight?.[i]===2)place(i,0,2.655,()=>arrows(c))
  for(const {token,x,y,r} of seats(dial,i))place(i,x,y,()=>disc(c,r,inks[Math.min(token,4)]))
 }
 if(!stamps){stamps=new Image();stamps.src=atlas}
 const from=c.getTransform(),draw=()=>{
  c.save();c.setTransform(from)
  for(let i=0;i<16;i++)for(const {token,x,y,r} of seats(dial,i)){
   const size=token<4?1.3*r:1.95*r
   place(i,x,y,()=>c.drawImage(stamps,160*token,0,160,160,-size/2,-size/2,size,size))
  }
  c.restore()
 }
 if(stamps.naturalWidth)draw()
 else stamps.addEventListener('load',draw,{once:true})
}
