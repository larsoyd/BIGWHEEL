// Injected only into a disposable benchmark build, before the production bundle.
// Leave all clocks, render frequencies, quality switches and user profiles alone.
(()=>{
 const $=s=>document.querySelector(s),now=()=>performance.now()
 const raf=requestAnimationFrame.bind(window),frame=()=>new Promise(raf)
 const getRandom=crypto.getRandomValues.bind(crypto)
 let wedge=null,seed=773
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 crypto.getRandomValues=a=>{
  if(wedge===null||!(a instanceof Uint8Array)||a.length!==2)return getRandom(a)
  a[0]=wedge;a[1]=255;wedge=null;return a
 }
 const gls=[],audio=[],errors=[]
 let phase='',rows=[],previous,serial=0,cycle=-1,contexts=0,stems=0
 const prototypes=[HTMLCanvasElement.prototype]
 if(typeof OffscreenCanvas!=='undefined')prototypes.push(OffscreenCanvas.prototype)
 let measuring=null,current=null,active=null
 for(const proto of prototypes){
  const raw=proto.getContext
  proto.getContext=function(type,...args){
   const gl=raw.call(this,type,...args)
   if(type==='webgl2'&&gl&&!gls.some(o=>o.gl===gl)){
    const debug=gl.getExtension('WEBGL_debug_renderer_info')
    const info={id:contexts++,renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
     vendor:gl.getParameter(debug?.UNMASKED_VENDOR_WEBGL??gl.VENDOR),attributes:gl.getContextAttributes(),lost:false}
    info.disjoint=info.skipped=0
    const item={gl,info,ext:gl.getExtension('EXT_disjoint_timer_query_webgl2'),pending:[]}
    gls.push(item)
    // Count actual wheel submissions in both builds. No GPU reads or stalls.
    if(args[0]?.powerPreference==='high-performance'){
     for(const fn of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','blitFramebuffer']){
      const native=gl[fn]
      gl[fn]=function(...a){
       if(active&&gl.canvas.parentNode?.id==='wheel'){
        if(fn==='blitFramebuffer')active.resolves++
        else {active.draws++;if(fn.endsWith('Instanced'))active.instances.push(a.at(-1))}
       }
       return native.apply(this,a)
      }
     }
    }
    if(item.ext){
     // All production THREE passes auto-clear. Bound each timer to its own
     // context, ending on the next pass or transfer, not the entire frame.
     const clear=gl.clear
     gl.clear=function(mask){
      if(measuring){
       // A composer resolve and composite belong to the same wheel window.
       if(current===item&&gl.canvas.parentNode?.id==='wheel')return clear.call(this,mask)
       closeTimer()
       if(item.pending.length<12){
        current=item
        item.q=gl.createQuery();gl.beginQuery(item.ext.TIME_ELAPSED_EXT,item.q)
       }else info.skipped++
      }
      return clear.call(this,mask)
     }
    }
    this.addEventListener('webglcontextlost',()=>info.lost=true)
   }
   return gl
  }
 }
 function closeTimer(){
  if(!current)return
  const {gl,ext,pending,q}=current
  gl.endQuery(ext.TIME_ELAPSED_EXT)
  pending.push({q,row:measuring})
  current=null
 }
 // End before resolving a multisampled buffer into a WebGL copy or
 // bitmap. Leave ordinary 2D calls alone when timing is unavailable.
 function wrapTransfers(){
  const draw=CanvasRenderingContext2D.prototype.drawImage
  CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
   if(current?.gl.canvas===src)closeTimer()
   return draw.call(this,src,...args)
  }
  if(typeof OffscreenCanvas!=='undefined'){
   OffscreenCanvas.prototype.transferToImageBitmap=function(){
    if(current?.gl.canvas===this)closeTimer()
    return transferImage.call(this)
   }
  }
  return ()=>{
   CanvasRenderingContext2D.prototype.drawImage=draw
   if(typeof OffscreenCanvas!=='undefined')OffscreenCanvas.prototype.transferToImageBitmap=transferImage
  }
 }
 const transferImage=window.OffscreenCanvas?.prototype.transferToImageBitmap
 function begin(row){
  measuring=row
  for(const item of gls){
   const {gl,ext,pending}=item
   if(!ext||gl.isContextLost())continue
   const disjoint=gl.getParameter(ext.GPU_DISJOINT_EXT)
   if(disjoint)item.info.disjoint+=pending.length
   while(pending.length){
    const {q,row}=pending[0]
    if(!disjoint&&!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break
    if(!disjoint)row.gpu.push([item.info.id,gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6])
    gl.deleteQuery(q);pending.shift()
   }
  }
 }
 function end(){
  closeTimer()
  measuring=null
 }
 const nativeStart=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(at,...args){
  const lead=(at-this.context.currentTime)*1000,t=now()
  const ret=nativeStart.call(this,at,...args)
  if(this.loop)stems++
  audio.push({phase,cycle,at:t,lead,ms:now()-t,offset:args[0],rate:this.playbackRate.value,
   length:this.buffer?.length,loop:this.loop,state:this.context.state})
  return ret
 }
 addEventListener('error',e=>errors.push(String(e.message)))
 addEventListener('unhandledrejection',e=>errors.push(String(e.reason)))
 let gameFrame,inside=null
 const wrapped=new WeakMap()
 window.requestAnimationFrame=fn=>{
  // Identify the recurring game callback independently of minified function names.
  if(fn===inside&&!gameFrame)gameFrame=fn
  if(!wrapped.has(fn))wrapped.set(fn,ts=>{
   inside=fn
   if(fn!==gameFrame||!phase){try{return fn(ts)}finally{inside=null}}
   const row={n:serial++,phase,ts,dt:previous===null?null:ts-previous,gpu:[]}
   previous=ts
   active=row;row.draws=row.resolves=0;row.instances=[]
   if(window.bench.timers)begin(row)
   const t=now()
   try{fn(ts)}finally{
    row.js=now()-t;active=null;row.start=t;inside=null
    if(window.bench.timers)end()
    row.bank=$('#bank').textContent;row.score=$('#score').textContent
    row.haul=!$('#haul').hidden;row.cut=!$('#cut').hidden
    row.award=$('#award').hidden?'':$('#award').className
    row.filled=$('#track').classList.contains('filled')
    row.rolling=$('#spintext').textContent==='SPINNING'
    rows.push(row)
   }
  })
  return raf(wrapped.get(fn))
 }
 const click=s=>{
  const button=$(s)
  if(!button||button.disabled)throw Error('Control unavailable '+s+' '+phase)
  button.click()
 }
 function mark(s){
  if(phase)performance.mark('bw:'+cycle+':'+phase+':end')
  phase=s
  if(s)console.log('BW',cycle,phase,rows.length,Math.round(now()))
  if(s)performance.mark('bw:'+cycle+':'+s+':start')
 }
 const wait=async ready=>{
  const start=now()
  do{
   await frame()
   if(now()-start>30000)throw Error('Timeout '+phase+' '+errors.join(','))
  }while(!ready())
 }
 const idle=async ms=>{const t=now();await wait(()=>now()-t>=ms)}
 const done=()=>$('#haul').hidden&&!$('#spin').disabled
 const snap=()=>({
  viewport:[innerWidth,innerHeight],screen:[screen.width,screen.height],dpr:devicePixelRatio,
  enhancement:$('#wheel')?.dataset.enhancement,hidden:document.hidden,renderer:$('#wheel')?.dataset.renderer,
  gl:gls.map(({info,gl,ext})=>({...info,size:[gl.drawingBufferWidth,gl.drawingBufferHeight],timer:!!ext})),
  canvases:[...document.querySelectorAll('canvas')].map(c=>[c.id||c.parentNode.id,c.width,c.height]),
  errors,stems,settings:JSON.parse(localStorage.getItem('BigWheel.Neon.3')||'{}')
 })
 async function run(i){
  if(i){
   click('#settings');click('[data-action=restart]')
  }else click('[data-door=choose]')
  click('[data-door=start]')
  if($('#game').classList.contains('soft')){
   click('#settings');click('[data-action=effects]');click('[data-action=close]')
  }
  await frame()
  const inputs=[]
  const restore=window.bench.timers&&gls.some(g=>g.ext)?wrapTransfers():null
  rows=[];previous=null;cycle=i;seed=773
  audio.length=0
  const started=now()
  mark('idle');await idle(1100)
  function spin(id){
   const t=now()
   wedge=id;click('#spin')
   if(wedge!==null||!$('#spin').disabled)throw Error('Spin not accepted in '+phase)
   inputs.push({phase,t,handler:now()-t,first:rows.length})
  }
  mark('ordinary');spin(2);await wait(done)
  if($('#bank').textContent!=='100')throw Error('Expected 100 chips')
  mark('jackpot');spin(0)
  await wait(()=>!$('#spin').disabled)
  const overlap=!$('#haul').hidden
  mark('overlap');spin(2);await wait(done)
  if($('#bank').textContent!=='700')throw Error('Expected 700 chips, got '+$('#bank').textContent)
  for(const [name,id] of [['supernova','maxdemo'],['chain','chain']]){
   mark('');click('#settings')
   if($('[data-action=debug]'))click('[data-action=debug]')
   await frame()
   mark(name)
   const t=now()
   click('[data-action='+id+']')
   inputs.push({phase,t,handler:now()-t,first:rows.length})
   await wait(done)
   if($('#bank').textContent!=='700'||JSON.parse(localStorage.getItem('BigWheel.Neon.3')).state.bank!==700)throw Error(name+' modified balance')
  }
  mark('');restore?.();const meta=snap()
  for(const input of inputs)input.nextCallback=(rows[input.first]?.start??NaN)-input.t
  const {config,soft,fast,choir,state}=meta.settings
  if(!rows.length||meta.hidden||soft||fast||!choir||!config.enabled||!config.music||state.bank!==700||meta.errors.length)
   throw Error('Invalid run '+JSON.stringify(meta))
  const events=audio.splice(0)
  return {i,started,end:now(),rows,inputs,audio:events,overlap,meta}
 }
 window.bench={run,snap,timers:false}
})()
