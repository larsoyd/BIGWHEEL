import * as T from 'three'
import {step} from './motion.js'
import {isMoving,move,through} from './flow.js'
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
// Which wedges have a skull, and how far each of them has come up
const WAY=1.89
function roster(make){
 const all=[],add=()=>{
  const own=make();Object.assign(own,{at:-1,up:0})
  through(own,({up})=>{own.up=up;own.stand?.()})
  all.push(own)
  return own
 }
 for(let i=0;i<6;i++)add()
 let previous=null
 return spots=>{
  const same=previous&&previous.length===spots.length&&spots.every((id,i)=>previous[i]===id)
  if(!same){
   const span=previous?.24:0
   previous=spots.slice()
   for(const own of all)if(own.up&&!spots.includes(own.at))move(own,{up:0},{span})
   for(const i of spots){
    const own=all.find(own=>own.at===i&&(own.up||isMoving(own)))??all.find(own=>!own.up&&!isMoving(own))??add()
    own.at=i;move(own,{up:1},{from:{up:own.up},span})
   }
  }
  return {all,changed:!same||all.some(isMoving)}
 }
}
export function engrave(rotor,numbers){
 const ink=new T.CanvasTexture(plaque())
 ink.anisotropy=4;ink.colorSpace=T.SRGBColorSpace
 const surface=new T.MeshBasicMaterial({map:ink,alphaTest:.45,toneMapped:false})
 const plate=new T.PlaneGeometry(1.12,1.92,1,1)
 const show=roster(()=>{
  const g=new T.Group(),badge=new T.Mesh(plate,surface)
  badge.position.set(0,WAY,.082)
  const captain=ornament(0)
  captain.scale.set(.448,.652,.38)
  captain.position.set(0,2.156,.235)
  g.add(badge,captain);g.visible=false;rotor.add(g)
  // it grows around the middle of its wedge
  return {stand(){
   const {at,up}=this,away=WAY*(1-up),turn=-at*step
   g.visible=up>0;g.scale.setScalar(Math.max(.01,up));g.rotation.z=turn
   g.position.set(-away*Math.sin(turn),away*Math.cos(turn),.6*(1-up)*up)
  }}
 })
 let hidden=null
 return spots=>{
  const {all,changed}=show(spots)
  // the digits stay in sight until something lies over them
  const covered=all.filter(({up})=>up>.6).map(({at})=>at),key=covered.join()
  if(key!==hidden){hidden=key;numbers(covered)}
  return changed
 }
}
export function bakedDanger(rotor){
 const ivory=new Image()
 ivory.src=portrait
 const canvas=document.createElement('canvas'),stamp=plaque(),show=roster(()=>({}))
 canvas.width=canvas.height=1560
 const c=canvas.getContext('2d')
 rotor.after(canvas)
 let loaded=-1
 return (spots,rotation)=>{
  canvas.style.transform=rotation
  const {all,changed}=show(spots)
  if(!changed&&!all.some(({up})=>up%1)&&loaded===ivory.naturalWidth)return
  loaded=ivory.naturalWidth
  c.clearRect(0,0,1560,1560)
  c.save();c.translate(780,780);c.scale(208,208)
  for(const {at,up} of all){
   if(!up)continue
   c.save();c.rotate(at*step);c.translate(0,-WAY);c.scale(up,up);c.translate(0,WAY)
   c.drawImage(stamp,-.56,-2.85,1.12,1.92)
   if(loaded)c.drawImage(ivory,-.48,-2.644,.96,1.37)
   c.restore()
  }
  c.restore()
 }
}
