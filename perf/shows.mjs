// fails if a shader, picture or model is still missing the first time a screen or prize shows
import {mkdtemp,cp,readFile,writeFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {newRun} from '../src/run.js'
import {launch} from './transport.mjs'
const [build,...flags]=process.argv.slice(2),software=flags.includes('--software')
if(!build)throw Error('Usage: node perf/shows.mjs SITE_FOLDER [SCENE...] [--software]')
const run=state=>({...newRun(),rules:2,...state})
const resume=['[data-door=resume]',900],rest='#spin:enabled'
const spin=wedge=>[{wedge},['#spin',400],{until:rest},{wait:300}]
const scenes={
 hurry:[null,{early:true},['[data-door=choose]',250],['[data-door=start]',0],{entered:true},{ready:true},{entered:false},...spin(1)],
 cards:[null,['[data-door=choose]',900],['[data-door=start]',900],...spin(1)],
 pack:[run({floor:2,total:1400,bank:2400,rel:['slide','cherry'],left:2,turn:3,phase:'draft',choices:['key','moon','twin']}),
  resume,['#sheet .face:enabled',1500],['#relics',500]],
 pair:[run({floor:2,total:1000,rel:['slide','key'],nudges:2}),resume,...spin(1),['[data-nudge]:enabled',400],{until:rest},{wait:300}],
 gold:[run({floor:5,total:4000,rel:['key','extra','clover','cherry','blue'],left:6,nudges:2}),resume,...spin(0)],
 loss:[run({left:1,turn:4,nudges:0}),resume,{wedge:1},['#spin',400],{until:'#sheet [data-action=restart]'},['#sheet [data-action=restart]',900],['[data-door=start]',700]],
 windfall:[run({floor:1,total:600,rel:['cherry']}),resume,{die:0},...spin(1)],
 gallery:[run({floor:1,total:600,rel:['cherry']}),resume,['#relics',400],['[data-action=gallery]',700],['#sheet [data-action^=inspect-]',500],
  ['[data-action=gallery]',500],['[data-action=relics]',300],['[data-action=artifacts]',500],['#sheet [data-action^=artifact-]',400]],
 sea:[run({floor:5,total:9000,bank:3300,rel:['key','extra','clover','cherry','blue'],left:3,turn:3,nudges:2}),
  resume,['#cash',2600],['#sheet .face:enabled',1700],...spin(0)]
}
const probe=save=>`(()=>{
 const save=${JSON.stringify(save)}
 if(save&&!sessionStorage.staged){sessionStorage.staged=1;localStorage.setItem('BigWheel.Neon.3',JSON.stringify({started:true,state:save,choir:true,fast:false,soft:false}))}
 const lab={open:false,links:0,pictures:0,blank:[],errors:[],frames:[],wedge:1,die:255,entered:false,locked:0},seen=new Set()
 crypto.getRandomValues=a=>{a[0]=lab.wedge;a[1]=lab.die;return a}
 addEventListener('error',e=>lab.errors.push(e.message))
 const link=WebGL2RenderingContext.prototype.linkProgram
 WebGL2RenderingContext.prototype.linkProgram=function(p){if(lab.open)lab.links++;return link.call(this,p)}
 const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
 Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(v){if(lab.open)lab.pictures++;src.set.call(this,v)}})
 // runs after the frame is drawn, so a model painted in its first frame is no gap
 const drawn=new MessageChannel()
 drawn.port1.onmessage=()=>{for(const c of document.querySelectorAll('canvas[data-model]')){
  if(c.lastPaint!==undefined||seen.has(c)||c.closest('[inert],[hidden]')||!c.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue
  seen.add(c);if(lab.open)lab.blank.push(c.dataset.model)
 }}
 addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{if(lab.entered&&document.querySelector('#spin').disabled)lab.locked++})
  .observe(document.querySelector('#spin'),{attributeFilter:['disabled']}))
 requestAnimationFrame(function frame(t){lab.frames.push(t);drawn.port2.postMessage(0);requestAnimationFrame(frame)})
 window.bench=lab
})()`
const pause=ms=>new Promise(done=>setTimeout(done,ms))
async function show(name){
 const [save,...steps]=scenes[name],tmp=await mkdtemp(join(tmpdir(),'bw-show-')),site=join(tmp,'content')
 let b
 try{
  await cp(build,site,{recursive:true})
  await writeFile(join(site,'probe.js'),probe(save))
  const index=join(site,'index.html')
  await writeFile(index,(await readFile(index,'utf8')).replace('<head>','<head><script src="./probe.js"></script>'))
  b=await launch('chromium',tmp,site,{width:3440,height:1440,software})
  const until=(test,ms)=>b.evaluate(`(async()=>{const end=performance.now()+${ms};while(performance.now()<end){if(${test})return true;await new Promise(r=>setTimeout(r,16))}return false})()`)
  const early=steps[0].early,prepared=()=>until("performance.getEntriesByName('ready').length",software?60000:9000)
  let ready=early||await prepared()
  if(save&&!await b.evaluate("!!document.querySelector('[data-door=resume]')"))throw Error('the game refused the staged run')
  await b.evaluate('bench.open=true;bench.from=bench.frames.length')
  for(const step of steps){
   if(!Array.isArray(step)){
    if(step.wait)await pause(step.wait)
    else if(step.ready)ready=await prepared()
    else if(step.until){if(!await until(`document.querySelector(${JSON.stringify(step.until)})`,30000))throw Error('never came: '+step.until)}
    else await b.evaluate('Object.assign(bench,'+JSON.stringify(step)+')')
    continue
   }
   const [target,wait]=step,node=`document.querySelector(${JSON.stringify(target)})`
   if(!await until(node,15000))throw Error('never came: '+target)
   await b.evaluate(node+'.click()')
   await pause(wait)
  }
  const lab=await b.evaluate('bench'),counted=early?0:lab.links+lab.pictures+lab.blank.length,gaps=lab.frames.slice(lab.from).map((t,i,a)=>i?t-a[i-1]:0)
  const ok=ready&&!counted&&!lab.locked&&!lab.errors.length
  console.log('[show] scene='+name+' ok='+ok+' ready='+ready+' late_shaders='+lab.links+' late_pictures='+lab.pictures+
   ' blank_models='+lab.blank.length+' locked='+lab.locked+' errors='+lab.errors.length+' frames='+gaps.length+' worst_ms='+Math.max(...gaps).toFixed(0))
  return ok
 }catch(e){console.log('[show] scene='+name+' ok=false reason="'+e.message.slice(0,200)+'"');return false}
 finally{b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
}
// counts do not depend on speed, so scenes may share the machine
const named=flags.filter(f=>!f.startsWith('--')),queue=named.length?named:Object.keys(scenes),total=queue.length,failed=[]
await Promise.all([0,1,2].map(async()=>{for(let name;name=queue.shift();)if(!await show(name))failed.push(name)}))
console.log('[shows] scenes='+total+' failed='+failed.length+(failed.length?' names='+failed.join():''))
process.exit(failed.length?1:0)
