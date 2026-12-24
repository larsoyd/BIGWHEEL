// Resolved against the checkout under test by capture.cjs. Replace the device,
// leaving the production decoding, event scheduling and output graph intact.
import {dealPlan,previewHand} from './src/deal.js'
import {audio} from './src/audio.js'
import {motion} from './src/motion.js'
import {tally,drawerTime} from './src/tally.js'
import {tier} from './src/surge.js'
import {chainPlan,example} from './src/chain.js'
import {announce,contacts,milestones,strike} from './src/milestones.js'
import {novaTime} from './src/awardCues.js'
import {goals} from './src/run.js'
import {charts} from './src/blacktide.js'

let pcm
window.readBlock=(start,n)=>{
 const count=Math.min(n,pcm.length-start),data=new Float32Array(count*2)
 for(let c=0;c<2;c++){
  const src=pcm.getChannelData(c)
  for(let i=0;i<count;i++)data[2*i+c]=src[start+i]
 }
 const bytes=new Uint8Array(data.buffer)
 let str=''
 for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(str)
}
window.captureMix=async (sea,music,floorIndex)=>{
 let seed=713
 Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 // Pre-roll lets the Web Audio dynamics meter settle before the first button.
 const pre=2,seconds=floorIndex<0?108:150,rate=44100,frames=rate*seconds
 const ctx=new OfflineAudioContext(2,frames+pre*rate,rate)
 // A UI sound may request device.resume() from inside a render quantum.
 // Finish dispatching every event in that quantum before the clock advances.
 const resume=ctx.resume.bind(ctx)
 ctx.resume=()=>Promise.resolve()
 const pending=[],decode=ctx.decodeAudioData.bind(ctx)
 ctx.decodeAudioData=data=>{
  const p=decode(data)
  pending.push(p)
  return p
 }
 const load=window.fetch
 let asked=0
 window.fetch=url=>{
  asked++
  return load(url)
 }
 // Read the actual gains between the base score's channel and safety.
 // Following connections catches a new shared attenuator anywhere on that path.
 const routes=new WeakMap(),connect=AudioNode.prototype.connect
 let track
 AudioNode.prototype.connect=function(destination,...args){
  routes.set(this,destination)
  if(this instanceof AudioBufferSourceNode&&this.loop&&!track)track=destination
  return connect.call(this,destination,...args)
 }
 let compressor
 const create=ctx.createDynamicsCompressor.bind(ctx)
 ctx.createDynamicsCompressor=()=>compressor=create()
 window.AudioContext=function(){return ctx}
 const bus=audio()
 bus.config.music=music
 if(forceMute)bus.config.enabled=false
 bus.voyage(sea)
 bus.level(floorIndex<0?3:Math.min(4,floorIndex))
 const fx=bus.start()
 // each file is fetched first and starts its decoder after that
 while(pending.length<asked)await new Promise(done=>setTimeout(done))
 await Promise.all(pending)
 await new Promise(done=>setTimeout(done))
 const queue=new Map(),scenes=[]
 function on(t,cb){
  const frame=Math.floor((t+pre)*rate/128)*128
  if(!queue.has(frame))queue.set(frame,[])
  queue.get(frame).push(cb)
 }
 function scene(name,start,length){
  const record={name,start,length,markers:{}}
  scenes.push(record)
  return record.markers
 }
 function spin(t,index=10){
  const p=motion(2,index,2,2.56)
  on(t-.09,()=>fx.switchDown())
  on(t,()=>{fx.switchUp();fx.spin(p.ticks,p.duration)})
  if(legacyLanding)on(t+p.duration,()=>{fx.accent('brake',.36,.96+.034*(index===0?3:(index-1)%3));bus.ui('land',.29)})
  return t+p.duration
 }
 if(floorIndex>=0){
  exerciseFloor(on,fx,sea,floorIndex,seconds,scenes)
 }else{
  const wheel=scene('wheel',0,4)
  wheel.push=.193
  wheel.stop=spin(.28)
  function pay(name,t,length,amount,{floor=false,overlap=false,choir=true,full=false}={}){
   const marks=scene(name,t,length),start=full?spin(t+.4,0):t+.18
   const r={i:amount>=500?0:4,points:amount,details:[]},plan=tally(amount),chain=chainPlan(r)
   const show={kind:tier(r,floor,false),big:floor||amount>=300,jackpot:r.i===0,choir,marked:floor}
   const origin=start+.019
   marks.reveal=origin-t
   marks.arrive=marks.reveal+plan.arrive
   marks.drawer=marks.reveal+drawerTime(plan)
   if(Number.isFinite(novaTime(plan)))marks.nova=marks.reveal+novaTime(plan)
   if(full)marks.stop=start-t
   on(start,()=>{
    if(full&&sea)fx.cannon(.47)
    fx.counter(plan,chain,show)
   })
   if(floor){
    const i=0,goal=sea?charts[i].goal:goals[i],old=goal-amount+(full?225:0)
    const a={marks:milestones(old,goal,plan)},lights=contacts(old,goal,plan)
    for(const tick of plan.ticks)on(origin+tick.at,()=>{
     strike(lights,tick.at,old+tick.value>=goal,index=>fx.lamp(index))
     announce(a,tick.at,ctx.currentTime,(cue,delay)=>fx.milestone(cue,delay,i))
    })
    marks.clear=marks.reveal+a.marks[0].at
   }
   if(overlap)marks.stop=spin(origin+plan.arrive+.12)-t
  }
  // Leave 1.5 seconds between exports for tails to die away.
  pay('chips25',5.5,3,25)
  pay('chips150',10,3,150)
  pay('jackpot500',14.5,4,500)
  pay('supernova3200',20,5,3200)
  const diamonds=scene('diamonds',26,3)
  for(let i=0;i<4;i++){
   const at=.24+i*.61
   diamonds['diamond'+i]=at
   on(26+at,()=>fx.lamp(i))
  }
  pay('floor',30.5,4.5,500,{floor:true})
  pay('overlap',36.5,5,150,{overlap:true})
  pay('no-choir',43,4,500,{choir:false})
  pay('spin-and-clear',47.5,7,sea?750:500,{floor:true,full:true})
  // Exercise the actual match, ordinary wedge and multi-relic paths too.
  // Starting at the switch captures deceleration and the transition into reveal.
  function landing(name,t,result,fast=false){
   const plan=tally(result.points,fast),chain=chainPlan(result,fast)
   const markers=scene(name,t,fast?4.25:chain.length?8.5:6)
   const start=fast?t+.32+1.19:spin(t+.32,result.i)
   if(fast){
    const p=motion(2,result.i,1,1.19)
    on(t+.23,()=>fx.switchDown())
    on(t+.32,()=>{fx.switchUp();fx.spin(p.ticks,p.duration)})
   }
   markers.stop=start-t
   markers.reveal=start-t+.019+chain.length
   markers.drawer=markers.reveal+drawerTime(plan)
   chain.steps.forEach((step,i)=>markers['link'+i]=start-t+.019+step.at+step.duration*.156)
   const kind=tier(result,false,false)
   on(start,()=>fx.counter(plan,chain,{kind,big:result.points>=300,jackpot:false,
    choir:true,match:!!(result.hit||result.flash),scratch:kind==='match'&&!!result.flash}))
  }
  landing('wedge',56,{i:3,points:75,details:[]})
  landing('suit',63,{i:8,points:300,hit:true,details:[]})
  landing('links',70,example())
  landing('fast',79,{i:2,points:100,details:[]},true)
  function pack(name,t,duration,hand,fast=false,soft=false){
   const marks=scene(name,t,duration)
   const cards=dealPlan(hand,fast,soft)
   for(const card of cards.cards)marks['card'+card.i]=.123+card.hit
   on(t+.09,()=>fx.deal(cards))
  }
  pack('pack',84,5,previewHand)
  pack('rare',90,4,['cherry','wild','elixir'])
  pack('fast-pack',95,6,['moon','scarab','oracle'],true,true)
  const controls=scene('controls',102,6)
  for(const [i,id] of ['press','hearts','bank','collect','win'].entries()){
   controls[id]=.22+i*.84
   on(102+controls[id],()=>bus.ui(id,.39))
  }
  controls.clear=4.59
  on(102+controls.clear,()=>fx.milestone({kind:'clear'},0,4))

 }
 // Read the live compressor at 20 ms intervals without inserting any nodes.
 let reduction=0,reductionTrace=[],musicMin=Infinity,musicMax=-Infinity
 for(let t=.01;t<seconds;t+=.02)on(t,()=>{
  reductionTrace.push([ctx.currentTime-pre,compressor?.reduction??0])
  reduction=Math.min(reduction,compressor?.reduction??0)
  let gain=1
  if(!track)throw Error('The score did not start')
  for(let node=routes.get(track);node!==(compressor??ctx.destination);node=routes.get(node)){
   if(!node)throw Error('Score routing is incomplete')
   if(node instanceof GainNode)gain*=node.gain.value
  }
  musicMin=Math.min(musicMin,gain)
  musicMax=Math.max(musicMax,gain)
 })
 const pauses=[...queue].sort(([a],[b])=>a-b).map(([frame,actions])=>
  ctx.suspend((frame+.5)/rate).then(async()=>{
   for(const f of actions)f()
   await resume()
  }))
 // an event that fails ends the capture, or the render would wait for it forever
 const [mix]=await Promise.all([ctx.startRendering(),...pauses])
 pcm={length:frames,getChannelData:c=>mix.getChannelData(c).subarray(pre*rate)}
 AudioNode.prototype.connect=connect
 return {scenes,rate,frames,reduction,reductionTrace,musicMin,musicMax,decoded:pending.length}
}

// 12 x 150 s. Deliberately exercise overlap, score layers and every floor
// rather than inferring long-term levels from isolated, gain-matched clips.
function exerciseFloor(on,fx,sea,floor,seconds,scenes){
 const goal=sea?charts[floor].goal:goals[floor]
 let t=.35,prior=2,balance=0
 const awards=[25,100,150,50,500,75,150,25,900,125,50,3200,100,75,300,150]
 for(let j=0;t<seconds-6;j++){
  const amount=awards[(j+floor)%awards.length],fast=j%4===1,soft=j%9===8
  const result=amount===900?example():{points:amount,i:amount>=500?0:1+j%15,details:[]}
  const plan=tally(amount,fast,soft),chain=chainPlan(result,fast)
  const p=motion(prior,result.i,soft?0:fast?1:2,soft?.61:fast?1.19:2.56)
  const start=t+p.duration,origin=start+.019+chain.length
  const old=balance,full=old+amount>=goal
  const a={marks:milestones(old,goal,plan)},lights=contacts(old,goal,plan)
  const show={kind:tier(result,full,false),big:full||amount>=300,jackpot:result.i===0,
   choir:j%3!==0,marked:!!(a.marks.length||lights.length)}
  on(t-.09,()=>fx.switchDown())
  on(t,()=>{fx.switchUp();fx.spin(p.ticks,p.duration)})
  on(start,()=>{
   if(sea&&result.i===0)fx.cannon(.47)
   fx.counter(plan,chain,show)
  })
  for(const tick of plan.ticks)on(origin+tick.at,()=>{
   strike(lights,tick.at,old+tick.value>=goal,index=>fx.lamp(index))
   announce(a,tick.at,origin+tick.at,(cue,delay)=>fx.milestone(cue,delay,floor))
  })
  scenes.push({start:t,amount,fast,soft,full})
  prior=result.i
  balance=full?0:old+amount
  const overlap=!full&&j%4===2&&(j+1)%9!==8
  t=origin+(overlap?plan.arrive+.16:plan.end+(full?1.35:.69))
 }
}
