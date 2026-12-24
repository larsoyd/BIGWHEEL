import * as T from 'three'
import {step} from './motion.js'
import {ornament} from './prizes.js'
import portrait from '../art/captain.webp'
export const skullIcon='<i class="captainIcon" aria-hidden="true"></i>'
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
 const shade=c.createRadialGradient(0,-1.99,.14,0,-1.99,.573)
 shade.addColorStop(0,'#fe3515');shade.addColorStop(1,'#f3131800')
 c.save();c.clip();c.fillStyle=shade;c.fillRect(-.54,-2.75,1.08,1.55);c.restore()
 return cv
}
export function engrave(rotor,numbers){
 const ink=new T.CanvasTexture(plaque())
 ink.anisotropy=4;ink.colorSpace=T.SRGBColorSpace
 const surface=new T.MeshBasicMaterial({map:ink,alphaTest:.45,toneMapped:false})
 const plate=new T.PlaneGeometry(1.12,1.92,1,1)
 const badges=Array.from({length:6},()=>{
  const g=new T.Group(),badge=new T.Mesh(plate,surface)
  badge.position.set(0,1.89,.082)
  const captain=ornament(0)
  captain.scale.set(.448,.652,.38)
  captain.position.set(0,2.156,.235)
  g.add(badge,captain);rotor.add(g)
  return g
 })
 let previous=null
 return spots=>{
  if(previous&&previous.length===spots.length&&spots.every((id,i)=>previous[i]===id))return false
  previous=spots.slice()
  numbers(spots)
  for(const [j,b] of badges.entries()){
   b.visible=j<spots.length
   if(b.visible)b.rotation.z=-spots[j]*step
  }
  return true
 }
}
export function bakedDanger(rotor){
 const ivory=new Image()
 ivory.src=portrait
 const canvas=document.createElement('canvas'),stamp=plaque()
 canvas.width=canvas.height=1560
 const c=canvas.getContext('2d')
 rotor.after(canvas)
 let previous=null
 return (spots,rotation)=>{
  canvas.style.transform=rotation
  const key=spots.join()+":"+ivory.naturalWidth
  if(key===previous)return
  previous=key
  c.clearRect(0,0,1560,1560)
  c.save();c.translate(780,780);c.scale(208,208)
  for(const i of spots){
   c.save();c.rotate(i*step)
   c.drawImage(stamp,-.56,-2.85,1.12,1.92)
   if(ivory.naturalWidth)c.drawImage(ivory,-.48,-2.644,.96,1.37)
   c.restore()
  }
  c.restore()
 }
}
