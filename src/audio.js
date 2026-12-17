import boarding from '../art/boarding.mp3'
import tracks from '../art/boarding.json'
import shanty from '../art/blacktide-shanty.mp3'
import broadside from '../art/broadside.mp3'
import chimes from '../art/milestones.mp3'
import chimeMap from '../art/milestones.json'
import impacts from '../art/impact.mp3'
import impactMap from '../art/impact.json'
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
import matchCue from '../art/match.mp3'
import tape from '../art/cabinet-fx.mp3'
import score from '../art/neon-royale.mp3'
import cues from '../art/cues.json'
export function audio(){
 const config={enabled:true,music:true}
 let shipBus,audition
 let sea=false,version=0,players=[],voyageLoop,decode
 let opening,energy=0,stems=[],entered=false
 let ctx,fx,band,bed,master,zero=null,armed=false,loop,rollup,award,banks
 try{
  ctx=new AudioContext({latencyHint:'interactive'})
  master=ctx.createGain();fx=ctx.createGain();band=ctx.createGain()
  const safety=ctx.createDynamicsCompressor(),trim=ctx.createGain()
  safety.threshold.value=-9;safety.knee.value=5;safety.ratio.value=7;safety.attack.value=.001;safety.release.value=.115
  trim.gain.value=.86
  // Soften stacked coin and pin transients without filtering either soundtrack.
  const shelf=ctx.createBiquadFilter()
  shelf.type='highshelf';shelf.frequency.value=2150;shelf.gain.value=-3.8
  // The goal and diamond contacts bypass the duck, but still obey mute and compression.
  bed=ctx.createGain()
  fx.connect(shelf);shelf.connect(bed);band.connect(bed);bed.connect(master)
  master.connect(safety);safety.connect(trim);trim.connect(ctx.destination)
  decode=async uri=>{
   try{
    if(!uri.startsWith('data:'))return await ctx.decodeAudioData(await (await fetch(uri)).arrayBuffer())
    const str=atob(uri.split(',')[1]),arr=Uint8Array.from(str,c=>c.charCodeAt(0))
    return await ctx.decodeAudioData(arr.buffer)
   }catch{return null}
  }
  banks={impact:[decode(impacts),impactMap],cannon:[decode(broadside)],chimes:[decode(chimes),chimeMap],switch:[decode(press),pressMap],foil:[decode(foil),fold],ui:[decode(panel),buttons],meter:[decode(meterFile),offsets],chain:[decode(triggers),positions],deck:[decode(tape),cues],
   anthem:[decode(choir)],scratch:[decode(rewind)],match:[decode(matchCue)]}
  // Keep the decoded samples available synchronously. A long WebGL
  // submission must not postpone the strike until the next microtask.
  for(const entry of Object.values(banks))entry[0].then(buffer=>entry.decoded=buffer)
  loop=[score,reeds,brass,rush,halo].map(decode)
 }catch{ctx=null}
 function hold(g,t){
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t)
  else{const v=g.value;g.cancelScheduledValues(t);g.setValueAtTime(v,t)}
 }
 function music(level,time=.084){
  const g=band.gain,t=ctx.currentTime
  hold(g,t);g.setTargetAtTime(config.music?level:0,t,time)
 }
 function set(){
  if(!ctx)return
  master.gain.setTargetAtTime(config.enabled?.85:0,ctx.currentTime,.028)
  music(.47,.108)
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
  release(rollup,duration);rollup=null
  music(.47,.118)
 }
 function shot(bank,sample,at,gain,rate=1,pan=0,group){
  // The score changes from F minor to E Dorian on boarding.
  if(bank==='impact'&&sea)rate*=2**(-1/12)
  const entry=banks[bank]
  if(entry.decoded)return schedule(entry.decoded,entry[1],bank,sample,at,gain,rate,pan,group)
  entry[0].then(buffer=>schedule(buffer,entry[1],bank,sample,at,gain,rate,pan,group))
 }
 function schedule(buffer,index,bank,sample,at,gain,rate,pan,group){
   if(!buffer||group?.closed)return
   const [start,dur]=index?index[sample]:[0,buffer.duration]
   const when=Math.max(at,ctx.currentTime)
   // Keep the entire metal attack if decoding finished a few frames late.
   const attackFirst=bank==='chimes'||bank==='ship'||bank==='impact'
   if(bank==='ship'&&when-at>.5)return
   const skip=attackFirst&&(bank==='ship'||when-at<.35)?0:(when-at)*rate
   const length=(dur-skip)/rate
   if(length<.002)return
   const player=ctx.createBufferSource(),env=ctx.createGain()
   player.buffer=buffer;player.playbackRate.value=rate
   const {attack,fade}=envelope(length),end=when+length
   env.gain.setValueAtTime(0,when)
   env.gain.linearRampToValueAtTime(gain,when+attack)
   env.gain.setValueAtTime(gain,end-fade)
   env.gain.linearRampToValueAtTime(0,end)
   player.connect(env)
   const output=group?.bus??(bank==='chimes'||bank==='impact'?master:fx)
   if(pan||buffer.numberOfChannels===1){
    const st=ctx.createStereoPanner()
    st.pan.value=pan;env.connect(st);st.connect(output)
   }else env.connect(output)
   player.when=when
   if(group){group.nodes.add(player);player.onended=()=>group.nodes.delete(player)}
   player.start(when,start+skip,dur-skip)
 }
 function deck(...args){shot('deck',...args)}
 function duck(at,level,duration,recovery){
  const g=bed.gain
  hold(g,at)
  g.linearRampToValueAtTime(level,at+.006)
  g.setTargetAtTime(1,at+duration,recovery)
 }
 function diamond(index,at,group){
  shot('impact','diamond'+index,at,.62+.061*index,1,0,group)
 }
 function stopTest(){
  release(audition,.055);audition=null
 }
 function counter(plan,chain,show){
  release(rollup);release(award)
  const group=rollup=channel(),start=ctx.currentTime+.019
  for(const {bank,sample,at,gain,rate,pan} of payoutCues(plan,chain,show)){
   shot(bank,sample,start+at,gain,rate,pan,group)
  }
  const peak=start+chain.length,finish=peak+plan.end
  const bandGain=band.gain
  music(chain.length?.21:.27,.042)
  if(config.music){
   if(show.kind==='royal'&&show.choir)bandGain.setTargetAtTime(.066,peak,.038)
   bandGain.setTargetAtTime(.24,peak+plan.arrive,.116)
   bandGain.setTargetAtTime(.47,finish+.07,.159)
  }
  // Fade the last cash-drawer hit, voices and any room tails together.
  group.bus.gain.setTargetAtTime(0,finish+(plan.fast?.17:.31),plan.fast?.115:.17)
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
 function spin(times,d){
  release(award,.225)
  const t=ctx.currentTime+.012
  if(sea)aboard('hoist',.31,Math.max(1,1.03/d),-.18)
  deck('motor',t,sea?.24:.46,3.45/d);deck('launch',t+.044,.275,.97)
  if(d>2)deck('wind',t+.51,.29,1.08)
  const offset=Math.floor(Math.random()*10)
  times.forEach((s,j)=>{
   const v=s/d
   deck('pin'+((j*7+offset)%10),t+s,.39+.22*v,.82+.12*Math.sin(j*13.9)+.12*(1-v),.21*Math.sin(.56*j))
  })
  deck('pin8',t+d-.044,.63,.72);deck('slam',t+d-.038,.52,1.04)
 }
 let pressNumber=0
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
   shot('foil','rare',t+.103,.58,k,.1)
   shot('ui','collect',t+.244,.37,1.22*k,.26)
  },
  milestone({kind,repeat,excess=0},delay=0,floor=0,preview){
   if(!config.enabled)return
   const clear=kind==='clear',at=ctx.currentTime+delay+.004
   duck(at,clear?.24:repeat?.69:.45,clear?.168:repeat?.071:.139,.098)
   const bell=floor?'floor'+(floor+1):'clear'
   const sample=clear?bell:repeat?'lock':'over'
   const pitch=clear?(sea?.74+.033*floor:1):Math.min(1.09,.89+.04*Math.log2(1+excess/150))
   if(sea&&clear)aboard('watch',preview?.22:.44,pitch,0,delay,preview)
   shot('impact',clear?'clear':repeat?'key':'punch',at,clear?.99:repeat?.51:.83,1,0,preview)
   shot('chimes',sample,at,clear?(sea?.32:.48):repeat?.33:.4,pitch,0,preview)
   if(!clear&&!repeat&&excess>=500)shot('deck','rain',at+.26,.33,1.14)
  },
  lamp(index){
   if(!config.enabled)return
   const at=ctx.currentTime+.004
   duck(at,.53,.049,.044)
   diamond(index,at)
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
  switchDown(){shot('switch','push'+(pressNumber++%3),ctx.currentTime+.003,.94)},
  switchUp(){shot('switch','up',ctx.currentTime+.003,.243,1.13)},
  skull(fatal){
   const t=ctx.currentTime
   aboard(fatal?'wreck':'danger',fatal?.58:.41)
   shot('switch',fatal?'death':'escape',t+.005,.83)
   music(.105,.034)
   if(config.music)band.gain.setTargetAtTime(.47,t+(fatal?1.13:.44),.171)
  },
  spin,counter,cancelMeter,
  deal(plan){
   release(opening);release(rollup,.32)
   const group=opening=channel(),origin=ctx.currentTime+.033
   music(.252,.081)
   for(const cue of plan.cues){
    const {sample,at,gain,rate,pan}=cue
    shot('foil',sample,origin+at,gain*.83,rate,pan,group)
    if(sample==='gold')shot('impact','vault',origin+at,.92,1,0,group)
    if(sample==='epic'||sample==='rare')shot('impact','punch',origin+at,sample==='epic'?.61:.4,1,0,group)
    if(sample==='gold'&&config.music){
     band.gain.setTargetAtTime(.052,origin+at-.245*plan.scale,.054)
     band.gain.setTargetAtTime(.201,origin+at+.283,.115)
    }
   }
   if(config.music)band.gain.setTargetAtTime(.47,origin+plan.unlock,.298)
   return ()=>ctx.state==='running'?ctx.currentTime-origin:null
  },
  endDeal(){if(opening){release(opening,.435);opening=null;music(.47,.172)}},
  collect(grants=[]){
   release(award)
   const t=ctx.currentTime,group=award=channel()
   shot('impact','punch',t+.087,.58,1,0,group)
   deck('launch',t,.36,1.23,0,group);deck('small',t+.087,.51,1.03,0,group);deck('rain',t+.11,.24,1.17,0,group)
   for(const [j,g] of grants.entries())shot('chain',g.sample,t+g.at,.76,1+.11*j,0,group)
  },
  click(i=0){deck('pin'+(i%10),ctx.currentTime,.32,1.25);deck('chip',ctx.currentTime,.33,1.12+.05*i)},
  nudge(dir){
   const t=ctx.currentTime
   aboard('helm',.44,1+.07*dir,dir*.32)
   deck('pin0',t,.6,1,-.28*dir);deck('launch',t,.35,1.75)
   deck('pin7',t+.17,.78,.91+dir*.1,.36*dir)
  }
 }
 // Layer gains change independently of the payout duck. All players share one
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
  if(id==='bank'||id==='win')shot('impact',id==='win'?'vault':'punch',at,.78)
  if(id==='hearts'||id==='diamonds'||id==='spades')shot('impact','key',at,.28)
  shot('ui',id,at,volume,pitch*(.92+Math.random()*.038-.019),pan)
 }
 document.addEventListener('visibilitychange',()=>{
   if(!ctx||!armed)return
   if(document.hidden)ctx.suspend().catch(()=>{})
   else ctx.resume().catch(()=>{})
 })
 return {config,set,start,ui,level,voyage,stopTest,beat:()=>zero!==null&&config.enabled&&config.music?Math.max(0,(ctx.currentTime-zero)/(sea?60/128:.375)):null}
}
