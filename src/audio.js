import boarding from '../art/boarding.mp3'
import tracks from '../art/boarding.json'
import shanty from '../art/blacktide-shanty.mp3'
import broadside from '../art/broadside.mp3'
import chimes from '../art/milestones.mp3'
import chimeMap from '../art/milestones.json'
import impacts from '../art/impact.mp3'
import impactMap from '../art/impact.json'
import {tally,drawerTime,drawerSample,drawerGain} from './tally.js'
import {thresholds} from './milestones.js'
import press from '../art/press.mp3'
import pressMap from '../art/press.json'
import panel from '../art/feedback.mp3'
import buttons from '../art/feedback.json'
import reeds from '../art/reeds.mp3'
import halo from '../art/halo.mp3'
import foil from '../art/foil.mp3'
import fold from '../art/foil.json'
import brass from '../art/brass.mp3'
import rush from '../art/rush.mp3'
import {gains} from './energy.js'
import meterFile from '../art/counter.mp3'
import offsets from '../art/counter.json'
import triggers from '../art/chain.mp3'
import positions from '../art/chain.json'
import {payoutCues,envelope} from './payoutSound.js'
import choir from '../art/hallelujah.mp3'
import rewind from '../art/rewind.mp3'
import landing from '../art/landing.mp3'
import motionMap from '../art/landing.json'
import losses from '../art/loss.mp3'
import lossMap from '../art/loss.json'
import lift from '../art/lift.json'
import tape from '../art/cabinet-fx.mp3'
import score from '../art/neon-royale.mp3'
import cues from '../art/cues.json'
export function audio(){
 const config={enabled:true,music:true}
 const contacts=[.57,.73,.90,1.08]
 let shipBus,audition,throws=0,deposit=-Infinity,drawerDemo=0
 let sea=false,version=0,players=[],voyageLoop,decode
 let opening,energy=0,stems=[],entered=false
 let ctx,fx,band,master,zero=null,armed=false,loop,rollup,award,banks
 try{
  ctx=new AudioContext({latencyHint:'interactive'})
  master=ctx.createGain();fx=ctx.createGain();band=ctx.createGain()
  const safety=ctx.createDynamicsCompressor(),trim=ctx.createGain()
  safety.threshold.value=0;safety.knee.value=2;safety.ratio.value=6;safety.attack.value=.004;safety.release.value=.055
  trim.gain.value=.744
  // The score stays at a fixed level during play. No shared ducking bus.
  fx.connect(master);band.connect(master)
  master.connect(safety);safety.connect(trim);trim.connect(ctx.destination)
  decode=async uri=>{
   try{return await ctx.decodeAudioData(await (await fetch(uri)).arrayBuffer())}catch{return null}
  }
  banks={impact:[decode(impacts),impactMap],cannon:[decode(broadside)],chimes:[decode(chimes),chimeMap],switch:[decode(press),pressMap],foil:[decode(foil),fold],ui:[decode(panel),buttons],meter:[decode(meterFile),offsets],chain:[decode(triggers),positions],deck:[decode(tape),cues],
   anthem:[decode(choir)],scratch:[decode(rewind)],landing:[decode(landing),motionMap],loss:[decode(losses),lossMap]}
  // Keep the decoded samples available synchronously. A long WebGL
  // submission must not postpone the strike until the next microtask.
  for(const entry of Object.values(banks))entry[0].then(buffer=>entry.decoded=buffer)
  loop=[score,reeds,brass,rush,halo].map(decode)
 }catch{ctx=null}
 function hold(g,t){
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
  else{const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t)}
 }
 function set(){
  if(!ctx)return
  master.gain.setTargetAtTime(config.enabled?.85:0,ctx.currentTime,.028)
  band.gain.setTargetAtTime(config.music?.47:0,ctx.currentTime,.045)
 }
 function channel(output=fx){
  const bus=ctx.createGain();bus.connect(output)
  return {bus,nodes:new Set(),closed:false}
 }
 // Let started notes ring under the next action. Drop queued notes before they can fire.
 function release(group,duration=.29){
  if(!group||group.closed)return
  group.closed=true
  const t=ctx.currentTime,g=group.bus.gain
  hold(g,t);g.setTargetAtTime(0,t,duration/5.8)
  for(const node of group.nodes)node.stop(node.when>t?t:t+duration)
 }
 function cancelMeter(duration=.29){
  release(rollup,duration);rollup=null;deposit=-Infinity
 }
 function shot(bank,sample,at,gain,rate=1,pan=0,group){
  // Blacktide has its own bell tuning. The latch and drawer keep their speed.
  if(sea&&(bank==='impact'||bank==='landing'||bank==='foil')&&Object.hasOwn(banks[bank][1],'sea-'+sample))sample='sea-'+sample
  const entry=banks[bank]
  if(entry.decoded)return schedule(entry.decoded,entry[1],bank,sample,at,gain,rate,pan,group)
  entry[0].then(buffer=>schedule(buffer,entry[1],bank,sample,at,gain,rate,pan,group))
 }
 // Bound rapid pointer and button retriggers separately from pre-scheduled
 // spins and counters. Don't let repeated menu clicks steal the final deposit.
 let incidental=0
 const ended=()=>{incidental--}
 function schedule(buffer,index,bank,sample,at,gain,rate,pan,group){
   if(!buffer||group?.closed)return
   gain*=lift[bank]?.[sample]??1
   const limited=!group&&(bank==='ui'||bank==='switch'||bank==='foil')
   if(limited&&incidental>=10)return
   const [start,dur]=index?index[sample]:[0,buffer.duration]
   const when=Math.max(at,ctx.currentTime)
   // Keep the entire metal attack if decoding finished a few frames late.
   const attackFirst=bank==='chimes'||bank==='landing'||bank==='ship'||bank==='impact'||bank==='switch'||bank==='foil'||bank==='loss'||
    (bank==='meter'&&(sample===11||sample===12||(sample>=15&&sample<=21)))
   if(bank==='ship'&&when-at>.5)return
   const skip=attackFirst&&(bank==='ship'||when-at<.35)?0:(when-at)*rate
   const length=(dur-skip)/rate
   if(length<.002)return
   const player=ctx.createBufferSource(),env=ctx.createGain()
   player.buffer=buffer;player.playbackRate.value=rate
   const {attack,fade}=envelope(length),end=when+length
   env.gain.setValueAtTime(0,when)
   env.gain.linearRampToValueAtTime(gain,when+attack)
   if(bank==='chain'&&sample<46){
    // Keep the relic's identity on the initial contact. Leave the decay
    // to the moving latch rather than a sustained electronic glint.
    env.gain.setValueAtTime(gain,when+.18*length)
    env.gain.exponentialRampToValueAtTime(gain*.075,end-fade)
   }else env.gain.setValueAtTime(gain,end-fade)
   env.gain.linearRampToValueAtTime(0,end)
   player.connect(env)
   const output=group?.bus??(['chimes','impact','landing','loss'].includes(bank)?master:fx)
   if(pan||buffer.numberOfChannels===1){
    const st=ctx.createStereoPanner()
    st.pan.value=pan;env.connect(st);st.connect(output)
   }else env.connect(output)
   player.when=when
   if(group){group.nodes.add(player);player.onended=()=>group.nodes.delete(player)}
   if(limited){incidental++;player.onended=ended}
   player.start(when,start+skip,dur-skip)
 }
 function deck(...args){shot('deck',...args)}
 function diamond(index,at,group){
  shot('impact','diamond'+index,at,contacts[index],1,0,group)
  shot('landing','step'+index,at+.022,.156+.057*index,1,0,group)
 }
 function stopTest(){
  release(audition,.055);audition=null
 }
 function playCounter(group,start,plan,chain,show,variation){
  for(const {bank,sample,at,gain,rate,pan} of payoutCues(plan,chain,show,variation,sea)){
   shot(bank,sample,start+at,gain,rate,pan,group)
  }
 }
 function counter(plan,chain,show){
  release(rollup);release(award)
  const group=rollup=channel(master),start=ctx.currentTime+.019
  deposit=show.kind==='out'||plan.loss?-Infinity:start+chain.length+drawerTime(plan)
  playCounter(group,start,plan,chain,show,throws++)
  // The sprite owns its natural decay. A following payout can still release
  // the group, but spin-up alone never cuts off the falling coins.
  return ()=>ctx.state==='running'?ctx.currentTime-start:null
 }
 // Release the entire crew mix on returning to Neon Royale, even when a
 // delayed sample is decoding or a long shipwreck tail is still playing.
 function prepareShip(){
  if(banks.ship)return
  const entry=banks.ship=[decode(boarding),tracks]
  entry[0].then(buffer=>entry.decoded=buffer)
 }
 function aboard(id,gain,rate=1,pan=0,delay=0,preview){
  if(!sea||!ctx||!config.enabled||!Object.hasOwn(tracks,id))return
  prepareShip()
  const group=preview??(shipBus??=channel())
  shot('ship',id,ctx.currentTime+.008+delay,gain,rate,pan,group)
 }
 function brake(end,quick,rate,group){
  // Spring pressure before the pawl seats, regardless of the spin result.
  shot('landing','brake',end-.348,quick?.156:.23,1,0,group)
  shot('impact','stop',end-.038,.97,rate,0,group)
 }
 function spin(times,d){
  release(award,.225)
  const t=ctx.currentTime+.012
  if(sea)aboard('hoist',.31,Math.max(1,1.03/d),-.18)
  deck('motor',t,sea?.24:.37,3.45/d);deck('launch',t+.044,.164,.97)
  if(d>2)deck('wind',t+.51,.16,1.08)
  const offset=Math.floor(Math.random()*10)
  times.forEach((s,j)=>{
   const v=s/d
   deck('pin'+((j*7+offset)%10),t+s,.32+.18*v,.96+.043*Math.sin(j*13.9)+.043*(1-v),.21*Math.sin(.56*j))
  })
  brake(t+d,d<1,.992+.002*offset)
 }
 let pressNumber=0,landingDemo=0
 const events={
  aboard,
  cannon(volume=.63){
   if(!config.enabled)return
   aboard('broadside',volume*.93)
   shot('cannon',0,ctx.currentTime+.008,sea?volume*.58:volume,1,0,sea?shipBus:null)
  },
  windfall(kind){
   const t=ctx.currentTime+.006,k=kind==='spin'?1.12:kind==='nudge'?1:.94
   shot('impact','punch',t+.103,.42)
   shot('foil','flip',t,.44,1.52*k,-.22)
   shot('switch','up',t+.072,.41,1.23*k)
   shot('landing','step1',t+.103,.36)
   shot('foil','rare',t+.103,.19,k,.1)
   shot('deck','chip',t+.244,.31,1.015,.26)
  },
  milestone({kind,repeat,excess=0},delay=0,floor=0,preview){
   if(!config.enabled)return
   const clear=kind==='clear',at=ctx.currentTime+delay+.004
   const bell=floor?'floor'+(floor+1):'clear'
   const sample=clear?bell:repeat?'lock':'over'
   const pitch=clear?(sea?.74+.033*floor:1):Math.min(1.09,.89+.04*Math.log2(1+excess/150))
   if(sea&&clear)aboard('watch',preview?.22:.34,pitch,0,delay,preview)
   // When a mark coincides with the last tick, let the scheduled drawer
   // supply the mechanism. The floor's own bell still strikes on the mark.
   const shared=!preview&&Math.abs(at-deposit)<.155
   if(!shared)shot('impact',clear?'clear':repeat?'key':'punch',at,clear?1.04:repeat?.62:.78,1,0,preview)
   if(clear)shot('landing','big',at+.035,shared?.32:.44,1,0,preview)
   shot('chimes',sample,at,clear?(sea?.32:.42):repeat?.24:.32,pitch,0,preview)
   if(!clear&&!repeat&&excess>=500)shot('deck','rain',at+.26,.33,1.14)
  },
  lamp(index){
   if(!config.enabled)return
   const at=ctx.currentTime+.004
   diamond(index,at)
  },
  testStop(){
   if(!config.enabled)return
   stopTest()
   audition=channel(master)
   shot('impact','stop',ctx.currentTime+.008,.97,1,0,audition)
  },
  testLanding(match){
   if(!config.enabled)return
   stopTest()
   // Isolated auditions use the spin/payout offsets but never own the
   // live deposit clock, throw sequence, balance or milestone scheduler.
   audition=channel(master)
   const end=ctx.currentTime+.36
   brake(end+.012,false,1,audition)
   const show={kind:match?'match':'',big:match,match}
   playCounter(audition,end+.019,tally(match?300:75),{length:0,steps:[]},show,landingDemo++)
  },
  testDrawer(){
   if(!config.enabled)return
   stopTest()
   audition=channel(master)
   const rank=[0,3,5,7][drawerDemo%4]
   shot('meter',drawerSample(drawerDemo++,sea,rank),ctx.currentTime+.008,drawerGain(rank),1,0,audition)
  },
  testDiamonds(){
   if(!config.enabled)return
   stopTest()
   audition=channel(master)
   const start=ctx.currentTime+.035
   thresholds.forEach((_,i)=>diamond(i,start+i*(sea?60/128:.375),audition))
  },
  testBell(floor){
   stopTest()
   audition=channel(master)
   events.milestone({kind:'clear'},0,floor,audition)
  },
  accent(sample,gain=.44,rate=1,pan=0){
   if(config.enabled)shot('chimes',sample,ctx.currentTime+.005,gain*.76,rate*.92,pan)
  },
  switchDown(){shot('switch','push'+(pressNumber++%3),ctx.currentTime+.003,.88)},
  switchUp(){shot('switch','up',ctx.currentTime+.003,.47,1)},
  skull(fatal){
   const t=ctx.currentTime
   aboard(fatal?'wreck':'danger',fatal?.58:.41)
   shot('switch',fatal?'death':'escape',t+.005,.83)
  },
  spin,counter,cancelMeter,
  deal(plan){
   release(opening);release(rollup,.32)
   const group=opening=channel(master),origin=ctx.currentTime+.033
   let gold=0
   for(const cue of plan.cues){
    const {sample,at,gain,rate,pan}=cue
    const card=['common','rare','epic','gold'].indexOf(sample)
    const voice=card===3&&++gold>1?'gold'+gold:sample
    const level=card<0?.58:card===3?.8:1.05+.095*card
    shot('foil',voice,origin+at,gain*level,rate,pan,group)
    if(card!==-1)shot('landing',card===3?'vault':'step'+card,origin+at,card===3?.29:.23+.084*card,1,pan,group)
    if(sample==='gold')shot('impact','prize',origin+at,.92,1,0,group)
    if(sample==='epic'||sample==='rare')shot('impact','punch',origin+at,sample==='epic'?.61:.4,1,0,group)
   }
   return ()=>ctx.state==='running'?ctx.currentTime-origin:null
  },
  endDeal(){if(opening){release(opening,.435);opening=null}},
  collect(grants=[]){
   release(award)
   const t=ctx.currentTime,group=award=channel(master)
   shot('impact','punch',t+.087,.58,1,0,group)
   shot('landing','raise1',t+.087,.37,1,0,group)
   deck('launch',t,.16,1.23,0,group);deck('rain',t+.15,.23,1.03,0,group)
   for(const [j,g] of grants.entries())shot('chain',g.sample,t+g.at,.39,1+.045*j,0,group)
  },
  click(i=0){deck('pin'+(i%10),ctx.currentTime,.32,1.25);deck('chip',ctx.currentTime,.33,1.12+.05*i)},
  nudge(dir){
   const t=ctx.currentTime
   aboard('helm',.44,1+.07*dir,dir*.32)
   shot('switch','nudge',t,.8,1+.03*dir,.2*dir)
   deck('pin0',t,.42,1,-.28*dir);deck('launch',t,.35,1.75)
   deck('pin7',t+.17,.78,.91+dir*.1,.36*dir)
  }
 }
 // Only score progression changes the arrangement. All players share one
 // musical origin, even when their MP3 files finish decoding on separate beats.
 function level(next){
  if(next===energy)return
  energy=next
  if(!ctx||zero===null)return
  const t=ctx.currentTime,at=zero+Math.ceil((t-zero)/.09375)*.09375
  stems.forEach((g,i)=>{
   hold(g,t);g.setTargetAtTime(i<energy?gains[i]:0,Math.max(at,t),i<energy?.096:.26)
  })
 }
 function install(buffer,index){
  if(!buffer||zero===null)return
  const source=ctx.createBufferSource(),period=Math.min(sea?60:index?12:48,buffer.duration)
  // Remove only the tiny discontinuity at the loop point.
  const n=Math.round(period*buffer.sampleRate),k=Math.min(320,n>>1)
  for(let i=0;i<buffer.numberOfChannels;i++){
   const v=buffer.getChannelData(i),diff=v[0]-v[n-1]
   for(let q=0;q<k;q++)v[n-1-q]+=diff*(.5+.5*Math.cos(Math.PI*q/k))
  }
  source.buffer=buffer;source.loop=true;source.loopEnd=period
  const channel=ctx.createGain(),at=Math.max(zero,ctx.currentTime+.012)
  channel.gain.setValueAtTime(0,at)
  channel.gain.setTargetAtTime(index?(index<=energy?gains[index-1]:0):1,at,index?.08:.026)
  if(index)stems[index-1]=channel.gain
  source.connect(channel);channel.connect(band)
  players.push({source,gain:channel.gain})
  source.start(at,(at-zero)%period)
 }
 // Crossfade the whole orchestra at the crossing. A late decoder from
 // the previous stage cannot attach itself to the new musical clock.
 function scoreStage(){
  const id=++version,t=ctx.currentTime
  for(const {source,gain} of players){
   hold(gain,t);gain.setTargetAtTime(0,t,.12);source.stop(t+.72)
  }
  players=[];stems=[];zero=null
  const track=sea?(voyageLoop??=decode(shanty)):loop[0]
  track.then(buffer=>{
   if(id!==version)return
   zero=ctx.currentTime+.042
   install(buffer,0)
   if(!sea)loop.slice(1).forEach((mp3,j)=>mp3.then(buf=>{if(id===version)install(buf,j+1)}))
  })
 }
 // The sea has music of its own, which is long enough to hold up the step into the game
 function* prepare(){
  if(!ctx)return
  yield prepareShip
  yield ()=>voyageLoop??=decode(shanty)
 }
 function voyage(on){
  if(sea===on)return
  sea=on
  if(!ctx)return
  if(on)prepareShip()
  else{release(shipBus,.14);shipBus=null}
  if(armed)scoreStage()
 }
 function start(){
  if(!ctx)return
  if(ctx.state!=='running')ctx.resume().catch(()=>{})
  entered=true
  if(!armed){
   // Apply saved mute states before the first decoded source can play.
   master.gain.value=config.enabled?.85:0
   band.gain.value=config.music?.47:0
   armed=true
   scoreStage()
  }
  return events
 }
 let lastHover=-1,lastReject=-1
 function ui(id,volume=.42,pan=0,pitch=1,delay=0){
  if(!ctx||!buttons[id]||!config.enabled)return
  if(id==='hover'||id==='wheel'){
   if(!entered||ctx.state!=='running'||ctx.currentTime-lastHover<.065)return
   lastHover=ctx.currentTime
  }else if(id==='reject'){
   if(ctx.currentTime-lastReject<.156)return
   lastReject=ctx.currentTime;start()
  }else start()
  const at=ctx.currentTime+.006+delay
  if(id==='bank'||id==='win'||id==='goal'||id==='secure'||id==='collect'||id==='rare'||id==='epic'||id==='legend'){
   const large=id==='win'||id==='legend'
   if(Math.abs(at-deposit)>.16)shot('impact',large?'vault':id==='goal'||id==='collect'?'key':'punch',at,volume,1,pan)
   if(!large)return
   volume*=.35
  }
  if(id==='hearts'||id==='diamonds'||id==='spades')shot('impact','key',at,.28)
  shot('ui',id,at,volume,pitch*(.92+Math.random()*.038-.019),pan)
 }
 document.addEventListener('visibilitychange',()=>{
   if(!ctx||!armed)return
   if(document.hidden)ctx.suspend().catch(()=>{})
   else ctx.resume().catch(()=>{})
 })
 return {config,set,start,ui,level,voyage,prepare,stopTest,beat:()=>zero!==null&&config.enabled&&config.music?Math.max(0,(ctx.currentTime-zero)/(sea?60/128:.375)):null}
}
