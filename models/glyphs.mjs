// Renders each glyph with Bob, gives it a dark rim and packs all of them into one picture.
// What is ivory comes in green and red as well, only the skull stays as it is
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {across,cell,glyphs,tones} from '../src/glyphs.js'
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
 const kit=read('kit.pipe'),ivory=/^ivory = .*$/m,shapes=glyphs.map(name=>read('glyphs/'+name+'.pipe')),files=[]
 if(!ivory.test(kit))throw Error('The kit has no ivory')
 const pictures=tones.flatMap((tone,t)=>glyphs.map((name,i)=>{
  const own=t&&name!=='Skull'&&shapes[i].includes('ivory'),file=join(room,name+(own?t:'')+'.pipe')
  if(own||!t){writeFileSync(file,kit.replace(ivory,'ivory = "'+tone+'"')+shapes[i]+stage);files.push(file)}
  return file.replace('.pipe','.png')
 }))
 execFileSync('bob',['eval','--scene','--out-dir',room,'--ext','png',...files],{encoding:'utf8',timeout:110000,maxBuffer:1<<28})
 const sheet=createCanvas(across*cell,pictures.length/across*cell),out=sheet.getContext('2d')
 out.imageSmoothingQuality='high'
 for(const [i,file] of pictures.entries()){
  const picture=await loadImage(file),rim=createCanvas(SIZE,SIZE),c=rim.getContext('2d')
  for(let k=0;k<32;k++)c.drawImage(picture,RIM*Math.cos(k*Math.PI/16),RIM*Math.sin(k*Math.PI/16))
  c.globalCompositeOperation='source-in';c.fillStyle='#1a0b2b';c.fillRect(0,0,SIZE,SIZE)
  c.globalCompositeOperation='source-over';c.drawImage(picture,0,0)
  // its outline comes to lie in the middle of the cell
  const {data}=c.getImageData(0,0,SIZE,SIZE),xs=[],ys=[]
  for(let p=0;p<SIZE*SIZE;p++)if(data[4*p+3]>127){xs.push(p%SIZE);ys.push(Math.floor(p/SIZE))}
  const off=list=>(SIZE-1-list.reduce((a,b)=>Math.max(a,b))-list.reduce((a,b)=>Math.min(a,b)))/4
  out.drawImage(rim,i%across*cell+off(xs),Math.floor(i/across)*cell+off(ys),cell,cell)
 }
 const packed=sheet.toBuffer('image/webp',90)
 writeFileSync(here('../art/glyphs.webp'),packed)
 console.log('[glyphs] count='+files.length+' bytes='+packed.length)
}finally{rmSync(room,{recursive:true,force:true})}
