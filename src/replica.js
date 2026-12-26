// The wheel as a plain picture, one number and its suits to a wedge, to be read when small
import {SIZE,places} from './lens.js'
import {step} from './motion.js'
import {symbol} from './run.js'
import {signs} from './suits.js'
const star='M12 1 15 8.6 23.2 9 16.8 14.2 19 22 12 17.6 5 22 7.2 14.2 .8 9 9 8.6Z'
// Rim to hub of a wedge that the card touches, then of one that it leaves alone
const paints=[
 [['#f5405c','#a60f34'],['#5a1a30','#3a0f22']],
 [['#27aef0','#0b559c'],['#14425f','#0b2a44']],
 [['#9468ee','#4a259c'],['#382560','#231642']],
 [['#ffd04a','#cf7208'],['#6e4c16','#4a2f0c']],
 [['#170b20','#0d0614'],['#170b20','#0d0614']]
]
const gold=['#fff3bd','#f0a63a','#8e4412','#f7c65c','#5e2a0c'],night='#1a0a24'
let marks
const ring=(c,r,width,color)=>{c.beginPath();c.arc(0,0,r,0,7);c.lineWidth=width;c.strokeStyle=color;c.stroke()}
function wedge(c,k,lit){
 const a=-Math.PI/2,b=step/2,fill=c.createLinearGradient(0,-places.edge,0,-places.hub)
 paints[k][lit?0:1].forEach((color,i)=>fill.addColorStop(i,color))
 c.beginPath();c.arc(0,0,places.edge,a-b,a+b);c.arc(0,0,places.hub-.02,a+b,a-b,true);c.closePath()
 c.fillStyle=fill;c.fill();c.lineWidth=.008;c.strokeStyle='#ffd58a';c.stroke()
}
// As tall as every other number, unless its digits need more room than the wedge has
function number(c,text){
 c.save();c.translate(0,-places.face);c.font='100px Head'
 const box=c.measureText(text),k=Math.min(.00172,.205/box.width)
 c.scale(k,k);c.textAlign='center';c.lineJoin='round'
 const y=(box.actualBoundingBoxAscent-box.actualBoundingBoxDescent)/2
 c.lineWidth=13;c.strokeStyle=night;c.strokeText(text,0,y);c.fillStyle='#fffaf0';c.fillText(text,0,y)
 c.restore()
}
function pip(c,k,x,size){
 c.save();c.translate(x-size/2,-places.suit-size/2);c.scale(size/24,size/24)
 c.fillStyle='#fffaf0';c.fill(marks[k]);c.restore()
}
export function replicate(canvas,told,cells){
 marks??=[...signs,star].map(d=>new Path2D(d))
 const c=canvas.getContext('2d')
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,SIZE,SIZE)
 c.setTransform(SIZE/2,0,0,SIZE/2,SIZE/2,SIZE/2)
 cells.forEach(({skull,lit},i)=>{
  const own=symbol(i),kinds=[own,...[0,1,2,3].filter(k=>k!==own&&told.kinds[i]>>(k+1)%4&1)],size=[.125,.08,.058,.046][kinds.length-1]
  c.save();c.rotate(i*step)
  wedge(c,skull?4:own,lit)
  if(!skull){
   c.globalAlpha=lit?1:.62
   number(c,String(told.faces[i]))
   kinds.forEach((k,n)=>pip(c,k,(n-(kinds.length-1)/2)*size*1.12,size))
  }
  c.restore()
 })
 const shine=c.createLinearGradient(-.5,-.9,.5,.9);gold.forEach((color,i)=>shine.addColorStop(i/4,color))
 const mid=(1+places.edge)/2
 ring(c,mid,1-places.edge,shine);ring(c,mid,.028,'#4a1f0a');ring(c,mid,.014,'#ffdf8a')
 ring(c,places.edge,.01,night);ring(c,.995,.01,night)
}
