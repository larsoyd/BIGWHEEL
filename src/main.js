import {crossTide} from './crossing.js'
import {atSea,chartOf,charts,crossing,finalFloor,seaPack,marksAtSea,markAt} from './blacktide.js'
import {badgeFor} from './seaDial.js'
import {collection,faces} from './run.js'
import {treasureBase} from './chain.js'
import {front,picker} from './lobby.js'
import {isActive,startRun,practiceRun} from './session.js'
import {inscription,fitLabels} from './lettering.js'
import {artifactCase,inspectArtifact} from './artifacts.js'
import {surprise} from './windfall.js'
import {awardDisplay} from './award.js'
import {cabinet} from './cabinet.js'
import {goalMeter} from './meter.js'
import {milestones,announce,contacts,strike} from './milestones.js'
import {skullIcon} from './skull.js'
import {skulls,threshold,threatened} from './run.js'
import {plunger} from './plunger.js'
import {waterfront} from './coast.js'
import {openPack} from './pack.js'
import {previewHand} from './deal.js'
import {tiers,rarity,guarantee,secured,cashOut} from './run.js'
import {energy,accents} from './energy.js'
import {grades,reactions} from './response.js'
import {logo} from './logo.js'
import {showtime} from './show.js'
import {tier} from './surge.js'
import {tally,readout} from './tally.js'
import {styles,styleStatus,readyStyle,setStyle,resolveSpin,recover,cost,targetFor,combos,fusions} from './run.js'
import {bonus} from './bonus.js'
import {animatePrizes,prize} from './prizes.js'
import {canNudge,preview,wrap,suits,symbol,newRun,goals,turnCount,boostMult,draft,pick,gift} from './run.js'
import {motion,step,ease,floorTempo} from './motion.js'
import {audio} from './audio.js'
import {makeFX,cabinetWave} from './fx.js'
import {awardCues} from './awardCues.js'
import {display} from './stage.js'
const $=id=>document.getElementById(id)
const icons={
 sound:'<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>',
 muted:'<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 9l6 6m0-6-6 6"/>',
 help:'<path d="M7 8a5 5 0 0 1 10-1c0 4-5 4-5 7m0 4v.5" stroke-width="3.3"/>',
 settings:'<circle cx="12" cy="12" r="7" stroke-width="3.3"/><circle cx="12" cy="12" r="2" fill="currentColor"/>'+Array.from({length:8},(_,i)=>'<path d="M12 2v3" stroke-width="3.5" transform="rotate('+45*i+' 12 12)"/>').join(''),
 close:'<path d="M6 6l12 12M6 18 18 6"/>',
 nudge:'<path d="M4 13a8 8 0 0 1 13-7l3 3m0-5v5h-5M20 12A8 8 0 0 1 7 18l-3-3m0 5v-5h5"/>'
}
const signs=['M12 22C8 18 1 14 1 8 1 1 9 1 12 6 16 1 23 1 23 8 23 14 16 18 12 22Z','M12 1 22 12 12 23 2 12Z','M12 1C9 5 2 9 2 14 2 19 8 20 11 17L9 22H15L13 17C17 20 22 19 22 14 22 9 15 5 12 1Z']
function icon(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>'}
function suit(i){return '<span class="suit"><svg viewBox="0 0 24 24"><defs><linearGradient id="gem'+i+'" x2="0" y2="1"><stop stop-color="white"/><stop offset=".46" stop-color="currentColor"/><stop offset="1" stop-color="var(--b)"/></linearGradient></defs><path d="'+signs[i]+'" fill="url(#gem'+i+')" stroke="#fffae8" stroke-linejoin="round" stroke-width=".89"/><path d="'+['M4 9Q4 4 9 6','M6 12 12 5','M5 14Q5 11 10 8'][i]+'" stroke="#fff" stroke-width="1.25" fill="none" stroke-linecap="round"/></svg></span>'}
import {ahead,painted} from './ready.js'
import urls,{hold,still,strip} from './sheets.js'
import {piece,plates,chainPlan,example,grants,activeSteps,scoreLight,unit,exitDuration} from './chain.js'
const relic=id=>prize(gift(id)[1])
const grade=id=>' grade g'+rarity(id)
const badge=id=>'<small class="badge">'+tiers[rarity(id)]+'</small>'
const styleIcons=[9,11,17,0]
const marquee=logo()
const prizeFrame=animatePrizes()
const fmt=new Intl.NumberFormat('en-US').format
const meter=goalMeter()
const keys=cabinet(()=>soft)
const medal=awardDisplay((cue,soft)=>{
 meter.ring(cue,soft)
 react.hit(cue.repeat?.4:cue.kind==='clear'?1.04:.75,cue.kind==='clear'?'#38ffd9':'#ffd044')
 if(!soft&&audioBus.config.enabled&&cue.kind==='clear')navigator.vibrate?.([26,55,17])
})
let slotKey,styleKey,floorKey,scoreSize
const rays=$('game').querySelector('.rays')
function playAward(cue,delay){
 audioBus.start()?.milestone(cue,delay,state.floor)
 medal.show(cue,delay,state.floor+1,soft)

}
const surge=showtime(),orb=bonus(),audioBus=audio(),fx=makeFX(cabinetWave),storeKey='BigWheel.Neon.3'
let started=false,screenName='home',selection=0
let choir=true,state=newRun(),soft=matchMedia('(prefers-reduced-motion: reduce)').matches,fast=false,stored=null
try{
 stored=localStorage.getItem(storeKey)
 const data=JSON.parse(stored)
 if(data?.state){
  state=recover(data);started=isActive(state,data.started);choir=data.choir??true;soft=data.soft??soft;fast=!!data.fast
  audioBus.config.enabled=data.config?.enabled!==false;audioBus.config.music=data.config?.music!==false
 }
}catch{}
let parked=null
function save(){
 try{
  const snapshot=JSON.stringify({started:parked?.started??started,state:parked?.state??spin?.outcome??state,choir,fast,soft,config:audioBus.config})
  if(snapshot===stored)return
  if(localStorage.getItem(storeKey)!==stored){location.reload();return}
  localStorage.setItem(storeKey,snapshot);stored=snapshot
 }catch{}
}
let render=display($('wheel'),!soft),ang=state.idx*step,lastTime=0,spin=null,settle=-3,dialog='',lastWin=0,anim=null
const accent=(...args)=>{if(!soft&&!document.hidden)render.cue?.(...args)}
document.addEventListener('visibilitychange',()=>render.reset?.())
let pack=null,hazards=[],bustAt=0
const coast=waterfront($('sky'))
const react=reactions(audioBus,()=>soft)
const sound=audioBus.ui
function leaveFloor(){
 if(screenName||dialog||busy()||!secured(state)){sound('reject',.2);return}
 audioBus.start()?.accent('latch',.51);cashOut(state);sound('bank',.53);react.hit(.72,'#ffb800');show(state.phase)
}
// These fragments have no other writers. Preserve their live elements
// across score ticks, including focus and any in-flight key animation.
const fragments=new WeakMap()
function markup(node,html){
 if(fragments.get(node)===html)return
 node.innerHTML=html;fragments.set(node,html)
}
function labelText(node,value){
 if(node.textContent!==value)node.textContent=value
}
function updateCash(s){
 const open=secured(s)&&!busy()
 const cash=$('cash')
 cash.hidden=!open
 if(!open)return
 const g=guarantee(s)
 const text=finalFloor(s)?'Finish run':crossing(s)?'Set sail':atSea(s)?'Take loot':'Pick relic'
 let perk=finalFloor(s)?'All twelve cleared':crossing(s)?'Stage 2 · Blacktide':g===2?'Epic or better':g===1?'Rare · Epic '+fmt(threshold(s,2)):'Rare at '+fmt(threshold(s,1))
 markup(cash,'<small>'+perk+'</small><b>'+text+' <kbd>F</kbd></b>')
 cash.className='cash'+g
}
const busy=()=>!!bustAt||!!spin||!!(anim&&!anim.unlocked)
const now=()=>performance.now()*.001
const mouse={x:0,y:0},target={x:0,y:0}
onpointermove=e=>{target.x=2*e.clientX/innerWidth-1;target.y=2*e.clientY/innerHeight-1}
const S=$('spin')
const switchFX=plunger(S,$('wheel'),audioBus,react,()=>soft,()=>!screenName&&!busy()&&!dialog)
function risk(s){
 hazards=skulls(s)
 const count=hazards.length,exposed=s.nudges===0
 const alert=$('danger'),warning=$('warning')
 const escape=s.phase==='escape'
 $('game').classList.toggle('rescue',!spin&&threatened(s))
 $('wheel').setAttribute('aria-label','16 wedges. Gold scores '+faces(s)[0]+'. '+count+(count===1?' skull.':' skulls.')+(count?(exposed?' A skull ends the run.':' Use a nudge to escape a skull.'):''))
 alert.hidden=!count
 alert.className=exposed?'exposed':''
 markup(alert,skullIcon+'<span><b>'+count+'/16</b> '+(exposed?'Sudden death':threatened(s)?'Nudge now':'Nudge saves')+'</span>')
 warning.hidden=!!spin||(!escape&&!bustAt)
 if(!warning.hidden)markup(warning,skullIcon+'<b>'+(escape?'Skull!':'Run over')+'</b><small>'+(escape?'Nudge to escape':s.nudges?'Target out of reach':'No nudges left')+'</small>')
 $('game').classList.toggle('trapped',!warning.hidden)
}
$('suits').innerHTML=suits.map((name,i)=>'<button data-id="'+i+'" class="bet">'+suit(i)+'<b>'+name+'</b><span class="odds"></span></button>').join('')
$('help').innerHTML=icon('help');$('settings').innerHTML=icon('settings')
let voyageChart
function sceneFor(s){
 const boarding=crossing(s)&&s.phase==='draft'
 const chart=chartOf(s)
 const sea=!!chart||boarding
 $('game').classList.toggle('blacktide',sea)
 audioBus.voyage(sea)
 orb.voyage(!!chart)
 if(chart===voyageChart)return
 voyageChart=chart
 $('game').classList.toggle('kraken',!!chart?.kraken)
 if(!chart)return
 markup($('voyageTitle'),'<span>'+chart.name+'</span>')
 markup($('seaKey'),marksAtSea.filter(([id])=>chart[id].length)
  .map(([id,label,desc])=>'<span title="'+label+'">'+badgeFor(id)+desc+'</span>').join(''))
}
// The relics of the settings preview are always in stock
const stock=()=>hold('run',plates([...state.rel,'small','echo','hunt'],atSea(state)).concat(styleIcons[state.style]))
function update(){
 const s=state
 if(stocked)stock()
 sceneFor(s);risk(s);updateCash(s)
 if(!anim)react.level(energy(s))
 $('game').classList.toggle('secured',secured(s)&&!spin&&(!anim||anim.unlocked))
 $('game').classList.toggle('soft',soft)
 markup($('sound'),icon(audioBus.config.enabled?'sound':'muted'))
 $('sound').setAttribute('aria-pressed',String(audioBus.config.enabled))
 if(!anim)paintBank(s.bank)
 const left=spin&&!spin.nudge?s.left-cost(s):s.left
 labelText($('remaining'),left+' spin'+(left===1?'':'s')+' left')
 markup($('pips'),Array.from({length:turnCount(s)},(_,i)=>'<i class="'+(i<left?'':'spent')+'"></i>').join(''))
 const loadout=s.rel.join()
 if(loadout!==slotKey){
  slotKey=loadout
  $('slots').innerHTML=Array.from({length:atSea(s)?11:5},(_,i)=>s.rel[i]?'<span class="slot have'+grade(s.rel[i])+'" data-relic="'+s.rel[i]+'" title="'+gift(s.rel[i])[1]+' · '+tiers[rarity(s.rel[i])]+'">'+relic(s.rel[i])+'</span>':'<span class="slot"></span>').join('')
 }
 const mode=styles[s.style]
 $('game').style.setProperty('--tone',mode.tone)
 $('style').setAttribute('aria-label','Playstyle · '+mode.name)
 if(styleKey!==s.style){
  styleKey=s.style
  $('style').innerHTML=prize(mode.art)+'<span><small></small><b>'+mode.name+'</b><i></i></span>'
 }
 const label=$('style').lastElementChild
 labelText(label.firstElementChild,readyStyle(s)?'Choose style':'Playstyle')
 labelText(label.lastElementChild,styleStatus(s))
 $('style').disabled=$('stats').disabled=busy()
 labelText($('suithint'),'Matches pay '+boostMult(s)+'×')
 Array.from($('suits').children).forEach((el,i)=>{
  el.setAttribute('aria-pressed',String(i===s.boost));labelText(el.lastElementChild,(i===s.boost?boostMult(s):s.rel.includes('wild')?'1.5':1)+'×')
  el.disabled=busy()||s.phase!=='ready'
 })
 let steer=canNudge(s)&&!busy()
 markup($('nudges'),steer?'<div class="nudgeRow">'+[-1,1].map(d=>{
  let p=preview(s,d)
  return '<button class="nudge '+(p.valid?'good':'')+'" data-nudge="'+d+'" title="'+(p.skull?'Skull':('Move to '+p.n+' for '+fmt(p.points)+' chips'))+'"  '+(!p.valid?'disabled':'')+'><span>'+(d===-1?'Left':'Right')+'</span><b>'+(p.skull?'Skull':(p.delta>0?'+':'')+fmt(p.delta))+'</b></button>'
 }).join('')+'</div><p>'+s.nudges+' nudge'+(s.nudges===1?'':'s')+' left this floor</p>':'<button id="nudgeInfo" data-action="nudge">'+icon('nudge')+'<b>Nudge</b><i>×'+s.nudges+'</i></button>')
 let text=spin?(spin.nudge?'NUDGE':'SPINNING'):s.phase==='escape'?'ESCAPE':s.phase==='chance'?'NUDGE':s.phase==='ready'?(hazards.length&&secured(s)?'RISK IT':'SPIN'):'CONTINUE'
 S.disabled=busy()
 S.classList.toggle('long',text.length>6);labelText($('spintext'),text)
 markup($('hint'),spin?(spin.nudge?'Shifting':'Good luck'):bustAt?'Skull':busy()?(anim.previewOnly?'Preview · Esc to close':anim.chain.length?'Relic chain':'Collecting chips'):s.phase==='escape'?'A / D to dodge · Space for best':s.phase==='chance'?'Last chance · Take the best nudge':s.phase!=='ready'?'Press Space to continue':secured(s)?(hazards.length?'<kbd>F</kbd> to bank · Extra skulls live':'Floor clear · Spin for more'):'Press <kbd>Space</kbd> to spin')
 save()
}
function choose(i){
 if(screenName||dialog||busy()||state.phase!=='ready')return
 state.boost=i;sound(['hearts','diamonds','spades'][i],.44,(i-1)*.32);update()
 keys.suit(i,state.idx,hazards)
 if(state.style===3&&state.last>=0&&state.last!==i)keys.style()
 react.touch($('suits').children[i]);react.hit(.39,['#ff3589','#31dfff','#da6eff'][i])
}
function roll(dir=0){
 if(screenName||dialog||busy())return
 if(threatened(state)&&!dir){
  const moves=[preview(state,-1),preview(state,1)].filter(q=>q.valid)
  if(!moves.length)return
  dir=moves.sort((a,b)=>b.bank-a.bank)[0].i===wrap(state.idx+1)?1:-1
 }
 if(dir&&(!canNudge(state)||!preview(state,dir).valid)){sound('reject',.26);return}
 if(!dir&&state.phase!=='ready'){show(state.phase);return}
 const dice=dir?null:crypto.getRandomValues(new Uint8Array(2))
 const index=dir?wrap(state.idx+dir):dice[0]%16
 keys.stop()
 const snd=audioBus.start()
 const {turns,duration}=floorTempo(state,fast,soft)
 const p=dir?{span:dir,ticks:[.154],duration:soft?.24:.48}:motion(state.idx,index,turns,duration)
 spin={...p,outcome:resolveSpin(state,index,!!dir,dice?.[1]),from:ang,to:index,nudge:!!dir,start:now(),idx:0,kick:-2}
 // The previous spin is already committed. Leave its deposit running alongside this wheel.
 if(anim){
  const remaining=anim.stop-anim.elapsed
  if(remaining>p.duration-.04){
   const duration=Math.max(.12,p.duration-.045)
   anim.outro={t:now(),from:anim.elapsed,duration}
   snd?.cancelMeter(Math.min(.31,duration))
  }
 }
 react.hit(dir?.54:.95,dir?'#37faff':'#ffb22d')
 if(dir)snd?.nudge(dir)
 else{
  if(secured(state)){
   snd?.accent('risk',.54);react.touch($('danger'));react.hit(.72,'#ff4539')
  }
  snd?.spin(p.ticks,p.duration)
 }
 if(spin.outcome.left===0&&!dir)sound('last',.26,0,1,.28)
 if(!anim)resetMeter()
 if($('result').className==='show'){$('result').className='leaving';claimEnd=now()+.15}
 update()
 if(dir)keys.nudge(dir)
 else keys.spent(state.left-cost(state),cost(state))
}
function paintBank(sum){
 const sample=!!anim?.previewOnly
 const goal=targetFor(state)
 const key=sample?'preview':state.stage*6+state.floor
 if(key!==floorKey){
  floorKey=key
  $('floor').innerHTML=sample?'Preview':(atSea(state)?'II · ':'Floor ')+(state.floor+1)+' <small>/ 6</small>'
 }
 const runScore=state.total+sum
 const size=runScore>=10000000?2.53:runScore>=1000000?2.93:runScore>=100000?3.45:runScore>=10000?4.12:runScore>=1000?4.33:4.54
 if(size!==scoreSize){
  scoreSize=size
  $('score').style.fontSize=size+'em'
  $('score').style.setProperty('--grow',(runScore>=100000?4.11:runScore>=10000?4.81:5.18)/size-1)
 }
 const text=fmt(runScore),balance=fmt(sum),target='/ '+fmt(goal)
 if($('score').textContent!==text)$('score').textContent=text
 if($('bank').textContent!==balance)$('bank').textContent=balance
 if($('goal').textContent!==target)$('goal').textContent=target
 meter.paint(sum,goal)
}
function resetMeter(){
 if(screenName&&foyer.hidden){
  foyer.hidden=false
  $('game').dataset.lobby=screenName
 }
 const hud=$('stats')
 for(const name of ['--hit','--focus','--active'])hud.style.setProperty(name,0)
 hud.classList.remove('counting','preview')
 $('game').classList.remove('deposit','stacking')
 for(const node of document.querySelectorAll('.slot.proc'))node.classList.remove('proc')
 orb.clear();surge.clear();paintBank(state.bank)
}
function payout(t,old,r,award,previewOnly=false){
 const s=state
 const victory=!previewOnly&&old<targetFor(s)&&s.bank>=targetFor(s)
 const jackpot=r.i===0,big=jackpot||victory||r.points>=300
 const kind=tier(r,victory,!previewOnly&&s.phase==='lost')
 const revealRate=previewOnly?1:floorTempo(s,fast,soft).revealRate
 const plan=tally(award,previewOnly?false:fast,soft,revealRate)
 const chain=chainPlan(r,plan.fast,revealRate)
 const goal=targetFor(s)
 const marks=milestones(old,goal,plan,previewOnly)
 const lamps=previewOnly?[]:contacts(old,goal,plan)
 const last=chain.steps.filter(e=>e.source.length).at(-1)
 const style=r.flash?styleIcons[s.style]:null
 const icons=[style??last?.icon[0]??(jackpot?8:[10,11,12,8][symbol(r.i)]),r.link?16:last&&style!==null?last.icon[0]:victory?8:1]
 if(atSea(s)&&!previewOnly){
  icons[0]=treasureBase+(jackpot?1:[6,3,5][symbol(r.i)])
  icons[1]=finalFloor(s)?treasureBase+5:last?.icon[0]??treasureBase
 }
 const tag=r.link||r.flash||(chain.length?chain.steps.length+' HIT'+(chain.steps.length>1?'S':''):jackpot?'Gold star':victory?'Floor clear':r.hit?'Match ×'+r.mult:'')
 const title=previewOnly&&award===3200?'Supernova!':!previewOnly&&s.phase==='won'?'Seas conquered!':!previewOnly&&atSea(s)&&jackpot?'Treasure!':!previewOnly&&s.phase==='passage'?'Set sail!':jackpot?'Jackpot!':victory?'Floor clear!':r.nudged?'Nudged!':r.hit?'Suit match!':r.points>=500?'Mega win!':big?'Big win!':'Chips!'
 const line=previewOnly?'PREVIEW':r.nudged?fmt(r.points)+' − '+fmt(r.points-award):fmt(r.base)+' × '+r.mult+(r.bonus?' + '+fmt(r.bonus):'')
 const show={kind,big,jackpot,choir,marked:!!(marks.length||lamps.length),match:!!(r.hit||r.flash),scratch:kind==='match'&&!!r.flash}
 const room=exitDuration(plan.fast,previewOnly)
 const hud=$('stats')
 hud.classList.add('counting');hud.classList.toggle('preview',previewOnly)
 const clock=audioBus.start()?.counter(plan,chain,show)
 // Auto-open the pack after the award is readable. Player inputs stay
 // unlocked from the very first tick exactly as they do for a regular win.
 const auto=['clear','passage','won'].includes(s.phase)
 const tail=auto&&marks.length?Math.max(room,marks[0].at+marks.reduce((v,m)=>v+m.span,0)-plan.end-.14):room
 anim={old,plan,chain,t,clock,marks,lamps,goal,previewOnly,victory,previous:energy(s,old),stop:chain.length+plan.end+tail,room}
 anim.light=awardCues(accent,r.i,plan,chain.steps,kind==='out')
 anim.reveal=(stamp)=>{
  settle=stamp;lastWin=big?1:.58
  react.hit(kind==='royal'?1.04:.56,'#ffcb3d')
  $('game').classList.remove('stacking')
  fx.burst(stamp,jackpot?4:big?2.45+.19*plan.rank:r.hit?1.8:1,soft)
  if(kind&&!soft)surge.show(stamp,{kind,style:s.style,tag,icons,plan},plan.hold+plan.flight*.77)
  $('result').textContent=previewOnly?'Preview. No chips awarded.':title+' +'+fmt(award)+' '+line
 }
 $('result').className='orbOnly';$('result').textContent=''
 if(chain.length)$('game').classList.add('stacking')
 orb.show({suit:symbol(r.i),value:'+'+award,headline:title,sub:line},plan,chain)
 paintBank(old);update()
}
function land(t){
 const old=state.bank
 react.hit(.64,'#ff8741')
 ang=spin.to*step
 const usedNudge=spin.nudge
 const escaped=usedNudge&&threatened(state)
 const s=state=spin.outcome;spin=null
 if(s.prev.skull||s.phase==='lost')render.reset?.()
 else accent('stop')
 if(s.prev.skull){
  const fatal=s.phase==='lost'
  if(fatal)bustAt=t+(fast?.61:.99)
  react.hit(fatal?1.4:.94,'#ff373f')
  audioBus.start()?.skull(fatal)
  update()
  return
 }
 if(!s.prev.nudged&&s.windfall?.turn===s.turn)surprise(s.windfall.kind,audioBus,react,soft)
 const effects=audioBus.start()
 if(atSea(s)){
  const mark=markAt(chartOf(s),s.idx)
  if(s.idx===0||mark==='cannon')effects?.cannon(.47)
  else if(mark==='cache')effects?.aboard('cache',.78)
  else if(mark==='saber')effects?.aboard(s.prev.hit?'saber':'draw',s.prev.hit?.62:.32)
 }
 if(usedNudge)effects?.accent(escaped?'rescue':'lock',.52)
 // spin() has already scheduled the physical brake against the wheel clock.
 payout(t,old,s.prev,s.bank-old)
}
function finish(){
 announce(anim,Infinity,now(),playAward)
 render.reset?.()
 const pending=!anim.previewOnly&&!['ready','chance'].includes(state.phase)
 const rescue=!anim.previewOnly&&state.phase==='chance'&&!spin
 anim=null;resetMeter()
 $('result').className='';$('result').textContent=''
 update()
 if(rescue){
  audioBus.start()?.accent('rescue',.57)
  react.hit(.53,'#ffac29')
  for(const arrow of $('nudges').querySelectorAll('button:enabled'))react.touch(arrow)
 }
 if(screenName)show('debug')
 else if(pending&&!spin)show(state.phase)
}
function advance(t){
 const a=anim,{plan,chain,room,outro}=a
 const base=a.clock?.()??t-a.t
 const elapsed=a.elapsed=outro?outro.from+(a.stop-outro.from)*unit((t-outro.t)/outro.duration):Math.max(a.elapsed??0,base)
 const time=elapsed-chain.length
 if(elapsed>=a.stop){
  // The title preview swaps the entire cabinet back to the menu.
  // Keep the final score visible through that change without delaying play.
  if(a.previewOnly&&screenName&&!soft&&document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   a.returning??=document.startViewTransition(()=>{if(anim===a)finish()})
  }else finish()
  return null
 }
 a.light(elapsed)
 const ctr=readout(plan,time)
 ctr.elapsed=elapsed;ctr.outro=outro?unit((t-outro.t)/outro.duration):0
 if(chain.length&&time<.15){
  const step=activeSteps(chain,elapsed).at(-1)?.step
  if(step!==a.current){
   a.current=step
   if(step)react.hit(.55+.55*step.strength,accents[(step.sample+1)%4])
   if(step&&!step.slice&&!step.source.length&&step.id!=='match')keys.style()
   for(const node of document.querySelectorAll('.slot.have')){
    const active=!!step?.source.includes(node.dataset.relic)
    node.classList.toggle('proc',active)
    if(active)keys.proc(node)
   }
   if(step&&time<0)$('result').textContent=step.name+' '+step.sign+' = '+fmt(step.total)
  }
 }
 if(time<0)return ctr
 if(a.reveal){
  a.reveal(t);a.reveal=null
  for(const node of document.querySelectorAll('.slot.proc'))node.classList.remove('proc')
 }
 if(ctr.index&&!a.unlocked){
  a.unlocked=true;update()
  if(!a.previewOnly&&state.prev){
   if(state.prev.hit)keys.pop($('suits').children[state.boost].querySelector('.odds'),1.36)
   if(state.prev.flash||state.prev.hit)keys.style()
   if(!spin)for(const button of $('nudges').querySelectorAll('button.good'))keys.pop(button,1.065)
  }
  react.hit(.42+.062*plan.rank,'#ffe26f')
 }
 const hud=$('stats')
 const focus=scoreLight(plan,ctr,room)
 const sum=a.old+ctr.value
 if(a.display!==sum){
  a.display=sum;paintBank(sum)
  if(!a.previewOnly&&ctr.index){
   strike(a.lamps,time,sum>=a.goal,index=>{
    audioBus.start()?.lamp(index)
    meter.light(index,soft)
   })
   const next=energy(state,sum)
   if(next>a.previous){
    react.level(next);react.hit(.42+next*.17,accents[next])
    sound(next>=3?'secure':'goal',next>=3?.43:.238,-.25,.84+.086*next)
    a.previous=next
   }
   if(ctr.done&&guarantee(state)>guarantee({...state,bank:a.old})&&!finalFloor(state)){
    audioBus.start()?.accent('lock',.28,1.2)
    sound(grades[guarantee(state)],.34,.27,1.08)
    react.touch($('cash'))
   }
  }
 }
 // The bell, light and award use the same rendered tick including fast-forward.
 announce(a,time,t,playAward)
 const active=ctr.index?focus:0
 if(a.active!==active){a.active=active;hud.style.setProperty('--active',active)}
 if(a.focus!==focus){a.focus=focus;hud.style.setProperty('--focus',focus)}
 if(a.hit!==ctr.impact){a.hit=ctr.impact;hud.style.setProperty('--hit',ctr.impact)}
 $('game').classList.toggle('deposit',focus>.16&&!spin)
 return ctr
}
let previousHeat,previousBeat
function frame(ms){
 const t=ms*.001,dt=Math.min(.09,t-lastTime)
 lastTime=t
 if(bustAt&&t>=bustAt){bustAt=0;update();show('lost')}
 let heat=0,kick=0
 if(spin){
  let elapsed=t-spin.start,u=Math.max(0,Math.min(1,elapsed/spin.duration))
  while(spin.idx<spin.ticks.length&&elapsed>=spin.ticks[spin.idx]){
   spin.kick=spin.ticks[spin.idx++]
   if(u>.69||spin.nudge)react.hit(.115+.232*u,'#ffa42b')
  }
  let k=elapsed-spin.kick
  kick=Math.exp(-k*16)*Math.cos(k*26)*.23*Math.sign(spin.span)
  let e=spin.nudge?1-(1-u)**3*Math.cos(4*u):ease(u)
  ang=spin.from+spin.span*step*e
  heat=spin.nudge?.18*Math.sin(Math.PI*u):Math.min(1,Math.sin(Math.PI*u)**.73*1.16)
  if(u===1){if(anim)finish();land(t)}
 }
 if(screenName==='home'&&!soft)heat=.23+.08*Math.sin(t*2.7)
 const counter=anim?advance(t):null
 if(['show','leaving'].includes($('result').className)&&t>claimEnd){$('result').className='';$('result').innerHTML=''}
 const beatTime=audioBus.beat(),beat=soft||beatTime===null?0:Math.pow(1-Math.max(0,beatTime%1),4)
 const flash=Math.max(0,1-(t-settle)/.73),win=lastWin*Math.max(0,1-(t-settle)/1.77)
 mouse.x=soft?0:mouse.x+.08*(target.x-mouse.x);mouse.y=soft?0:mouse.y+.08*(target.y-mouse.y)
 // Both rim lights inherit the wheel's motion and intensity.
 const h=soft?0:heat
 if(h!==previousHeat){
  previousHeat=h
  rays.style.setProperty('--heat',h);$('wheel').style.setProperty('--heat',h)
 }
 const intensity=beat.toFixed(2)
 if(previousBeat!==intensity){
  previousBeat=intensity;$('wheel').style.setProperty('--beat',intensity)
 }
 // Attract mode is visual only. It never advances the player's wheel or RNG.
 // The lobby is temporarily removed during debug payouts.
 const lobby=foyer.hidden?'':screenName,boarding=dialog==='draft'&&crossing(state)
 if(lobby!=='choose'&&!boarding)render(soft?0:t,screenName?(soft?.06:t*.105):ang,soft?0:kick,soft?0:heat,soft?0:flash,soft?0:win,beat,mouse,screenName?[]:hazards,!soft&&spin&&!document.hidden?state.style:-1,state.heat,chartOf(state))
 const pirate=$('game').classList.contains('blacktide')
 coast(t,mouse,soft,pirate?(atSea(state)?state.floor:0):-1,heat,beat)
 react.tick(t,beat,heat);fx.paint(t,dt,heat,beat,soft,boarding||!!lobby)
 const camera=surge.tick(t,counter);orb.tick(counter,camera)
 marquee(t,dt,heat,win,soft,pirate,boarding?$('landfall'):null,lobby==='choose')
 prizeFrame(t,soft)
 requestAnimationFrame(frame)
}
function btn(text,act,css='action'){
 if(css==='action'||css==='demo')text=inscription(text)
 return '<button class="'+css+'" data-action="'+act+'">'+text+'</button>'}
function show(what){
 if(spin||bustAt)return
 if(dialog==='debug')audioBus.stopTest()
 if(anim){
  if(!anim.previewOnly&&!anim.unlocked)return
  announce(anim,Infinity,now(),playAward)
  render.reset?.();anim=null;resetMeter();audioBus.start()?.cancelMeter();update()
 }
 $('result').className='';$('result').textContent=''
 surge.clear();orb.clear()
 let s=state

 if(what==='clear'){draft(s);what='draft'}
 if(what==='passage'){
  // Keep the last Neon payout on its own stage. A reload during the
  // crossing resumes here until the exact three offers have been saved.
  dialog='passage';medal.clear();focusLayer();save()
  crossTide(soft,()=>{
   draft(s);sceneFor(s)
   audioBus.start()?.cannon(.44)
   audioBus.start()?.aboard('landfall',.47,1,0,.18)
   show('draft')
  })
  return
 }
 const boarding=what==='draft'&&crossing(s)
 $('modal').classList.toggle('crossing',boarding)
 const dealing=what==='draft'||what==='sample'
 if(pack){pack.cancel();pack=null}
 if(what.startsWith('inspect-')){sound('inspect',.34);react.relic(what.slice(8),.24)}
 else if(what==='won')sound('win',.75)
 else if(!dealing&&what!=='lost'&&what!==dialog)sound(['relics','credits'].includes(what)?'open':what,.42)
 let body='',head='',sub='',back=true
 if(what.startsWith('inspect-')){
   const id=what.slice(8)
   head=gift(id)[1];sub=s.rel.includes(id)?'Active this run':'Relic collection'
   body='<div class="showroom'+grade(id)+'">'+badge(id)+relic(id)+'</div><p>'+gift(id)[2]+'</p>'+btn('All relics','gallery','sub')+btn('Resume','close')
 }
 if(what.startsWith('artifact-')){
  const item=inspectArtifact(+what.slice(9),s)
  head=item.head;sub=item.sub
  body=item.body+btn('All artifacts','artifacts','sub')+btn('Resume','close')
 }
 switch(what){
  case 'artifacts':
   sub='Hidden bonuses · Relic pairs';head='Artifacts'
   body=artifactCase(s)+btn('Back','relics','sub')
   break
  case 'stats':{
   const r=s.prev
   head='Score breakdown';sub=(chartOf(s)?.name??'Floor '+(s.floor+1))+' · '+fmt(s.bank)+' chips'
   body=r?.skull?'<p>Skull · No payout. Spend a nudge to escape.</p>':r?'<div class="value">+'+fmt(r.points)+'</div><p>Last spin · '+r.n+' '+(suits[symbol(r.i)]||'Gold star')+(r.nudged?' · Nudged':'')+'</p>'+
    (r.base?'<p>'+fmt(r.base)+' × '+r.mult+(r.bonus?' + '+fmt(r.bonus):'')+(Math.abs(r.base*r.mult+r.bonus-r.points)>.001?' ≈ ':' = ')+'<strong>'+fmt(r.points)+'</strong></p><p>'+r.details.join(' · ')+'</p>':''):'<p>Spin the wheel to see your last payout here.</p>'
   body+='<p>Run total · '+fmt(s.total+s.bank)+'</p>'+btn('Back','close')
   break
  }
  case 'style':{
   head='Playstyle';sub=readyStyle(s)?'Choose before your first spin':'Locked until next floor'
   body='<div class="styles">'+styles.map((m,i)=>'<button data-action="mode-'+i+'" aria-pressed="'+(s.style===i)+'" style="--hue:'+m.tone+'" '+(!readyStyle(s)?'disabled':'')+'>'+prize(m.art)+'<span><b>'+m.name+'</b><span>'+m.desc+'</span></span></button>').join('')+'</div>'+btn('Resume','close')
   break
  }
  case 'sample':case 'draft':{
   const sample=what==='sample',hand=sample?previewHand:s.choices
   const ship=!sample&&seaPack(s)
   const next=ship?charts[crossing(s)?0:s.floor+1]:null
   back=sample;head=sample?'Legendary pack':ship?'Choose your loot':'Pick a relic'
   sub=sample?'Preview · No chips or relics spent':(crossing(s)?'Neon Royale':chartOf(s)?.name??'Floor '+(s.floor+1))+' cleared · '+fmt(s.bank)+' chips'+(guarantee(s)?' · '+tiers[guarantee(s)]+'+ guaranteed':'')
   body='<div class="hand">'+hand.map((id,i)=>{
    const combo=sample?'':combos(s,id).map(f=>'<strong class="combo"><em>'+f[2]+'</em>'+f[3]+'</strong>').join('')
    const claim=boarding?'<em class="claim">'+(i+1)+' · Take</em>':''
    return '<div class="pocket"><div class="turn"><div class="reverse" aria-hidden="true"></div><button class="face'+grade(id)+'" data-action="take-'+id+'" aria-keyshortcuts="'+(i+1)+'" disabled aria-hidden="true">'+badge(id)+relic(id)+'<b>'+gift(id)[1]+'</b><span>'+gift(id)[2]+'</span>'+combo+claim+'</button></div></div>'
   }).join('')+'</div><p class="dealhint">Opening pack</p>'+btn('Skip reveal · Space','skip','sub')
   if(sample)body+=btn('Replay','sample','sub')+btn('Back','debug')
   else{
    if(s.reroll)body+='<button disabled class="sub" data-action="reroll">Reroll · '+s.reroll+' left</button>'
    if(boarding){
     head='Choose your treasure'
     body+='<aside class="arrival"><div id="landfall"></div><div class="port">Stage II · '+next.name+'</div>'+
      '<p><strong>'+fmt(s.total+s.bank)+' chips</strong> · '+s.rel.length+' relics kept</p>'+
      '<div class="bonusTitle">Wheel bonuses</div><div class="seaGuide">'+marksAtSea.map(([id,name,effect])=>'<div>'+badgeFor(id)+'<strong>'+name+'</strong><span>'+effect+'</span></div>').join('')+'</div></aside>'
    }
    body+='<p class="nextfloor">'+(next?next.name:'Next floor')+' · '+fmt(next?.goal??targetFor({...s,rules:2,classic:false},s.floor+1))+' chips</p>'
   }
   break
  }
  case 'lost':case 'won':
   back=false;sub=what==='lost'?(chartOf(s)?.name??'Floor '+(s.floor+1))+' · '+fmt(s.bank)+' / '+fmt(targetFor(s))+' chips':'Both stages · All 12 floors cleared'
   head=what==='lost'?(s.prev?.skull?'Skull took the run':'Out of spins') :'Seas conquered!'
   body=(what==='won'?'<div class="captain">'+prize('Dead Man’s Chest')+'</div>':'')+(what==='lost'&&s.prev?.skull?'<p>'+(s.nudges?'Neither neighbor could reach the target.':s.bank>=targetFor(s)?'You risked a clear with no nudges left. Press F to bank next time.':'No nudges left. Keep one in reserve to dodge a skull.')+'</p>':'')+'<div class="value">'+fmt(s.total+s.bank)+'</div><p>Run score · '+s.spins+' spins</p>'+(parked?'<p>Debug · Score unranked</p>':'<p>Best <strong>'+fmt(s.best)+'</strong> &nbsp; Wins <strong>'+s.wins+'</strong></p>')+(parked?btn('Retry floor','retry'):btn('Play again','restart'))+'<div>'+btn('Main menu','home','sub')+'</div>'
   break
  case 'help':head='How to play'
   body=['<strong>Beat two stages of six floors.</strong> Reach the target, then press F to bank or spin again for a stronger pack. Each floor starts with a fresh balance. The wheel speeds up each floor and returns to its starting speed when you board Blacktide.',
   ...(s.rules===2?['<strong>Watch the skulls.</strong> A skull is worth zero to relics and ends the run unless you spend a nudge to escape. Press A or D to choose a side, or Space for the higher payout. On the final spin you must still hit the target. More skulls appear after you hit the goal.']:[]),
   '<strong>Pick a suit.</strong> Matching numbers pay double. Other suits pay the number. Gold pays 500 in Neon Royale, 750 at sea and 1,000 in Kraken’s Maw. All 16 wedges are equally likely.',
   '<strong>Set sail.</strong> After the sixth floor, keep your relics and choose pirate loot. A chest adds 250 after multipliers. A cannon adds the opposite wedge before multipliers. A cutlass doubles a suit match again. Skulls cover the whole slice. Press F after the final target to claim the win.',
   '<strong>Use your nudge.</strong> Start each floor with one nudge. Spend it to move one wedge after a spin. The buttons show the change in chips. Spin again to keep your result.',
   '<strong>Choose a style.</strong> Press S before the first spin of each floor. Overdrive builds heat, Prism collects suits, Burnout spends two spins and Mirror rewards switching. Spin again as soon as the score starts rising. The large counter and music follow your total run score. The smaller number shows this floor.',
   '<strong>Hidden bonuses.</strong> A normal spin can uncover a spare nudge, an extra spin or a pack reroll. One surprise per floor. Only rerolls carry forward.',
   '<strong>Build your run.</strong> Choose one permanent relic per cleared floor. You start with one reroll per run. At '+(s.rules===2?165:150)+'% of the target, one choice is Rare or better. At '+(s.rules===2?225:200)+'%, one is Epic or better.'].map(x=>'<div class="line"><p>'+x+'</p></div>').join('')+'<p>1 / 2 / 3 · Suit &nbsp; A / D · Nudge &nbsp; Space · Spin</p>'+btn('Got it','close')
   break
  case 'relics':head='Your relics';sub='Run score · '+fmt(s.total+s.bank)
   body=(s.rel.length?s.rel.map(id=>'<div class="line owned'+grade(id)+'">'+relic(id)+'<p><strong>'+gift(id)[1]+'</strong> · '+tiers[rarity(id)]+'<br>'+gift(id)[2]+'</p></div>').join(''):'<p>Clear a floor to draft your first relic. Carry up to eleven powers across both stages.</p>')+combos(s).map(f=>'<div class="line">'+prize(f[2])+'<p><strong>'+f[2]+'</strong> · '+f[3]+'</p></div>').join('')+btn('All '+collection.length+' relics','gallery','sub')+btn('Artifacts','artifacts','sub')+btn('Pairs','pairs','sub')+btn('Back','close')
   break
  case 'pairs':
   sub='Collect both to activate';head='Relic pairs'
   body=fusions.map(([a,b,n,desc])=>'<div class="line">'+relic(a)+relic(b)+prize(n)+'<p><strong>'+n+'</strong> · '+gift(a)[1]+' + '+gift(b)[1]+'<br>'+desc+'</p></div>').join('')+btn('Back','relics')
   break
  case 'gallery':
   sub='Collection · '+s.rel.length+' in this run';head='Relic gallery'
   body='<div class="filters" aria-label="Rarity">'+['All',...tiers].map((name,i)=>'<button class="filter grade g'+(i-1)+'" data-filter="'+(i-1)+'" aria-pressed="'+(filter===i-1)+'">'+name+'</button>').join('')+'</div><div class="exhibit">'+collection.filter(([id])=>filter<0||rarity(id)===filter).map(([id,n])=>'<button class="ex'+grade(id)+(s.rel.includes(id)?' kept':'')+'" data-action="inspect-'+id+'">'+badge(id)+relic(id)+'<b>'+n+'</b></button>').join('')+'</div>'+btn('Back','relics','sub')
   break
  case 'nudge':head='Nudge';sub=s.nudges+' left on this floor'
   body=(s.rules===2?'<p>A skull ends your run if you have no nudge left. After you reach the target, press F to bank safely. Spinning again adds extra skulls.</p>':'')+'<p>After a spin, move the pointer one wedge to the left or right. Use a nudge before your next spin or save it for later this floor.</p><p>Only moves that improve your payout are enabled. The last spin offers a rescue if a neighbor can clear the floor.</p>'+btn('Got it','close')
   break
  case 'debug':
   head='Debug';sub='Settings'
   body='<section class="checks"><h3>Sound</h3>'+
    (audioBus.config.enabled?'<div>'+btn('Test diamonds','testDiamonds','sub')+btn('Test bell','testBell','sub')+btn('Test drawer','testDrawer','sub')+btn('Test stop','testStop','sub')+
     btn('75 chips','testWedge','sub')+btn('Suit match','testMatch','sub')+'</div>':'<p>Press M to enable sound tests.</p>')+
    '<h3>Previews</h3><div>'+btn('Preview jackpot','demo','sub')+btn('3,200 test','maxdemo','sub')+
    btn('Legendary pack','sample','sub')+btn('Relic chain','chain','sub')+'</div>'+
    '<h3>Practice</h3>'+btn('Blacktide floors','ports','sub')+'</section>'+btn('Back','settings')
   break
  case 'ports':
   head='Blacktide';sub='Debug · Stage II'
   body='<p>Choose a floor to practise with a ready-made build. Your run, wins and records stay separate.</p><div class="ports">'+charts.map((chart,i)=>btn((i+1)+' · '+chart.name+'<span>'+fmt(chart.goal)+'</span>','debug-'+i,'toggle')).join('')+'</div>'+btn('Back','debug','sub')
   break
  case 'settings':
   head='Settings';sub='Best run · '+fmt(s.best)
   body=[['Sound','mute',audioBus.config.enabled],['Music','music',audioBus.config.music],['Hyper effects','effects',!soft],
    ['Jackpot choir','choir',choir],['Fast spins','speed',fast]]
    .map(([k,id,on])=>btn(k+'<span>'+(on?'On':'Off')+'</span>',id,'toggle')).join('')+
    '<p>'+(parked?'Practice progress will be discarded':'Play chips only · Progress saves on this device')+'</p>'+
    '<div>'+btn('Debug','debug','sub')+btn('Credits','credits','sub')+'</div>'+
    (screenName?btn('Back','close'):'<div>'+btn('Main menu','home','sub')+btn('New run','restart','sub')+'</div>'+btn('Resume','close'))
   break
  case 'credits':
   head='Credits';sub='Big Wheel'
   body='<p>CC0 models from Quaternius and Kenney. Captain sculpt adapted from Quaternius’s <em>Skull</em> and <em>Captain Barbarossa</em>. Pirate effects mix CC0 Freesound recordings and Kenney’s <em>RPG Audio</em>.</p><p>Blacktide features a new instrumental arrangement of the traditional shanty <em>Drunken Sailor</em>.</p><p>Cheering excerpts from <a href="https://opengameart.org/content/free-crowd-cheering-sounds" target="_blank" rel="noopener">Free Crowd Cheering Sounds</a> by Gregor Quendel, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Trimmed, filtered and mixed for the game.</p><p>Well Done applause by qubodup, CC0. Hallelujah performed by the Oratorio Chorus, circa 1916.</p>'+btn('Back','settings');break
 }
 dialog=what
 $('sheet').className='glass'+(dealing?' wide deck':what==='gallery'||what==='artifacts'||what==='style'?' wide':'')
 $('sheet').innerHTML=(back?'<button class="close" aria-label="Close" data-action="close">'+icon('close')+'</button>':'')+
  (sub?'<h3>'+sub+'</h3>':'')+'<h2 class="heading" id="modalHeading">'+head+'</h2>'+body
 $('modal').hidden=false;fitLabels()
 focusLayer()
 $('sheet').scrollTop=0
 if(dealing){
  pack=openPack(what==='sample'?previewHand:s.choices,audioBus,fast,soft,what==='sample',boarding)
  if(boarding)$('sheet').querySelector('[data-action=skip]').focus({preventScroll:true})
 }
 else $('sheet').querySelector('button')?.focus({preventScroll:true})
 save()
}
let claimEnd=0,filter=-1,bellDemo=0
function take(id){
 if(dialog!=='draft'||!pack)return
 if(!pack.ready&&crossing(state))pack.skip()
 if(!pack.ready)return
 medal.clear();pick(state,id);close(false);react.relic(id);sound('advance',.37)
 keys.floor()
 audioBus.start()?.accent('insert',.49,1+.083*rarity(id))
 if(atSea(state))ang=state.idx*step
 if(finalFloor(state))audioBus.start()?.aboard('kraken',.57)
 else if(atSea(state))audioBus.start()?.aboard('eight',.68)
 const grantsNow=grants(state.rel)
 const cards=grantsNow.map(g=>({id:g.id,sign:g.sign}))
 if(!cards.find(g=>g.id===id))cards.unshift({id,sign:''})
 const span=fast?.64:.97
 $('result').innerHTML=cards.map(({id,sign},i)=>'<div class="claimed" style="--span:'+span+'s;--at:'+i*span+'s">'+relic(id)+'<b>'+gift(id)[1]+(sign?' '+sign:'')+'</b></div>').join('')
 $('result').className='show'
 settle=now();lastWin=.42;claimEnd=settle+span*cards.length+.11
 fx.burst(settle,1.5,soft)
 audioBus.start()?.collect(grantsNow.map(g=>({...g,at:cards.findIndex(c=>c.id===g.id)*span+.16})))
}
function close(cue=true){
 if(dialog==='debug')audioBus.stopTest()
 if(pack){pack.cancel();pack=null}
 if(cue)sound('close',.39)
 dialog='';$('modal').hidden=true;$('modal').classList.remove('crossing')
 focusLayer()
 update()
}
let returnTo=''
const foyer=$('lobby')
function focusLayer(){
 for(const e of $('game').children){
  e.inert=dialog?e.id!=='modal':screenName?e!==foyer:false
 }
}
function refreshSound(){
 const key=foyer.querySelector('[data-door=sound]')
 if(key){key.innerHTML=icon(audioBus.config.enabled?'sound':'muted');key.setAttribute('aria-pressed',String(audioBus.config.enabled))}
}
function lobby(name,from=''){
 render.reset?.()
 keys.stop()
 screenName=name;returnTo=from
 medal.clear()
 $('secret').hidden=true
 $('result').className='';$('result').textContent=''
 $('game').dataset.lobby=name
 const active=isActive(state,started)
 selection=state.style
 foyer.innerHTML=name==='home'?front(state,active,icon('sound')):picker(selection,active)
 foyer.hidden=false;refreshSound();focusLayer();fitLabels()
 if(from)sound(name==='home'?'open':'style',.46)
}
function enterGame(fresh){
 if(fresh){
  state=startRun(state,selection);started=true;ang=0
  sound('restart',.47);audioBus.start()?.collect()
  settle=now();lastWin=.42;react.hit(.81,styles[selection].tone)
 }else sound('advance',.44)
 screenName='';returnTo=''
 delete $('game').dataset.lobby
 foyer.hidden=true;foyer.textContent=''
 focusLayer();update();fitLabels()
 if(fresh)keys.floor()
 if(!['ready','chance','escape'].includes(state.phase))show(state.phase)
}
function selectCard(i,focus=false){
 selection=(i+styles.length)%styles.length
 const buttons=foyer.querySelectorAll('[data-pick]')
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===selection)))
 if(focus)buttons[selection].focus({preventScroll:true})
 sound(['collect','rare','advance','epic'][selection],.41,(selection-1.5)*.24)
 react.hit(.53,styles[selection].tone)
}
function practice(floor){
 if(dialog)close(false)
 parked??={state,started}
 state=practiceRun(floor);started=true;ang=0
 $('game').classList.add('practice')
 $('stats').querySelector('.runTitle').textContent='Debug score'
 medal.clear();render.reset?.();keys.stop()
 $('secret').hidden=true
 $('result').className='';$('result').textContent=''
 enterGame(false);keys.floor()
 audioBus.start()?.aboard(floor===5?'kraken':'landfall',.45)
}
function endPractice(){
 if(!parked)return
 state=parked.state;started=parked.started;parked=null;ang=state.idx*step
 $('game').classList.remove('practice')
 $('stats').querySelector('.runTitle').textContent='Run score'
 update()
}
function door(action,pick){
 if(!screenName||dialog)return
 if(action==='select')selectCard(+pick)
 else if(action==='choose')lobby('choose','home')
 else if(action==='back'){
  if(returnTo==='settings'){enterGame(false);show('settings')}
  else if(returnTo==='won'||returnTo==='lost')enterGame(false)
  else lobby('home','choose')
 }else if(action==='start'||action==='resume')enterGame(action==='start')
 else if(action==='sound')mute()
 else if(action==='quit'&&location.protocol==='game:')window.close()
 else if(action==='settings'||action==='help')show(action)
}
function mute(){
 if(audioBus.config.enabled)sound('toggleOff',.54)
 audioBus.config.enabled=!audioBus.config.enabled;audioBus.set();refreshSound()
 if(audioBus.config.enabled)sound('toggleOn',.46)
 update()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(e.target===$('modal')&&!['draft','passage','won','lost'].includes(dialog)){close();return}
 if(!b)return
 if(b.dataset.door){door(b.dataset.door,b.dataset.pick);return}
 if(b===S){if(!e.detail)switchFX.tap();roll();return}
 if(b.id==='cash'){leaveFloor();return}
 if(b.dataset.filter!==undefined){
  filter=+b.dataset.filter
  sound('toggleOn',.37,0,1+filter*.094);show('gallery');return
 }
 if(b.id==='sound'){mute();return}
 if(b.dataset.id){choose(+b.dataset.id);return}
 if(b.dataset.nudge){roll(+b.dataset.nudge);return}
 if(spin||(anim&&!anim.previewOnly&&!anim.unlocked))return
 const action=b.dataset.action||b.id
 if(action==='gallery'&&dialog==='relics')filter=-1
 if(action.startsWith('mode-')&&readyStyle(state)){setStyle(state,+action.slice(5));close(false);keys.style();sound('collect',.53);react.hit(.826,styles[state.style].tone);audioBus.start()?.collect();return}
 if(action.startsWith('take-')){take(action.slice(5));return}
 if(action==='skip'){pack?.skip();return}
 if(action==='reroll'&&dialog==='draft'&&pack?.ready){sound('reroll',.54);draft(state);show('draft');return}
 if(dialog==='debug'&&(action==='testWedge'||action==='testMatch')){
  audioBus.start()?.testLanding(action==='testMatch')
  return
 }
 if(dialog==='debug'&&action==='testStop'){
  audioBus.start()?.testStop()
  return
 }
 if(dialog==='debug'&&action==='testDrawer'){
  audioBus.start()?.testDrawer()
  return
 }
 if(dialog==='debug'&&action==='testDiamonds'){
  audioBus.start()?.testDiamonds()
  return
 }
 if(dialog==='debug'&&action==='testBell'){
  if(b.disabled)return
  const floor=(state.floor+bellDemo++)%goals.length
  audioBus.start()?.testBell(floor)
  b.textContent='Floor '+(floor+1)+' bell'
  react.touch(b)
  b.disabled=true
  setTimeout(()=>{b.disabled=false;b.textContent='Test bell'},720)
  return
 }
 if(action==='close'){close();return}
 if(dialog==='ports'&&/^debug-[0-5]$/.test(action)){practice(+action.at(-1));return}
 if(action==='retry'&&parked){practice(state.floor);return}
 if(action==='restart'||action==='home'){
  const from=dialog
  close(false)
  const origin=parked?'home':from
  endPractice();lobby(action==='restart'?'choose':'home',origin);return
 }
 if(dialog==='debug'&&['demo','maxdemo','chain'].includes(action)){
  close(false);sound('preview',.33)
  // Reveal the cabinet from the title screen, keeping game input inert.
  // screenName stays set so a demo cannot start a spin or replace a save.
  if(screenName){foyer.hidden=true;delete $('game').dataset.lobby}
  const amount=action==='demo'?500:3200
  const r=action==='chain'?example():{points:amount,i:0,base:amount,mult:1,details:[]}
  payout(now(),state.bank,r,r.points,true)
  return
 }
 if(['effects','choir','music','mute','speed'].includes(action)){
  if(action==='choir')choir=!choir
  if(action==='effects'){soft=!soft;render.enable?.(!soft)}
  if(action==='speed')fast=!fast
  if(action==='music')audioBus.config.music=!audioBus.config.music
  if(action==='mute')mute()
  if(action!=='mute'){
   const on=({effects:!soft,choir,music:audioBus.config.music,speed:fast})[action]
   sound(on?action:'toggleOff',.43)
   if(on)react.hit(.45)
  }
  audioBus.set();update();show('settings');return
 }
 show(action)
})
$('wheel').addEventListener('click',()=>roll())
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 let k=e.key.toLowerCase()
 if(k==='m'){mute();if(dialog==='settings'||dialog==='debug')show(dialog);return}
 if(screenName&&anim?.previewOnly){
  if(k==='escape')show('debug')
  return
 }
 if(dialog){
  if(dialog==='passage'){e.preventDefault();return}
  if(pack&&!pack.ready&&(k===' '||k==='enter')){e.preventDefault();pack.skip();return}
  if(k==='escape'){
   if(dialog==='ports'||dialog==='sample')show('debug')
   else if(dialog==='debug')show('settings')
   else if(!['draft','passage','lost','won'].includes(dialog))close()
  }
  if(dialog==='draft'&&['1','2','3'].includes(k)){
   const card=$('sheet').querySelectorAll('.face')[+k-1]
   if(!card.disabled)card.click()
  }
  return
 }
 if(screenName){
  if(k==='escape'){screenName==='choose'?door('back'):show('settings');return}
  if(screenName==='choose'){
   if(['1','2','3','4'].includes(k)){selectCard(+k-1,true);return}
   if(k.startsWith('arrow')){
    e.preventDefault();selectCard(selection+({arrowleft:-1,arrowright:1,arrowup:-2,arrowdown:2}[k]||0),true);return
   }
  }
  if(k===' '||k==='enter'){
   const button=e.target.closest?.('[data-door]')
   if(button?.dataset.door==='select'&&+button.dataset.pick!==selection){
    e.preventDefault();selectCard(+button.dataset.pick,true);return
   }
   if(!button||button.dataset.door==='select'){
    e.preventDefault();foyer.querySelector('.launch').click()
   }
  }
  return
 }
 if(k==='f'){leaveFloor();return}
 if(k==='s'){show('style');return}
 if(k===' '){e.preventDefault();if(!busy())switchFX.tap();roll()}
 if(['1','2','3'].includes(k))choose(+k-1)
 if(k==='a'||k==='arrowleft')roll(-1)
 if(k==='d'||k==='arrowright')roll(1)
 if(k==='escape')show('settings')
})
update();lobby('home')
let stocked=false
// What this save can show soonest comes first, the sea stage last
function* wings(){
 yield* prizeFrame.prepare([...styleIcons,...state.rel.map(piece)])
 const chain=chainPlan(example())
 yield ()=>{stocked=true;return stock()}
 if(!soft){
  const plan=tally(900)
  yield* fx.rehearse(()=>!foyer.hidden)
  yield* surge.rehearse(plan)
  for(const order of [chain,chainPlan([])])yield* orb.rehearse(plan,order)
 }
 // locked buttons have a look of their own, first seen when a spin starts
 yield async()=>{
  if(foyer.hidden)return
  for(const key of document.querySelectorAll('#console button,#right button'))key.disabled=true
  await painted();await painted()
  update()
 }
 for(const i of urls.keys())yield ()=>{strip(i);return still(i)}
 yield* render.prepare?.()??[]
 yield marquee.prepare
 yield* coast.prepare?.()??[]
}
ahead(wings()).then(()=>performance.mark('ready'))
requestAnimationFrame(frame)
