// One hand-turned clock for scripts, timers, sound and style sheets. No timing tool loads it
(()=>{
 const raf=requestAnimationFrame.bind(window),real=performance.now.bind(performance),later=setTimeout.bind(window)
 let t=real(),held=false,queue=[],serial=1e6
 const timers=new Map(),born=new WeakMap(),numbers=new Map
 performance.now=()=>held?t:real()
 window.requestAnimationFrame=run=>{queue.push([++serial,run]);return serial}
 window.cancelAnimationFrame=id=>{queue=queue.filter(([own])=>own!==id)}
 window.setTimeout=(run,delay=0,...words)=>{timers.set(++serial,{at:performance.now()+(+delay||0),run:()=>typeof run==='function'&&run(...words)});return serial}
 window.clearTimeout=id=>timers.delete(id)
 const soundFrom=t
 Object.defineProperty(BaseAudioContext.prototype,'currentTime',{get:()=>(performance.now()-soundFrom)/1000})
 const cues=[],start=AudioBufferSourceNode.prototype.start
 AudioBufferSourceNode.prototype.start=function(at=0,...more){
  if(!this.loop)cues.push({at:soundFrom+1000*at,length:this.buffer?.length??0,told:performance.now(),part:more.join()})
  return start.call(this,at,...more)
 }
 function turn(){
  for(const [id,timer] of [...timers].sort((a,b)=>a[1].at-b[1].at))if(timer.at<=performance.now()&&timers.delete(id))timer.run()
  const list=queue;queue=[]
  for(const [,run] of list)run(performance.now())
 }
 // Movements of the style sheets start in the frame that asks for them
 function sheets(){
  for(const a of document.getAnimations()){
   if(!born.has(a)){born.set(a,t-(+a.currentTime||0));a.pause()}
   const age=t-born.get(a),end=a.effect?.getComputedTiming().endTime??Infinity
   if(age>=end){a.finish();continue}
   a.currentTime=age
  }
 }
 const scenes=[]
 for(const kind of [HTMLCanvasElement,OffscreenCanvas]){
  const get=kind.prototype.getContext
  kind.prototype.getContext=function(name,...more){const c=get.call(this,name,...more);if(c&&name.startsWith('webgl')&&!scenes.includes(c))scenes.push(c);return c}
 }
 const breathe=()=>new Promise(done=>{const {port1,port2}=new MessageChannel;port1.onmessage=()=>done();port2.postMessage(0)})
 ;(function pump(){if(!held){turn();raf(pump)}})()
 function shown(node){
  const box=node.getBoundingClientRect(),layers=[]
  let seen=1
  if(!box.width)return
  for(let own=node;own?.nodeType===1;own=own.parentElement){
   const style=getComputedStyle(own)
   if(style.display==='none'||own===node&&style.visibility==='hidden')seen=0
   seen*=+style.opacity
   if(style.zIndex!=='auto')layers.push(style.zIndex)
  }
  return {x:box.x+box.width/2,y:box.y+box.height/2,w:box.width,h:box.height,seen:+seen.toFixed(4),layer:layers.reverse().join('/')}
 }
 window.bench={}
 window.lab={
  cues,scenes,
  hold(){t=real();held=true;sheets()},
  get at(){return t},
  // time goes by without a frame, as in a page that nobody sees
  sleep(ms){t+=ms},
  async step(ms){t+=ms;turn();await breathe();sheets();await breathe()},
  // where everything on the list is, by the name that stays with it
  look(list){
   const all={}
   for(const [name,where,key] of list)for(const node of document.querySelectorAll(where)){
    // what has no name of its own is known by its node
    if(!key&&!numbers.has(node))numbers.set(node,[...numbers.values()].filter(own=>own.startsWith(name+':')).length)
    const own=key?key.split(' ').reduce((n,k)=>k.startsWith('.')?n?.querySelector(k):n?.closest('[data-'+k+']')?.dataset[k],node):numbers.get(node)
    if(!key)numbers.set(node,own.length?own:name+':'+own)
    const id=key?name+':'+own:numbers.get(node),is=shown(node)
    if(is)all[id]??=is
   }
   const blank=[...document.querySelectorAll('canvas[data-model]')].filter(node=>node.lastPaint===undefined&&shown(node)?.seen>.03).length
   return {t,wide:innerWidth,high:innerHeight,blank,all}
  },
  drawn:()=>new Promise(done=>raf(()=>raf(done)))
 }
})()
