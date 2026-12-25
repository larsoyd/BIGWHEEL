// Renders each glyph with Bob, gives it a dark rim and packs all of them into one picture
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {across,cell,glyphs} from '../src/glyphs.js'
const here=name=>new URL(name,import.meta.url),read=name=>readFileSync(here(name),'utf8')
const SIZE=2*cell,RIM=7,stage=`

light("area", at=(-3, -5, 5), look=(0, 0, 0), power=420, size=3)
light("area", at=(4, -4, 1), look=(0, 0, 0), power=120, size=3)
world(color=(1, 1, 1), strength=0.55)
camera((0, -7.2, 0.9), (0, 0, 0), fov=20.6)
render(size=(${SIZE}, ${SIZE}), spp=64, transparent=true, ground=false, tonemap="none")
`
const room=mkdtempSync(join(tmpdir(),'glyphs-'))
try{
 const files=glyphs.map(name=>join(room,name+'.pipe'))
 glyphs.forEach((name,i)=>writeFileSync(files[i],read('kit.pipe')+read('glyphs/'+name+'.pipe')+stage))
 execFileSync('bob',['eval','--scene','--out-dir',room,'--ext','png',...files],{encoding:'utf8',timeout:90000,maxBuffer:1<<28})
 const sheet=createCanvas(across*cell,Math.ceil(glyphs.length/across)*cell),out=sheet.getContext('2d')
 out.imageSmoothingQuality='high'
 for(const [i,name] of glyphs.entries()){
  const picture=await loadImage(join(room,name+'.png')),rim=createCanvas(SIZE,SIZE),c=rim.getContext('2d')
  for(let k=0;k<32;k++)c.drawImage(picture,RIM*Math.cos(k*Math.PI/16),RIM*Math.sin(k*Math.PI/16))
  c.globalCompositeOperation='source-in';c.fillStyle='#1a0b2b';c.fillRect(0,0,SIZE,SIZE)
  c.globalCompositeOperation='source-over';c.drawImage(picture,0,0)
  out.drawImage(rim,i%across*cell,Math.floor(i/across)*cell,cell,cell)
 }
 const data=sheet.toBuffer('image/webp',90)
 writeFileSync(here('../art/glyphs.webp'),data)
 console.log('[glyphs] count='+glyphs.length+' bytes='+data.length)
}finally{rmSync(room,{recursive:true,force:true})}
