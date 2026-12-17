// Compare two built game directories. Does not mix screenshot reads into timing data.
import {cp,mkdtemp,mkdir,rm,writeFile,readFile,copyFile} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {launch} from './transport.mjs'
import {loadImage,createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
const [from,to,out='perf-results/visual',flag]=process.argv.slice(2)
if(!from||!to)throw Error('Provide baseline and candidate build directories')
const [width,height]=(process.env.VISUAL_SIZE||'3440x1440').split('x').map(Number)
const frames=['jackpot','flight','goal','overlap','surplus','supernova','chain']
async function capture(build,folder){
 await mkdir(folder,{recursive:true})
 const tmp=await mkdtemp(path.join(tmpdir(),'bw-visual-')),content=path.join(tmp,'content')
 let b
 try{
  await cp(build,content,{recursive:true})
  const index=path.join(content,'index.html')
  await copyFile('perf/freeze.js',path.join(content,'freeze.js'))
  await writeFile(index,(await readFile(index,'utf8')).replace('<head>','<head><script src="./freeze.js"></script>'))
  b=await launch('chromium',tmp,content,{width,height,software:flag==='--software'})
  const errors=[]
  b.events.set('Runtime.exceptionThrown',p=>errors.push(p.exceptionDetails.text))
  b.events.set('Runtime.consoleAPICalled',p=>{if(p.type==='error')errors.push(p.args[0].value)})
  await b.page('Runtime.enable')
  await b.evaluate('bench.start()')
  const meta={}
  for(const name of frames){
   const info=meta[name]=await b.evaluate('bench.step("'+name+'")')
   console.log(name,info.bank,info.renderer,info.award,info.cut)
   assert.equal(info.renderer,'three')
   assert.deepEqual(errors,[])
   const {data}=await b.page('Page.captureScreenshot',{format:'png',fromSurface:true})
   await writeFile(path.join(folder,name+'.png'),Buffer.from(data,'base64'))
  }
  meta.audio=await b.evaluate('bench.cues')
  await writeFile(path.join(folder,'state.json'),JSON.stringify(meta,null,1))
  return meta
 }finally{b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})}
}
const before=await capture(from,out+'/before'),after=await capture(to,out+'/after')
const context=createCanvas(width,height).getContext('2d')
async function rgba(file){
 const img=await loadImage(file)
 assert.equal(img.width,width);assert.equal(img.height,height)
 context.drawImage(img,0,0)
 return context.getImageData(0,0,width,height).data
}
const delta={}
for(const name of frames){
 const a=await rgba(out+'/before/'+name+'.png'),b=await rgba(out+'/after/'+name+'.png')
 const [left,top,w,h]=before[name].logo
 let changed=0,large=0,largest=0,error=0,brightness=0,outsideLogo=0
 // Include the complete penumbra of the two drop shadows.
 const pad=Math.ceil(w*.22)
 for(let i=0;i<a.length;i+=4){
  const r=b[i]-a[i],g=b[i+1]-a[i+1],blue=b[i+2]-a[i+2]
  const max=Math.max(Math.abs(r),Math.abs(g),Math.abs(blue))
  if(max){
   changed++
   const x=(i/4)%width,y=Math.floor(i/4/width)
   if(x<left-pad||x>left+w+pad||y<top-pad||y>top+h+pad)outsideLogo++
  }
  if(max>2)large++
  largest=Math.max(largest,max)
  error+=Math.abs(r)+Math.abs(g)+Math.abs(blue)
  brightness+=.2126*r+.7152*g+.0722*blue
 }
 delta[name]={changed,outsideLogo,large,largest,mae:error/(width*height*3),brightness:brightness/(width*height)}
}
console.table(delta)
await writeFile(out+'/differences.json',JSON.stringify(delta,null,2))
assert.deepEqual(after,before)
console.log(before.audio.length,'identical buffer starts, rates, offsets and durations')
for(const [frame,d] of Object.entries(delta)){
 if(d.outsideLogo>0||d.mae>.02)console.warn(frame,'Review pixel differences in the saved PNGs')
}
