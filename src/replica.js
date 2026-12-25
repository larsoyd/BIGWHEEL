// The big wheel in small and at rest, with the numbers and tokens that the relics of a run put on it
import cabinet from '../art/cabinet.webp'
import paper from '../art/blank.webp'
import atlas from '../art/inlay.webp'
import {markAt} from './blacktide.js'
import {SIZE} from './lens.js'
import {printed} from './dial.js'
import {step} from './motion.js'
import {symbol} from './run.js'
import {ground} from './seaDial.js'
import {stamped} from './tokens.js'
// The baked pictures of the wheel are 1560 wide with 208 to a unit, and its rim ends 706 from the hub
const ZOOM=SIZE/1412,UNIT=208*ZOOM,EDGE=2.847
const treasures=['cache','cannon','saber']
let art
// Loads and unpacks the pictures, which has to be over before the first page with a wheel opens
export async function prepare(){
 const [frame,face,signs]=await Promise.all([cabinet,paper,atlas].map(async src=>{const node=new Image();node.src=src;await node.decode();return node}))
 art={frame,face,signs}
}
const wedge=(c,outer,inner,slim)=>{
 const a=-Math.PI/2,b=step/2-slim
 c.beginPath();c.arc(0,0,outer,a-b,a+b);c.arc(0,0,inner,a+b,a-b,true);c.closePath()
}
// Raised digits as on the wheel itself
function digits(c,text){
 c.save();c.translate(0,-2.24);c.font='70px Head'
 c.scale(Math.min(.0084,.76/c.measureText(text).width),.01)
 c.textAlign='center';c.textBaseline='middle';c.lineJoin='round'
 const ivory=c.createLinearGradient(0,-28,0,34)
 ivory.addColorStop(.45,'#fffdf6');ivory.addColorStop(1,'#ffdf9c')
 c.strokeStyle=c.fillStyle='#2a0b34';c.lineWidth=9
 for(const y of [9,6,3,0])c.strokeText(text,0,y)
 c.fillStyle=ivory;c.fillText(text,0,0)
 c.restore()
}
function gems(c,chart){
 const put=(k,y,size)=>c.drawImage(art.signs,160*k,0,160,160,-size/2,-y-size/2,size,size)
 for(let i=0;i<16;i++){
  const mark=markAt(chart,i)
  c.save();c.rotate(i*step);put(symbol(i),mark?1.697:1.526,mark?.45:.6)
  if(mark)put(4+treasures.indexOf(mark),1.24,.472)
  c.restore()
 }
}
// Wedges without a change lie in the shade, the others have a rim in its colour
export function replicate(canvas,chart,told,cells){
 if(!art){prepare().then(()=>replicate(canvas,chart,told,cells));return}
 const dial=printed(chart,told),c=canvas.getContext('2d')
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,SIZE,SIZE)
 c.translate(SIZE/2,SIZE/2)
 c.drawImage(art.frame,-780*ZOOM,-779*ZOOM,1560*ZOOM,1560*ZOOM)
 c.scale(UNIT,UNIT)
 c.save();c.beginPath();c.arc(0,0,EDGE,0,7);c.clip()
 if(chart){ground(c,dial);gems(c,dial)}else c.drawImage(art.face,-EDGE,-EDGE,2*EDGE,2*EDGE)
 if(dial)stamped(c,dial)
 cells.forEach(({skull},i)=>{if(!skull){c.save();c.rotate(i*step);digits(c,String(told.faces[i]));c.restore()}})
 cells.forEach(({skull,lit,way},i)=>{
  c.save();c.rotate(i*step)
  if(skull||!lit){wedge(c,EDGE,.92,0);c.fillStyle=skull?'#12040bd9':'#07051a78';c.fill()}
  if(lit&&!skull){
   wedge(c,2.79,1.0,.022);c.lineJoin='round'
   for(const [width,color] of [[.1,'#07051ab0'],[.05,{gain:'#6dff9d',cost:'#ff6a5e'}[way]??'#ffe08a']]){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
  }
  c.restore()
 })
 c.restore()
}
