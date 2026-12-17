// Fixed simulation diagnostic. CPU submission time includes any driver
// backpressure. No cadence or GPU claims. All pixel reads follow the sampling.
import {launch} from './transport.mjs'
import {stats} from './metrics.mjs'
import {copyFile,cp,mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {loadImage,createCanvas} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
const [variants,dest]=process.argv.slice(2)
await mkdir(dest,{recursive:true})
const results={},frames={}
async function capture(name){
 const tmp=await mkdtemp(join(tmpdir(),'bw-inspect-')),site=join(tmp,'content')
 let b
 try{
  await cp(join(variants,name),site,{recursive:true})
  await copyFile('perf/freeze.js',site+'/freeze.js')
  await writeFile(site+'/index.html',(await readFile(site+'/index.html','utf8')).replace('<head>','<head><script src="./freeze.js"></script>'))
  b=await launch('chromium',tmp,site,{width:640,height:480,software:process.argv.includes('--software')})
  const errors=[]
  b.events.set('Runtime.exceptionThrown',p=>errors.push(p.exceptionDetails.text))
  b.events.set('Runtime.consoleAPICalled',p=>{if(p.type==='error')errors.push(p.args[0].value)})
  await b.page('Runtime.enable')
  await b.evaluate('bench.start()')
  const r=await b.evaluate(`(async()=>{
   const {draw,renderer,scene,extra}=lab,canvas=renderer.domElement,gl=renderer.getContext()
   const xy={x:0,y:0},hazards=[13],record=renderer.render.bind(renderer)
   let base=0,post=0,updates=0,cues=0,t=4
   renderer.render=(s,c)=>{if(s===scene)base++;else post++;record(s,c)}
   if(extra){
    const batch=extra.particles.batch,update=batch.update.bind(batch)
    batch.update=d=>{updates++;update(d)}
   }
   const render=(time,win=0,beat=0,style=-1,a=1.2)=>draw(time,a,0,0,0,win,beat,xy,hazards,style,0)
   const step=()=>extra?.sim.steps||0
   const memory=()=>({...renderer.info.memory,programs:renderer.info.programs.length,heap:performance.memory?.usedJSHeapSize})
   const rest=()=>{
    const t0=t,b=base,p=post,u=updates,s=step()
    for(let f=0;f<360;f++){
     const a=f/180
     render(t0+a,0,Math.exp(-9*(a%(60/128)))+.004*Math.sin(f*7.3))
    }
    t+=2
    return {base:base-b,post:post-p,updates:updates-u,steps:step()-s}
   }
   render(t)
   const stats={size:canvas.width,gl:gl.getParameter(gl.VERSION),times:[],steps:[],counts:[],post:0}
   if(${name==='full'}){stats.before=rest();t=4}
   const timer=Performance.prototype.now.bind(performance)
   let randomCalls=0
   const rand=Math.random
   Math.random=()=>{randomCalls++;return rand()}
   const b0=base,p0=post
   draw.cue('gold',0,500)
   for(let i=0;i<40;i++){
    const s=step(),a=timer()
    render(t+=1/60,.9)
    stats.times.push(timer()-a);stats.steps.push(step()-s)
    stats.counts.push([extra?.particles.count||0,extra?.sim.count||0])
   }
   stats.base=base-b0;stats.post=post-p0
   draw.reset()
   render(t+=.1);draw.cue('gold',0,500)
   render(t+=.05,1)
   const pixels=canvas.toDataURL()
   stats.randomCalls=randomCalls
   Math.random=rand
   const contact=[]
   stats.frameError=gl.getError()
   stats.autoClear=renderer.autoClear;stats.defaultTarget=!renderer.getRenderTarget()
   stats.scissor=renderer.getScissorTest()
   stats.viewport=Array.from(gl.getParameter(gl.VIEWPORT))
   if(${name==='full'}){
    const q=extra.particles,batch=q.batch
    // Launch ONLY physical chips, without any presentation cue. The first
    // emitted sprites must be a result of Matter's collisionStart listener.
    draw.reset();render(t+=.1);extra.sim.launch(14,8500)
    for(let f=1;f<=55;f++){
     render(t+=1/60)
     if(q.count){
      stats.collision={frame:f,sprites:q.count}
      contact.push(canvas.toDataURL())
      batch.visible=false
      record(scene,lab.camera)
      contact.push(canvas.toDataURL())
      break
     }
    }
    stats.cases=[]
    for(let i=0;i<100;i++){
     draw.reset()
     draw.cue(i%2?'nova':'gold',0,i%2?3200:500)
     render(t+=.06,1)
     for(let j=0;j<35;j++)extra.tick(t+=.06,1.2,0,-1,0)
     render(t+=.06)
     if(extra.sim.count||q.count||extra.sim.engine.pairs.list.length||batch.systemToBatchIndex.size!==2)throw Error('Leak at cycle '+i)
     if(i===1||i===24||i===49||i===74||i===99)stats.cases.push({...memory(),cycle:i+1,listeners:extra.sim.engine.events.collisionStart.length,systems:batch.systemToBatchIndex.size})
    }
    stats.stepsTotal=step()
    stats.after=rest()
    draw.reset()
    for(let i=0;i<3;i++)render(t+=.025,0,0,1,i*.12)
    stats.trailIndices=batch.batches[1].geometry.drawRange.count
    draw.reset();render(t+=.05)
    const a0=base
    render(t+.0009,0,.95)
    stats.kick=base-a0
    const a1=base
    draw(t+.001,1.2,0,0,0,0,.95,xy,[13,5],-1,0)
    stats.hazard=base-a1
    const a2=base
    for(let i=1;i<=30;i++)render(t+.003*i,0,.95,0,1.2+.01*i)
    stats.moving=base-a2
   }
   return {pixels,stats,contact}
  })()`)
  assert.deepEqual(errors,[])
  results[name]=r.stats;results[name].callbackMs=stats(r.stats.times)
  frames[name]=Buffer.from(r.pixels.split(',')[1],'base64')
  await writeFile(join(dest,name+'.png'),frames[name])
  if(name==='full'){
   assert.equal(r.contact.length,2)
   const ctx=createCanvas(r.stats.size,r.stats.size).getContext('2d')
   let a
   for(const [i,url] of r.contact.entries()){
    const png=Buffer.from(url.split(',')[1],'base64')
    await writeFile(join(dest,i?'no-glint.png':'collision.png'),png)
    ctx.clearRect(0,0,r.stats.size,r.stats.size);ctx.drawImage(await loadImage(png),0,0)
    const out=ctx.getImageData(0,0,r.stats.size,r.stats.size).data
    if(!i)a=out
    else{
     let lit=0
     for(let p=0;p<a.length;p+=4)if(a[p]+a[p+1]+a[p+2]>out[p]+out[p+1]+out[p+2])lit++
     r.stats.collision.brighterPixels=lit
    }
   }
  }
  console.log(name,results[name].callbackMs,'base',r.stats.base,'post',r.stats.post,r.stats.after||'')
  assert.equal(r.stats.base,40)
  assert.ok(r.stats.autoClear&&r.stats.defaultTarget&&!r.stats.scissor&&!r.stats.frameError)
  assert.deepEqual(r.stats.viewport,[0,0,r.stats.size,r.stats.size])
 }finally{b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})}
}
for(const name of ['original','neutral','quarks','matter','post','full'])await capture(name)
const diff={},size=results.full.size
let reference
for(const [name,bytes] of Object.entries(frames)){
 const ctx=createCanvas(size,size).getContext('2d')
 ctx.drawImage(await loadImage(bytes),0,0)
 const pixels=ctx.getImageData(0,0,size,size).data
 if(!reference)reference=pixels
 let changed=0,alpha=0,max=0
 for(let i=0;i<pixels.length;i+=4){
  const d=Math.max(...[0,1,2].map(k=>Math.abs(pixels[i+k]-reference[i+k])))
  if(d)changed++
  if(pixels[i+3]!==reference[i+3])alpha++
  max=Math.max(max,d)
 }
 diff[name]={changed,alpha,max}
}
console.log(diff)
await writeFile(join(dest,'audit.json'),JSON.stringify({results,diff},null,1))
assert.ok(results.full.collision.brighterPixels>0)
assert.equal(results.full.randomCalls,results.original.randomCalls)
assert.equal(diff.neutral.changed,0);assert.equal(diff.neutral.alpha,0)
for(const k of ['quarks','matter','post','full'])assert.ok(diff[k].changed>0)
for(const s of [results.full.before,results.full.after]){
 assert.ok(s.base>=60&&s.base<=120)
 assert.equal(s.updates+s.post+s.steps,0)
}
const {cases,trailIndices,kick,hazard,moving}=results.full
for(const resource of ['textures','geometries','programs','listeners','systems'])assert.ok(cases.every(d=>d[resource]===cases[0][resource]),resource)
assert.ok(trailIndices>0&&kick===1&&hazard===1&&moving===30)
console.log('Integrated pace, exact neutral image, contributions, renderer state and 100 cleanup cycles passed.')
