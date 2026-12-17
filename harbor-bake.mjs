// Rebuild the fallback camera frames with the same geometry and materials.
import {launch} from './perf/transport.mjs'
import {build} from 'esbuild'
import {mkdtemp,writeFile,rm,mkdir} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
const width=2150,height=900
const tmp=await mkdtemp(path.join(tmpdir(),'bw-harbor-')),content=path.join(tmp,'content')
let browser
try{
 await mkdir(content)
 await writeFile(path.join(content,'index.html'),'<body style="margin:0"><button hidden data-door="choose"></button><script src="render.js"></script>')
 await build({stdin:{contents:`import * as T from 'three'
 import {harbor} from './src/harbor.js'
 const renderer=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true})
 renderer.setSize(${width},${height})
 const canvas=renderer.domElement
 document.body.appendChild(canvas)
 const show=harbor()
 window.bench={render(index){
  show(renderer,canvas,2.37,{x:0,y:0},index,0,0)
  return canvas.toDataURL('image/webp',.93).split(',')[1]
 }}`,resolveDir:process.cwd()},bundle:true,minify:true,outfile:path.join(content,'render.js'),
  loader:{'.bin':'binary','.vert':'text','.frag':'text','.webp':'dataurl'}})
 browser=await launch('chromium',tmp,content,{width,height,software:true})
 for(const [i,name] of [[0,'blacktide'],[5,'kraken']]){
  const data=Buffer.from(await browser.evaluate('bench.render('+i+')'),'base64')
  if(data.length<50000||data.toString('ascii',8,12)!=='WEBP')throw Error('Incomplete render')
  await writeFile('art/'+name+'.webp',data)
 }
}finally{
 browser?.close()
 await rm(tmp,{force:true,recursive:true,maxRetries:3})
}
