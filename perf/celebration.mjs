// Injected in a temporary site only. Inspect actual GL calls and inputs.
// node perf/celebration.mjs SITE OUT [--software] [--quick]
import {launch} from './transport.mjs'
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {newRun} from '../src/run.js'
const [build,out]=process.argv.slice(2),quick=process.argv.includes('--quick')
const tmp=await mkdtemp(join(tmpdir(),'bw-replay-')),site=tmp+'/site'
await mkdir(out,{recursive:true});await cp(build,site,{recursive:true})
const freeze=(await readFile('perf/freeze.js','utf8')).replace('let next','let next,die=255')
 .replace('a[1]=255','a[1]=die').replace('  cues\n','  cues,clock,snap,settle,click,spin(i,d=255){next=i;die=d;click("#spin")},get t(){return t}\n')
const probe=`
window.logWheel={draws:0,post:0,instances:[],layers:0}
for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','copyTexSubImage2D']){
 const native=WebGL2RenderingContext.prototype[name]
 WebGL2RenderingContext.prototype[name]=function(...args){
  if(this.canvas.parentNode?.id==='wheel'){
   if(name==='copyTexSubImage2D'){logWheel.post++;logWheel.patch=args.slice(-2)}
   else logWheel.draws++
   if(name.endsWith('Instanced'))logWheel.instances.push(args.at(-1))
  }
  return native.apply(this,args)
 }
}
for(const name of ['fill','stroke']){
 const native=CanvasRenderingContext2D.prototype[name]
 CanvasRenderingContext2D.prototype[name]=function(...args){
  if(['effects','skyFX'].includes(this.canvas.id))logWheel.layers++
  return native.apply(this,args)
 }
}
`
await writeFile(site+'/freeze.js',probe+freeze)
await writeFile(site+'/index.html',(await readFile(site+'/index.html','utf8')).replace('<head>','<head><script src="./freeze.js"></script>'))
const errors=[],records={}
let b
try{
 b=await launch('chromium',tmp,site,{width:1440,height:900,software:process.argv.includes('--software')})
 const {page,evaluate:ev}=b
 b.events.set('Runtime.exceptionThrown',e=>errors.push(e.exceptionDetails.exception?.description||e.exceptionDetails.text))
 b.events.set('Runtime.consoleAPICalled',e=>{if(e.type==='error')errors.push(e.args[0].value)})
 await page('Runtime.enable')
 const read=()=>ev('JSON.parse(localStorage.getItem("BigWheel.Neon.3"))')
 const click=sel=>ev('bench.click('+JSON.stringify(sel)+')')
 const action=id=>click('[data-action="'+id+'"]')
 const spin=(i,d=255)=>ev('bench.spin('+i+','+d+')')
 const advance=async(ms,name)=>{
  const r=await ev(`(async()=>{window.logWheel={draws:0,post:0,instances:[],layers:0}
    const info=await bench.snap(bench.t+${ms})
    return {...info,...logWheel,enabled:document.querySelector('#wheel').dataset.enhancement,secret:document.querySelector('#secret canvas')?.dataset.model}})()`)
  assert.deepEqual(errors,[])
  if(name){
   records[name]=r
   console.log(name,r.enabled,r.bank,r.instances,r.post)
   const {data}=await page('Page.captureScreenshot',{format:'png'})
   await writeFile(join(out,name+'.png'),Buffer.from(data,'base64'))
  }
  return r
 }
 await ev('bench.start()')
 await click('#relics');await action('artifacts');await advance(100)
 await advance(100,'artifacts')
 assert.equal(await ev('document.querySelectorAll(".artcase canvas").length'),9)
 await action('artifact-8');await advance(100,'aurora')
 await action('close')
 for(let i=0;i<(quick?1:4);i++){
  if(i){
   await click('#settings');await action('restart');await click('[data-pick="'+i+'"]');await click('[data-door=start]')
  }
  await spin(i===0?0:2,[0,18,26,255][i])
  assert.equal((await read()).state.bank,i===0?500:i===2?200:100)
  for(let k=0;k<5;k++)await advance(k?24:615)
  const trail=await advance(24,'style-'+i)
  assert.ok(trail.instances.length>=2)
  const landing=await advance(1835)
  const hit=await advance(36)
  if(!i){
   assert.ok(hit.instances.includes(14)&&hit.instances.length>=3&&hit.post===1)
   assert.equal(hit.layers,0)
  }else assert.equal(hit.post,0)
  const result=await advance(192,'secret-'+i)
  if(i<3)assert.equal(+result.secret,36+i)
  assert.equal(result.layers,0)
  if(!i){
   for(let j=0;j<9;j++)await advance(68)
   await advance(54,'rebound')
  }
  await advance(4000)
 }
 if(!quick){
  await click('#settings')
  const before=await read()
  assert.equal(await ev('document.querySelectorAll("#sheet [data-action=sample],#sheet [data-action=testBell],#sheet [data-action=testDrawer],#sheet [data-action=testStop],#sheet [data-action=ports]").length'),0)
  await action('debug')
  await action('testStop')
  await action('testDrawer')
  await action('testDiamonds')
  const strikes=await ev('bench.cues.slice(-4)')
  const clips=JSON.parse(await readFile('art/impact.json','utf8'))
  for(const [i,[,rate,at,offset]] of strikes.entries()){
   assert.equal(offset,clips['diamond'+i][0])
   assert.equal(rate,1)
   assert.ok(Math.abs(at-strikes[0][2]-.375*i)<.001)
  }
  assert.equal(strikes.length,4)
  await action('ports')
  assert.equal(await ev('document.querySelectorAll("#sheet .ports button").length'),6)
  await action('debug')
  assert.deepEqual((await read()).state,before.state)
  await action('sample');await advance(1220);await action('skip');await advance(60,'pack')
  await action('debug');await action('maxdemo');await advance(40,'gather')
  const nova=await advance(295,'nova')
  assert.ok(nova.instances.includes(18)&&nova.post===1)
  await ev('window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))')
  await action('effects');await action('debug');await action('demo');const soft=await advance(100,'soft')
  assert.equal(soft.post,0);assert.ok(soft.instances.length<=1)
  await ev('window.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))')
  await action('effects');await action('speed');await action('mute');await action('debug');await action('demo')
  assert.equal((await advance(98,'restored')).post,1)
  await advance(4000)
  await click('#settings');await action('restart');await click('[data-pick="0"]');await click('[data-door=start]')
  await spin(13);await advance(1250,'escape')
  assert.equal((await read()).state.phase,'escape')
  await click('[data-nudge="-1"]');await advance(581,'rescued');await advance(3900)
  await spin(13);const skull=await advance(1250,'fatal')
  assert.equal((await read()).state.phase,'lost')
  assert.ok(!skull.post&&skull.instances.length<=1)
  const fixture={state:{...newRun(),floor:2,rel:['echo','hunt']},started:true,config:{enabled:true,music:true},soft:false,fast:false}
  await ev('localStorage.setItem("BigWheel.Neon.3",'+JSON.stringify(JSON.stringify(fixture))+')')
  await page('Page.reload',{ignoreCache:true})
  for(let k=0;k<100;k++){
   await new Promise(r=>setTimeout(r,100))
   if(await ev('!!document.querySelector("[data-door=resume]")&&!!window.bench'))break
  }
  await ev('bench.settle()');await click('[data-door=resume]');await advance(200)
  await spin(0);assert.equal((await read()).state.bank,3000)
  await advance(2570);await advance(284,'live-chain')
  await advance(1230,'live-gather');await advance(240,'live-nova')
  assert.ok(records['live-nova'].instances.includes(18))
  await advance(1660,'live-count');await advance(3400)
  assert.equal((await read()).state.bank,3000)
  await spin(0);assert.equal((await read()).state.bank,4500)
  await advance(2600);await advance(750,'second-gold');await advance(4000)
  for(const [width,height,deviceScaleFactor] of [[390,844,1],[1280,720,1.5],[1920,1080,1]]){
   await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false})
   await ev('bench.settle()');await advance(200,'resize-'+width)
  }
  await ev('document.querySelector("#wheel canvas").getContext("webgl2").getExtension("WEBGL_lose_context").loseContext()')
  await ev('bench.settle()')
  const backup=await advance(200,'context-loss')
  assert.equal(backup.renderer,'blender')
 }
 assert.deepEqual(errors,[])
 console.log('Replay passed')
}finally{
 await writeFile(join(out,'steps.json'),JSON.stringify({records,errors},null,2))
 b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})
}
