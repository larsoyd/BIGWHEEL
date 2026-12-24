import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {readFile,mkdir,writeFile,copyFile,readdir,cp} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {createRequire} from 'node:module'
import {programs} from './programs.mjs'
const require=createRequire(import.meta.url)
// Puts the opening and a probe ahead of the game's own script
export async function inject(site,probe){
 const index=path.join(site,'index.html')
 await writeFile(path.join(site,'probe.js'),await readFile('perf/opening.js','utf8')+';'+probe)
 await writeFile(index,(await readFile(index,'utf8')).replace('<head>','<head><script src="./probe.js"></script>'))
}
export async function launch(engine,tmp,content,opt){
 const electron=engine==='electron'
 const {width,height,software}=opt
 const cold=software||!!process.env.COLD,lab=programs(cold?null:process.env.PROGRAMS||path.join(tmpdir(),'bw-programs'),engine,
  electron?path.join(tmp,JSON.parse(await readFile('desktop/game.json')).id):path.join(tmp,'profile')),lent=await lab.lend()
 const args=['--remote-debugging-port=0','--user-data-dir='+path.join(tmp,'profile'),
  '--no-first-run','--no-default-browser-check','--autoplay-policy=no-user-gesture-required']
 if(software)args.push('--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader',
    electron?'--ozone-platform=headless':'--headless=new')
 const exe=electron?require('../desktop/node_modules/electron'):process.env.CHROMIUM||'chromium'
 let server
 if(electron){
  const app=path.join(tmp,'app')
  await mkdir(app)
  for(const f of ['main.cjs','policy.cjs'])await copyFile('desktop/'+f,path.join(app,f))
  await cp(content,path.join(app,'content'),{recursive:true})
  const game=JSON.parse(await readFile('desktop/game.json'))
  await writeFile(path.join(app,'game.json'),JSON.stringify({...game,width,height}))
  await writeFile(path.join(app,'files.json'),JSON.stringify(await readdir(content)))
  await writeFile(path.join(app,'package.json'),JSON.stringify({name:'bw-lab',main:'boot.cjs'}))
  await writeFile(path.join(app,'boot.cjs'),`
   const {app,screen}=require('electron')
   app.setPath('appData',require('path').dirname(__dirname))
   app.on('browser-window-created',(_,win)=>{
    win.setContentSize(${width},${height})
    if(!${software})win.setFullScreen(true)
    console.error('BW_DISPLAYS',JSON.stringify(screen.getAllDisplays().map(d=>[d.bounds,d.displayFrequency,d.scaleFactor])))
   })
   require('./main.cjs')
  `)
  args.push(app)
 }else{
  const files=new Set(await readdir(content))
  server=createServer(async(req,res)=>{
   const file=req.url==='/'?'index.html':req.url.slice(1)
   if(!files.has(file))return res.writeHead(404).end()
   const mime={js:'text/javascript',html:'text/html',mp3:'audio/mpeg',woff2:'font/woff2',webp:'image/webp'}
   res.setHeader('content-type',mime[file.split('.').pop()]||'application/octet-stream')
   res.end(await readFile(path.join(content,file)))
  }).listen(0,'127.0.0.1')
  await once(server,'listening')
  args.push('--window-size='+width+','+height)
  if(!software)args.push('--start-fullscreen')
  args.push('http://127.0.0.1:'+server.address().port+'/')
 }
 const child=spawn(exe,args,{stdio:['ignore','ignore','pipe'],
  env:{...process.env,ELECTRON_RUN_AS_NODE:'',...(cold?{__GL_SHADER_DISK_CACHE_PATH:tmp,MESA_SHADER_CACHE_DIR:tmp}:{})}})
 let diagnostic='',endpoint
 const stop=()=>{server?.close();if(child.exitCode===null)child.kill()}
 process.once('exit',stop)
 try{
  await new Promise((ok,fail)=>{
   const limit=setTimeout(()=>fail(Error('No DevTools endpoint '+diagnostic.slice(-1100))),30000)
   child.once('error',fail)
   child.once('exit',code=>{clearTimeout(limit);fail(Error('Exited '+code+' '+diagnostic.slice(-1200)))})
   child.stderr.on('data',buf=>{
    diagnostic+=buf.toString()
    if(!endpoint){
     endpoint=diagnostic.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1]
     if(endpoint){clearTimeout(limit);ok()}
    }
   })
  })
  const socket=new WebSocket(endpoint)
  await once(socket,'open')
  const waiting=new Map(),events=new Map()
  let seq=0,sessionId
  socket.onmessage=({data})=>{
   const e=JSON.parse(data)
   if(e.id){waiting.get(e.id)?.(e);waiting.delete(e.id)}
   else events.get(e.method)?.(e.params)
  }
  function call(method,params={},session=false){
   return new Promise((resolve,reject)=>{
    const id=++seq,timer=setTimeout(()=>{waiting.delete(id);reject(Error('Timeout '+method))},150000)
    waiting.set(id,({error,result})=>{clearTimeout(timer);if(error)reject(Error(method+': '+error.message));else resolve(result)})
    socket.send(JSON.stringify({id,method,params,sessionId:session?sessionId:undefined}))
   })
  }
  const page=(name,p)=>call(name,p,true)
  const evaluate=async expression=>{
   const r=await page('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true})
   if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
   return r.result.value
  }
  for(let i=0;i<200;i++){
   const {targetInfos}=await call('Target.getTargets')
   const target=targetInfos.find(x=>x.type==='page'&&x.url.startsWith(electron?'game://local/':'http://127.0.0.1:'))
   if(target){
    sessionId=(await call('Target.attachToTarget',{targetId:target.targetId,flatten:true})).sessionId
    break
   }
   await new Promise(r=>setTimeout(r,100))
  }
  if(!sessionId)throw Error('Game target missing '+diagnostic.slice(-650))
  await page('Page.bringToFront')
  if(software)await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
  for(let i=0;i<240;i++){
   if(await evaluate("document.readyState==='complete' && !!window.bench && !!document.querySelector('[data-door=choose]')"))break
   if(i===239)throw Error('Game did not start '+diagnostic.slice(-800))
   await new Promise(r=>setTimeout(r,100))
  }
  return {call,page,evaluate,events,displays:()=>diagnostic.match(/BW_DISPLAYS (.*)/)?.[1],
   programs:lent,
   // The browser writes its last programs while it stops
   async close(){
    socket.close();stop();process.removeListener('exit',stop)
    if(child.exitCode===null&&child.signalCode===null)await Promise.race([once(child,'exit'),new Promise(r=>setTimeout(r,6000).unref())])
    const made=Math.round(await lab.keep()/1024)
    console.log('[launch] engine='+engine+' programs='+lent+' made_kb='+made+(!cold&&made>256?' note="run it again before judging frame times"':''))
   }}
 }catch(e){stop();throw e}
}
