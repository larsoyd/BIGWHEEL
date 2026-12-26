// Kills the desktop version after a save, starts it again and looks which position came back.
// Takes delays in ms, or @n for right after save n. No window opens, and each profile is new
import {spawn} from 'node:child_process'
import {copyFile,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {build} from 'esbuild'
const electron=createRequire(import.meta.url)('electron'),delays=process.argv.slice(2)
if(!delays.length)delays.push('@1','@2','@3','@4','0','10','100','1000','3000')
const root=await mkdtemp(join(tmpdir(),'bw-crash-')),app=join(root,'app')
// Each start says what it found and then saves the next few positions, 40 ms apart
const page=`import {store} from './src/store.js';import {newRun} from './src/run.js'
 const s=store(()=>localStorage,()=>{fetch('./keep',{method:'POST'}).catch(()=>{})}),data=s.load(),from=data?.state.best??0
 console.log('PROBE found '+from)
 const save=n=>{s.save({started:true,state:newRun(n,1)});console.log('PROBE '+(s.safe?'saved ':'unsaved ')+n)}
 if(!location.search.includes('read'))for(let k=1;k<=5;k++)setTimeout(()=>save(from+k),40*k)`
function start(profile,delay){
 return new Promise((ok,fail)=>{
  const child=spawn(electron,['--ozone-platform=headless','--disable-gpu',app],{detached:true,stdio:['ignore','pipe','pipe'],
   env:{...process.env,ELECTRON_RUN_AS_NODE:'',BW_TEST_DATA:profile,PULSE_SERVER:'/dev/null/none',KDE_DEBUG:'1'}})
  let said='',found=null,last=null,timer=0
  const kill=()=>{try{process.kill(-child.pid,'SIGKILL')}catch{}}
  const limit=setTimeout(()=>{kill();fail(Error('No answer: '+said.slice(-900)))},30000)
  for(const pipe of [child.stdout,child.stderr])pipe.on('data',text=>{
   said+=text
   for(const [,what,n] of String(text).matchAll(/PROBE (\w+) (\d+)/g)){
    if(what==='found'){found=+n;if(delay===null)kill()}
    if(what==='unsaved'){kill();fail(Error('The page could not save'))}
    if(what==='saved'&&!timer){last=+n;if(last-found===(delay[0]==='@'?+delay.slice(1):5))timer=setTimeout(kill,delay[0]==='@'?0:+delay)}
   }
  })
  child.once('exit',()=>{clearTimeout(limit);clearTimeout(timer);ok({found,last})})
 })
}
let failed=0
try{
 await mkdir(join(app,'content'),{recursive:true})
 for(const file of ['main.cjs','policy.cjs','game.json'])await copyFile(new URL(file,import.meta.url),join(app,file))
 const {outputFiles:[code]}=await build({stdin:{contents:page,resolveDir:new URL('..',import.meta.url).pathname},bundle:true,format:'iife',write:false,loader:{'.webp':'empty','.mp3':'empty','.bin':'empty'}})
 await writeFile(join(app,'content/app.js'),code.contents)
 await writeFile(join(app,'content/index.html'),'<!doctype html><title>Crash</title><script src="./app.js"></script>')
 await writeFile(join(app,'files.json'),'["index.html","app.js"]')
 await writeFile(join(app,'package.json'),'{"name":"bw-crash","main":"boot.cjs"}')
 await writeFile(join(app,'boot.cjs'),`const {app}=require('electron');app.setPath('appData',process.env.BW_TEST_DATA)
  app.on('browser-window-created',(_,win)=>win.webContents.on('console-message',({message})=>{if(message.startsWith('PROBE'))process.stdout.write(message+'\\n')}))
  require('./main.cjs')`)
 for(const delay of delays)for(let round=0;round<3;round++){
  const profile=join(root,'profile-'+delays.indexOf(delay)+'-'+round)
  await mkdir(profile)
  const first=await start(profile,delay),second=await start(profile,null)
  const lost=first.last-second.found
  if(lost>0)failed++
  console.log('[crash] kill='+delay+' saved='+first.last+' found='+second.found+' lost='+lost)
 }
}finally{await rm(root,{recursive:true,force:true,maxRetries:3})}
process.exitCode=failed?1:0
