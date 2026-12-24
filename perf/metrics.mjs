import {readFile,readdir,writeFile} from 'node:fs/promises'
import {gunzipSync} from 'node:zlib'
import {join} from 'node:path'
const round=n=>Number(n.toFixed(3))
export function stats(series){
 const values=series.filter(Number.isFinite).sort((a,b)=>a-b)
 const n=values.length
 if(!n)return {n:0}
 const q=p=>round(values[Math.ceil(p*n)-1])
 return {n,mean:round(values.reduce((a,b)=>a+b,0)/n),p50:q(.5),p95:q(.95),p99:q(.99),worst:q(1)}
}
export function identify(info){
 const {gpu,meta}=info,features=gpu.featureStatus||{}
 const name=meta.gl.find(g=>g.attributes?.powerPreference==='high-performance')?.renderer
 const driver=gpu.auxAttributes?.glRenderer||gpu.devices?.[0]?.deviceString||''
 const all=meta.gl.map(g=>g.renderer).concat(driver).join(' ')
 const software=all.match(/swiftshader|llvmpipe|softpipe|swrast|software rasterizer|microsoft basic render driver|warp\b|lavapipe/i)?.[0]
 const integrated=/(intel.*(?:HD Graphics|Iris|UHD|Xe Graphics|integrated|ADL GT|RPL GT)|AMD Radeon(?:\(TM\))? Graphics|Radeon (?:Vega|[678]\d0M)|Raphael|APU)/i
 const fallback=meta.renderer!=='three'||meta.gl.some(x=>x.lost)||meta.gl.length<5||!name
 const integratedActive=meta.gl.some(g=>integrated.test(g.renderer))
 const target=/RTX 4070\b/i
 const direct=meta.gl.every(g=>target.test(g.renderer))&&(!driver||target.test(driver))
 const classification=software?'software: '+software:fallback?'fallback':integratedActive?'integrated':direct?'RTX 4070':'other or unverified'
 const acceleration=Object.fromEntries(['2d_canvas','gpu_compositing','rasterization','webgl'].map(k=>[k,features[k]??'unknown']))
 return {name,driver,classification,fallback,acceleration,display:info.displays?JSON.parse(info.displays):null,
  viewport:meta.viewport,dpr:meta.dpr,hidden:meta.hidden,gl:meta.gl.map(g=>[g.size,g.attributes?.antialias,g.timer]),
  targetGPU:classification==='RTX 4070'&&!fallback&&!info.opt.software&&Object.values(acceleration).every(s=>s.startsWith('enabled'))}
}
export function frames(rows,hz){
 const dt=rows.map(r=>r.dt).filter(d=>Number.isFinite(d)&&d>0)
 const missed=hz=>dt.reduce((n,t)=>n+Math.max(0,Math.round(t*hz/1000)-1),0)
 return {frameMs:stats(dt),callbackMs:stats(rows.map(r=>r.js)),
  overBudget:dt.filter(x=>x>1000/180).length,estimatedMissed:hz?missed(hz):null,
  target180Missed:missed(180),webglElapsedMs:stats(rows.flatMap(r=>r.gpu.map(x=>x[1])))}
}
export function traceStats(data){
 const events=data.traceEvents||data,statsByName={},marks=[],dropped=[],intervals=[],presented=[],cpu={}
 for(const event of events){
  const {name,dur,ts}=event
  if(!name)continue
  if(name.startsWith('bw:'))marks.push([name,ts])
  if(name==='DroppedFrame')dropped.push(ts)
  if(name==='AnimationFrame::Presentation')presented.push(ts)
  if(name==='DisplayScheduler::BeginFrame'&&event.args?.args?.interval_us>0)intervals.push(event.args.args.interval_us/1000)
  if(dur==null||!(/^(DirectRenderer::DrawFrame|GpuChannel::ExecuteDeferredRequest|RasterTask|CompositeLayers|DrawFrame|Layerize|Paint|Layout|UpdateLayoutTree|PrePaint|FireAnimationFrame|MinorGC|MajorGC|GPUTask|GLES2::ReadPixels|WebGL|CommandBufferStub::OnAsyncFlush|SoftwareRenderer::DoDrawQuad|RunMicrotasks|V8\.GCScavenger|V8\.GCCompactor|Display::DrawAndSwap|SubmitCompositorFrame|CompositorFrameReporter|GpuCommandBufferStub::OnAsyncFlush|Decode Image|ImageDecodeTask)$/.test(name)))continue
  ;(statsByName[name]??=[]).push(dur/1000)
  if(event.tdur!=null)cpu[name]=(cpu[name]||0)+event.tdur/1000
 }
 presented.sort((a,b)=>a-b)
 const displayMs=stats(intervals)
 return {marks,droppedFrameEvents:dropped.length,displayMs,hz:displayMs.p50?round(1000/displayMs.p50):null,
  presentationMs:stats(presented.slice(1).map((v,i)=>(v-presented[i])/1000)),events:Object.fromEntries(Object.entries(statsByName).map(([k,a])=>[k,{...stats(a),threadCpuMs:cpu[k]==null?null:round(cpu[k]),sum:round(a.reduce((x,y)=>x+y,0))}]))}
}
// A first start makes every shader program, so its stalls say nothing about a change
export function alike(a,b){
 if(a.programs!==b.programs)throw Error('One run made its shader programs and the other had them, run both again')
}
export async function summary(folder,engine){
 const files=await readdir(folder)
 const read=async s=>JSON.parse(await readFile(join(folder,engine+'-'+s+'.json')))
 const info=await read('info')
 const warm=files.filter(f=>f.startsWith(engine+'-warm-')&&f.endsWith('.json')).length
 const runs=await Promise.all(Array.from({length:warm+1},(_,i)=>read(i?'warm-'+i:'cold')))
 // Context setup can finish after the initial metadata sample.
 const driver=identify({...info,meta:runs.at(-1).meta})
 let cadence=null
 const result={driver,cadenceHz:cadence,warmRepetitions:warm,traces:{}}
 for(const f of files.filter(f=>f.startsWith(engine+'-')&&f.endsWith('.trace.json.gz'))){
  result.traces[f]=traceStats(JSON.parse(gunzipSync(await readFile(join(folder,f)))))
 }
 cadence=result.cadenceHz=Object.values(result.traces).at(-1)?.hz??null
 result.issues=[]
 result.bundleHash=info.bundleHash
 result.programs=info.programs
 if(info.programs==='none')result.issues.push('This first start made every shader program')
 result.audioRunning=runs.every(r=>r.audio.length&&r.audio.every(a=>a.state==='running'))
 if(!result.audioRunning)result.issues.push('Check Web Audio state')
 if(!driver.targetGPU)result.issues.push('Target graphics path unverified')
 result.physicalPixels=driver.viewport.map(n=>Math.round(n*driver.dpr))
 if(driver.dpr!==1)result.issues.push('Non-unit DPR, check physical pixel count')
 if(driver.viewport.join('x')!=='3440x1440')result.issues.push('Different viewport')
 if(!cadence||Math.abs(cadence-180)>1)result.issues.push('180 Hz cadence unverified')
 if(runs.some(r=>r.meta.hidden))result.issues.push('Window hidden')
 if(runs.some(r=>r.traceLost))result.issues.push('Trace data loss')
 if(runs.some(r=>r.meta.gl.some(g=>g.attributes?.powerPreference==='high-performance'&&g.attributes.antialias===false)))result.issues.push('Verify context antialiasing against baseline')
 if(!runs.some(r=>r.rows.some(row=>row.gpu.length)))result.issues.push('GPU timers unavailable or not sampled')
 if(driver.display){
  const hz=driver.display.map(d=>d[1])
  if(!hz.some(h=>Math.abs(h-180)<1)||hz.filter(h=>Math.abs(h-60)<1).length<2)result.issues.push('Mixed-refresh monitor layout unverified')
 }
 if(warm<10)result.issues.push('Fewer than ten warm repetitions')
 if(runs.some(r=>!r.overlap))result.issues.push('Missed input windows (see overlap count)')
 if(runs.some(r=>r.meta.stems!==5||!r.audio.length||r.meta.gl.some(g=>g.lost)))result.issues.push('Incomplete media or context loss')
 for(const [group,items] of [['cold',runs.slice(0,1)],['warm',runs.slice(1)],['untracedWarm',runs.filter(x=>x.i&&!x.traced)]]){
  if(!items.length)continue
  // The menu is unmarked for a frame before each preview. Its timestamp
  // span is not a single frame and cannot be billed to Supernova or chain.
  const transitions=[]
  const rows=items.flatMap(x=>x.rows.map((r,i)=>{
   if((r.phase==='chain'||r.phase==='supernova')&&x.rows[i-1]?.phase!==r.phase){
    transitions.push(r.dt)
    return {...r,dt:null}
   }
   return r
  }))
  const audio=items.flatMap(x=>x.audio)
  const data=result[group]={...frames(rows,cadence),menuSpanMs:stats(transitions),phases:{},cycles:items.length,overlap:items.filter(i=>i.overlap).length,
   audioHandlers:stats(items.map(r=>r.after.AudioHandlers)),
   heapMB:stats(items.map(r=>r.after.JSHeapUsedSize/1048576)),domNodes:stats(items.map(r=>r.after.Nodes)),
   audio:{starts:audio.length,startCallMs:stats(audio.map(x=>x.ms)),leadMs:stats(audio.map(x=>x.lead)),late:audio.filter(x=>x.lead<0).length,noLead:audio.filter(x=>x.lead<=0).length,
    loopPlayers:items.map(x=>x.meta.stems)},
   handlerMs:stats(items.flatMap(x=>x.inputs.map(y=>y.handler))),nextCallbackMs:stats(items.flatMap(x=>x.inputs.map(y=>y.nextCallback))),
   engineMs:{},timersByContext:{},rssMiB:{}}
  data.byInput={}
  for(const name of ['ordinary','jackpot','overlap','supernova','chain']){
   const inputs=items.flatMap(r=>r.inputs.filter(x=>x.phase===name))
   data.byInput[name]={handlerMs:stats(inputs.map(x=>x.handler)),nextCallbackMs:stats(inputs.map(x=>x.nextCallback))}
  }
  for(const type of ['renderer','GPU','browser']){
   data.rssMiB[type]=stats(items.flatMap(r=>(r.processes||[]).filter(p=>p.type.toLowerCase()===type.toLowerCase()).map(p=>p.rssMiB)))
  }
  for(const k of ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','ThreadTime','ProcessTime'])
   data.engineMs[k]=stats(items.map(i=>(i.after[k]-i.before[k])*1000))
  for(const g of items.at(-1).meta.gl)data.timersByContext[g.id+' '+g.size.join('x')]=stats(rows.flatMap(r=>r.gpu.filter(x=>x[0]===g.id).map(x=>x[1])))
  for(const p of ['idle','ordinary','jackpot','supernova','chain','overlap','rollingPayout','goal','surplus','surge','payout']){
   const subset=rows.filter(r=>p==='goal'?r.award==='clear':p==='surplus'?r.award.startsWith('over'):p==='surge'?r.cut:p==='payout'?r.haul:p==='rollingPayout'?r.rolling&&r.haul:p===r.phase)
   data.phases[p]=frames(subset,cadence)
   const ids=new Set(subset.map(r=>r.n))
   data.phases[p].occurrences=items.filter(run=>run.rows.some(row=>ids.has(row.n))).length
  }
 }
 if(result.warm){
  for(const [key,p] of Object.entries(result.warm.phases)){
   if(!p.frameMs.n)result.issues.push('No full warm interval for '+key)
   if(p.occurrences<warm)result.issues.push(key+' sampled in '+p.occurrences+'/'+warm+' warm cycles')
  }
 }
 await writeFile(join(folder,engine+'-summary.json'),JSON.stringify(result,null,2))
 return result
}
