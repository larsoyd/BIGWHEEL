// Draws the front pose of every packed model into one picture, for pages without WebGL
import {mkdtemp,mkdir,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {build} from 'esbuild'
import {launch} from '../perf/transport.mjs'
const root=path.resolve(import.meta.dirname,'..'),room=await mkdtemp(path.join(tmpdir(),'stills-')),content=path.join(room,'content')
let browser
try{
 await mkdir(content)
 const art=path.join(root,'art/newcomers.webp')
 const js=await build({stdin:{resolveDir:root,contents:`
  import {names,newest,animatePrizes} from './src/prizes.js'
  const {pose}=animatePrizes()
  window.bench={sheet(){
   const list=names.slice(newest),canvas=document.createElement('canvas')
   canvas.width=9*160;canvas.height=Math.ceil(list.length/9)*160
   const c=canvas.getContext('2d')
   list.forEach((_,i)=>{if(!pose(c,newest+i,2,i%9*160,Math.floor(i/9)*160,160))throw Error('No WebGL')})
   return canvas.toDataURL('image/webp',.9)
  }}`},bundle:true,write:false,format:'iife',plugins:[{name:'no-pictures',setup(api){
   api.onResolve({filter:/\.webp$/},({path})=>({path,namespace:'none'}))
   api.onLoad({filter:/./,namespace:'none'},()=>({contents:'export default ""'}))
  }}],loader:{'.bin':'binary','.vert':'text','.frag':'text'}})
 await writeFile(path.join(content,'index.html'),'<!DOCTYPE html><meta charset="utf-8"><i data-door="choose"></i>'
  +['seaKey','slots','sheet','style','result','lobby','secret'].map(id=>'<div id="'+id+'"></div>').join('')
  +'<script>'+js.outputFiles[0].text.replaceAll('</script>','<\\/script>')+'</script>')
 browser=await launch('chromium',room,content,{width:800,height:600,software:true})
 const data=Buffer.from((await browser.evaluate('bench.sheet()')).split(',')[1],'base64')
 await writeFile(art,data)
 console.log('[stills] bytes='+data.length)
}finally{browser?.close();await rm(room,{recursive:true,force:true,maxRetries:5})}
