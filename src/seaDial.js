import {markAt} from './blacktide.js'
import {symbol} from './run.js'
import {step} from './motion.js'

// Shared by the dial and the on-screen key. The small, high-contrast brass
// silhouettes remain legible even when the WebGL drawing surface is absent.
const emblems={
 cache:'M-42 -6V-18Q-42 -32 -28 -32H28Q42 -32 42 -18V-6H9V-12H-9V-6Z M-42 0H-9V10H9V0H42V31H-42Z',
 cannon:'M-38 9L-45 -6L26 -33L37 -10L-32 13Z M26 -37L36 -41L48 -11L39 -7Z M-36 16H38V25H-36Z M-36 28A11 11 0 1 1 -14 28A11 11 0 1 1 -36 28 M12 28A11 11 0 1 1 34 28A11 11 0 1 1 12 28',
 saber:'M-9 14L-20 3Q16 -10 34 -44Q36 -14 -9 14 M-37 -5L1 26L-5 33L-21 20L-38 40L-46 33L-29 13L-42 2Z'
}
const suits=[
 'M0 39C-12 29 -44 6 -44 -15C-44 -44 -11 -48 0 -24C11 -48 44 -44 44 -15C44 6 12 29 0 39Z',
 'M0 -46L36 0L0 46L-36 0Z',
 'M0 -45C17 -25 42 -12 42 7Q38 34 8 19L19 42H-19L-8 19Q-38 34 -42 7C-42 -12 -17 -25 0 -45Z',
 'M0 -46L11 -14L45 -13L18 9L27 43L0 22L-27 43L-18 9L-45 -13L-11 -14Z'
]
export const badgeFor=id=>'<svg viewBox="-52 -52 104 104" aria-hidden="true"><path fill="currentColor" d="'+emblems[id]+'"/></svg>'
export function seaDial(chart,baked=false){
 const cv=document.createElement('canvas')
 cv.width=cv.height=baked?1560:1536
 const c=cv.getContext('2d')
 c.translate(cv.width/2,cv.height/2)
 const scale=baked?208:cv.width/5.694
 c.scale(scale,scale)
 function circle(r,color,x=0,y=0){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 function sector(r,inside,offset){
  const a=-Math.PI/2,b=step*.5-offset
  c.beginPath();c.arc(0,0,r,a-b,a+b);c.arc(0,0,inside,a+b,a-b,true);c.closePath()
 }
 function gem(path,y,size,color,edge){
  c.save();c.translate(0,-y);c.scale(size/100,size/100)
  const p=new Path2D(path)
  c.lineJoin='round';c.lineWidth=7;c.strokeStyle=edge;c.stroke(p)
  c.fillStyle=color;c.fill(p);c.restore()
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
  const pearl=c.createLinearGradient(0,-1.93,0,-1.25)
  pearl.addColorStop(0,'#ffffff');pearl.addColorStop(.48,'#fff0c1');pearl.addColorStop(1,'#ed9a38')
  gem(suits[suit],mark?1.707:1.552,mark?.409:.556,pearl,'#281223')
  if(mark){
   circle(.208,'#ffc456',0,-1.247);circle(.186,'#121726',0,-1.247)
   gem(emblems[mark],1.247,.339,'#ffdf75','#281223')
  }else{
   circle(.037,'#ffee90',0,-1.135)
  }
  if(baked){
   c.font='bold 96px Arial';c.textAlign='center';c.textBaseline='middle'
   c.save();c.translate(0,-2.24);c.scale(.005,.0066)
   c.strokeStyle='#320f19';c.lineWidth=13;c.lineJoin='round'
   c.strokeText(chart.values[i],0,0,143);c.fillStyle='#fff7de';c.fillText(chart.values[i],0,0,143)
   c.restore()
  }
  c.restore()
 }
 return cv
}
