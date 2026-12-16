import * as T from 'three'
import {step} from './motion.js'
// One engraving, shared by the 3D rotor, the insurance indicator and the baked wheel.
const head='M-26 11 Q-36 10 -36 -8 C-36 -49 36 -49 36 -8 Q36 10 26 11 L24 21 14 23 14 35 7 35 6 26 3 26 3 36 -3 36 -3 26 -6 26 -7 35 -14 35 -14 23 -24 21Z'
const eyes='M-26 -9 Q-28 16 -9 9 Q-3 7 -6 -2 Z M26 -9 Q28 16 9 9 Q3 7 6 -2 Z M0 8 L-5 18 5 18Z'
export const skullIcon='<svg viewBox="-43 -43 86 86" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+head+eyes+'"/></svg>'
function plaque(){
 const cv=document.createElement('canvas');cv.width=448;cv.height=768
 const c=cv.getContext('2d')
 c.scale(400,400);c.translate(.56,2.85)
 function sector(radius,angle){
  c.beginPath();c.arc(0,0,radius,-Math.PI/2-angle,-Math.PI/2+angle)
  c.arc(0,0,.945,-Math.PI/2+angle,-Math.PI/2-angle,true);c.closePath()
 }
 sector(2.808,step*.489)
 const enamel=c.createLinearGradient(0,-2.81,0,-1)
 ;['#e53331','#58172c','#170f1a','#0a0812','#1a0915','#610525'].forEach((v,j)=>enamel.addColorStop(j/5,v))
 c.fillStyle=enamel;c.fill()
 sector(2.737,step*.459)
 c.lineWidth=.021;c.strokeStyle='#fc6151';c.stroke()
 c.save();c.clip()
 c.shadowBlur=19;c.shadowColor='#f11b33'
 for(const d of [1,-1]){
  c.save();c.translate(0,-1.549);c.rotate(d*.53)
  c.lineWidth=.069;c.strokeStyle='#ffb277';c.beginPath();c.moveTo(-.174,0);c.lineTo(.174,0);c.stroke()
  for(const x of [-.185,.185])for(const y of [-.032,.032]){
   c.beginPath();c.arc(x,y,.043,0,6.284);c.fillStyle='#ffe0a0';c.fill()
  }
  c.restore()
 }
 c.translate(0,-2.142);c.scale(.00945,.00945)
 const face=new Path2D(head+eyes)
 const ivory=c.createLinearGradient(0,-38,0,36)
 ivory.addColorStop(0,'#ffffff');ivory.addColorStop(.57,'#fff1c9');ivory.addColorStop(1,'#ff8769')
 c.shadowColor='#fe133f';c.shadowBlur=25;c.fillStyle='#f44523';c.translate(0,4);c.fill(face,'evenodd')
 c.translate(0,-4);c.fillStyle=ivory;c.fill(face,'evenodd')
 c.restore()
 return cv
}
export function engrave(rotor,numbers){
 const ink=new T.CanvasTexture(plaque())
 ink.anisotropy=4;ink.colorSpace=T.SRGBColorSpace
 const surface=new T.MeshBasicMaterial({map:ink,alphaTest:.45,toneMapped:false})
 const plate=new T.PlaneGeometry(1.12,1.92,1,1)
 const badges=Array.from({length:4},()=>{
  const g=new T.Group(),badge=new T.Mesh(plate,surface)
  badge.position.set(0,1.89,.082)
  g.add(badge);rotor.add(g)
  return g
 })
 let previous=''
 return spots=>{
  let key=spots.join()
  if(previous===key)return false
  previous=key
  for(const [i,group] of numbers.entries())group.visible=!spots.includes(i)
  for(const [j,b] of badges.entries()){
   b.visible=j<spots.length
   if(b.visible)b.rotation.z=-spots[j]*step
  }
  return true
 }
}
export function bakedDanger(rotor){
 const canvas=document.createElement('canvas'),stamp=plaque()
 canvas.width=canvas.height=1560
 const c=canvas.getContext('2d')
 rotor.after(canvas)
 let previous=''
 return (spots,rotation)=>{
  canvas.style.transform=rotation
  const key=spots.join()
  if(key===previous)return
  previous=key
  c.clearRect(0,0,1560,1560)
  c.save();c.translate(780,780);c.scale(208,208)
  for(const i of spots){
   c.save();c.rotate(i*step)
   c.drawImage(stamp,-.56,-2.85,1.12,1.92)
   c.restore()
  }
  c.restore()
 }
}
