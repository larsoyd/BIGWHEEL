import {summary} from './metrics.mjs'
import {createHash} from 'node:crypto'
import {cpus,platform,arch} from 'node:os'
import {mkdtemp,readFile,writeFile,rm,cp,mkdir,copyFile,readdir} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import {execFileSync} from 'node:child_process'
import {parseArgs} from 'node:util'
import {gzipSync} from 'node:zlib'
import {launch} from './transport.mjs'
const arg=type=>({type})
const {values:v}=parseArgs({options:{
 engine:arg('string'),software:arg('boolean'),out:arg('string'),build:arg('string'),
 warm:arg('string'),size:arg('string'),trace:arg('string'),timers:arg('boolean')
}})
const [width,height]=(v.size||'3440x1440').split('x').map(Number)
const opt={width,height,software:!!v.software}
if(!['none','sample','all',undefined].includes(v.trace))throw Error('Use --trace=none, sample or all')
const output=path.resolve(v.out||'perf-results/'+Date.now())
const warm=Number(v.warm??10)
if(!Number.isInteger(warm)||warm<0||![width,height].every(x=>Number.isInteger(x)&&x>=360&&x<=16384))throw Error('Invalid dimensions or repetitions')
await mkdir(output,{recursive:true})
const json=async(name,x)=>writeFile(path.join(output,name+'.json'),JSON.stringify(x,null,1))
// Snapshot after the measured region. Never force GC or query the renderer
// for memory from the game's animation callback.
async function processStats(call){
 const {processInfo}=await call('SystemInfo.getProcessInfo')
 return Promise.all(processInfo.map(async ({id,type,cpuTime})=>{
  const result={id,type,cpuTime}
  if(platform()==='linux'){
   try{
    const status=await readFile('/proc/'+id+'/status','utf8')
    for(const [k,label] of [['VmRSS','rssMiB'],['VmHWM','peakMiB']]){
     const line=status.split('\n').find(s=>s.startsWith(k+':'))
     if(line)result[label]=Number(line.split(/\s+/)[1])/1024
    }
   }catch{/* The process may already be gone, or /proc access restricted. */}
  }
  return result
 }))
}
async function trace(browser,name){
 const {call,events}=browser
 await call('Tracing.start',{traceConfig:{
  includedCategories:['devtools.timeline','blink.user_timing','v8','gpu','cc','viz','disabled-by-default-devtools.timeline.frame'],
  traceBufferSizeInKb:131072
 },transferMode:'ReturnAsStream'})
 return async()=>{
  const ready=new Promise(r=>events.set('Tracing.tracingComplete',r))
  await call('Tracing.end')
  const {stream,dataLossOccurred}=await ready
  let chunks=[]
  while(true){
   const {eof,base64Encoded,data}=await call('IO.read',{handle:stream,size:1048576})
   chunks.push(Buffer.from(data,base64Encoded?'base64':'utf8'))
   if(eof)break
  }
  await call('IO.close',{handle:stream})
  await writeFile(path.join(output,name+'.trace.json.gz'),gzipSync(Buffer.concat(chunks),{level:2}))
  if(dataLossOccurred)console.warn('Trace buffer overflow',name)
  return !!dataLossOccurred
 }
}
for(const engine of (v.engine||'chromium,electron').split(',')){
 if(!['chromium','electron'].includes(engine))throw Error('Unknown engine')
 if((await readdir(output)).some(f=>f.startsWith(engine+'-')))throw Error('Use an empty output folder per build and engine')
 const tmp=await mkdtemp(path.join(tmpdir(),'bw-perf-'))
 const content=path.join(tmp,'content')
 let b
 try{
  if(v.build)await cp(path.resolve(v.build),content,{recursive:true})
  else execFileSync(process.execPath,['build.mjs',content,'--site'])
  await copyFile('perf/probe.js',path.join(content,'probe.js'))
  const index=path.join(content,'index.html')
  await writeFile(index,(await readFile(index,'utf8')).replace('<head>','<head><script src="./probe.js"></script>'))
  b=await launch(engine,tmp,content,opt)
  const {call,page,evaluate}=b
  console.log('Connected',engine)
  b.events.set('Runtime.consoleAPICalled',p=>{if(p.args[0]?.value==='BW')console.log(...p.args.map(x=>x.value))})
  b.events.set('Runtime.exceptionThrown',p=>console.error(p.exceptionDetails.exception?.description||p.exceptionDetails.text))
  await page('Runtime.enable')
  const gpu=(await call('SystemInfo.getInfo')).gpu
  const meta=await evaluate('bench.snap()')
  console.log(engine,meta.viewport,meta.renderer,meta.gl.map(g=>g.renderer),gpu.featureStatus?.rasterization)
  const bundleHash=createHash('sha256').update(await readFile(path.join(content,'game.js'))).digest('hex')
  await json(engine+'-info',{engine,opt,gpu,meta,displays:b.displays(),version:await call('Browser.getVersion'),
   bundleHash,host:[platform(),arch(),cpus()[0]?.model],timerMode:v.timers?'all':v.software?'off':'traced'})
  await page('Performance.enable')
  for(let i=0;i<=warm;i++){
   const name=engine+'-'+(i?'warm-'+i:'cold')
   const traced=v.trace==='all'||(v.trace!=='none'&&i<2)
   const save=traced?await trace(b,name):null
   const metrics=async()=>Object.fromEntries((await page('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]))
   const before=await metrics()
   const row=await evaluate('bench.timers='+(!!v.timers||(!opt.software&&traced))+';bench.run('+i+')')
   const after=await metrics()
   const traceLost=save?await save():false
   const processes=await processStats(call).catch(()=>[])
   await json(name,{...row,before,after,traced,traceLost,processes})
   console.log(name,row.rows.length,'frames',Math.round(row.end-row.started)+'ms',row.overlap?'overlap OK':'missed overlap',row.audio.length,'audio starts')
  }
 }finally{b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})}
 const report=await summary(output,engine)
 console.log(output,report.driver.classification,report.cadenceHz,'Hz')
 console.log(report.driver.acceleration,report.driver.viewport,'DPR',report.driver.dpr)
 console.log('Cold',report.cold.frameMs,'Warm',report.warm?.frameMs)
 if(report.issues.length)console.warn(report.issues.join(' / '))
}
