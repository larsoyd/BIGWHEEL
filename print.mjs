import {createCanvas,GlobalFonts,Path2D} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import {nums,symbol} from './src/run.js'
GlobalFonts.registerFromPath('node_modules/@fontsource/anton/files/anton-latin-400-normal.woff','Anton')
const c=createCanvas(2304,2304),p=c.getContext('2d')
const a=Math.PI/8,R=1000
p.translate(1152,1152);p.scale(1.152,1.152)
const inks=[
 ['#6c002b','#ec0045','#ff1660','#fc2c70','#b30037','#6c002e','#ff8aa3'],
 ['#090e75','#0649cf','#008ee8','#00c9ff','#0050c2','#001556','#8efcff'],
 ['#380582','#690bd1','#8d2afb','#b44cff','#5706ae','#360775','#e89dff'],
 ['#b84208','#ff8a00','#ffbf0e','#ffdf36','#ff8900','#833007','#fffcae']
]
const glyph=[
 'M0 50 C-10 38 -57 7 -55 -21 C-52 -54 -18 -54 0 -33 C20 -55 54 -52 55 -21 C58 8 11 38 0 50Z',
 'M0 -58 L47 0 0 58 -47 0Z',
 'M0 -55 C-8 -45 -54 -9 -54 13 C-54 42 -27 46 -9 30 L-20 52 L20 52 L9 30 C30 46 55 42 55 13 C55 -9 8 -45 0 -55Z',
 'M0 -56 L16 -17 59 -14 26 13 36 56 0 33 -36 56 -26 13 -59 -14 -16 -17Z'
]
function radial(r0,r1,stops){const g=p.createRadialGradient(0,0,r0,0,0,r1);stops.forEach(([j,color])=>g.addColorStop(j,color));return g}
function linear(y1,y2,...colors){let g=p.createLinearGradient(0,y1,0,y2);colors.forEach((v,j)=>g.addColorStop(j/(colors.length-1),v));return g}
function poly(pts,color){p.fillStyle=color;p.beginPath();for(let [x,y] of pts)p.lineTo(x,y);p.closePath();p.fill()}
for(let i=0;i<16;i++){
 const suit=symbol(i),c=inks[suit],num=String(nums[i])
 p.save();p.rotate(i*a)
 p.beginPath();p.moveTo(0,0);p.arc(0,0,1430,-Math.PI/2-a/2-.001,-Math.PI/2+a/2+.001);p.clip()
 p.fillStyle=radial(0,R,[[0,c[0]],[.293,c[0]],[.4,c[1]],[.69,c[2]],[.9,c[3]],[1,c[4]]]);p.fillRect(-240,-1050,480,1050)
 for(let n=-4;n<5;n++)poly([[0,0],[n*50-11,-1050],[n*50+11,-1050]],'#ffffff0c')
 for(let j of [-1,1]){
  p.save();p.scale(j,1)
  poly([[0,0],[199,-1000],[130,-1000]],'#24053618')
  poly([[30,-210],[180,-970],[169,-970]],'#ffffff62')
  poly([[57,-355],[104,-572],[87,-537]],'#ffffff24')
  p.restore()
 }
 p.fillStyle='#fffbfe1e';p.beginPath();p.moveTo(-145,-666);p.quadraticCurveTo(10,-749,181,-690);p.lineTo(220,-1020);p.lineTo(-212,-1020);p.fill()
 p.strokeStyle='#ffffff81';p.lineWidth=4;p.beginPath();p.arc(0,0,947,-1.74,-1.4);p.stroke()
 p.save();p.translate(0,-551);p.scale(1.48,1.48)
 const sign=new Path2D(glyph[suit]);p.lineJoin='round'
 p.translate(0,6);p.strokeStyle=c[5];p.lineWidth=9;p.stroke(sign)
 p.translate(0,-6);p.fillStyle=linear(-50,50,'#ffffff','#ffffff',c[6]);p.strokeStyle='#460537bb';p.lineWidth=7;p.stroke(sign);p.fill(sign)
 p.strokeStyle='#ffffff';p.lineWidth=2.2;p.stroke(sign);p.restore()
 if(!process.argv.includes("--blank")){
 p.save();p.translate(0,-794)
 p.font='198px Anton';p.textAlign='center';p.textBaseline='middle'
 let w=p.measureText(num).width
 p.scale(Math.min(1.03,251/w),1.08)
 p.lineJoin='round'
 p.fillStyle=c[5];p.strokeStyle=c[5];p.lineWidth=20;p.strokeText(num,0,10)
 p.strokeStyle='#30002ab0';p.lineWidth=12;p.strokeText(num,0,2)
 p.fillStyle=linear(-80,85,'white','#ffffff','#fff8e4','#ffdd95')
 p.fillText(num,0,0)
 p.restore()
 }
 p.restore()
}
p.fillStyle=radial(270,441,[[0,'#1c003edb'],[1,'#22002900']]);p.beginPath();p.arc(0,0,443,0,Math.PI*2);p.fill()
writeFileSync(process.argv.includes('--blank')?'art/blank.png':'art/dial.png',c.toBuffer('image/png'))
