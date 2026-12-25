import {rehearsePages} from './backstage.js'
import {shorten} from './skins.js'
import {crossTide} from './crossing.js'
import {glider} from './glide.js'
import {atSea,chartOf,crossing,finalFloor,marksAtSea,markAt} from './blacktide.js'
import {badgeFor} from './seaDial.js'
import {front,picker} from './lobby.js'
import {isActive,startRun,practiceRun} from './session.js'
import {fitLabels} from './lettering.js'
import {surprise} from './windfall.js'
import {awardDisplay} from './award.js'
import {cabinet} from './cabinet.js'
import {goalMeter} from './meter.js'
import {milestones,announce,contacts,strike} from './milestones.js'
import {skullIcon} from './skull.js'
import {plunger} from './plunger.js'
import {waterfront} from './coast.js'
import {openPack} from './pack.js'
import {previewHand} from './deal.js'
import {energy,accents} from './energy.js'
import {grades,shades,reactions} from './response.js'
import {logo} from './logo.js'
import {showtime} from './show.js'
import {tier} from './surge.js'
import {tally,readout} from './tally.js'
import {bonus} from './bonus.js'
import {animatePrizes,names,prize} from './prizes.js'
import {begin,deal,offer,pack as draw} from './dealt.js'
import {canNudge,card,cashOut,draft,glimpse,goals,guarantee,isDealt,launch,newRun,pick,rarity,readyStyle,recover,revive,secured,setStyle,sheet,shove,skulls,styles,suits,symbol,targetFor,threatened,tiers,wrap} from './run.js'
import {about,danger,isOver,moves,onWheel,outlooks,perk,pips,rises,status,steering} from './hud.js'
import {looks,mount,pages} from './pages.js'
import {scout} from './scout.js'
import {lean,signed,toned} from './signs.js'
import {dialOf} from './dial.js'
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
import {piece,plates,chainPlan,example,grants,activeSteps,scoreLight,treasureBase,unit,exitDuration} from './chain.js'
const relic=id=>prize(card(id).model)
const styleIcons=[9,11,17,0]
// Dealt playstyles share the four sets of colours that the effects have
const flair=s=>isDealt(s)?card(s.style||s.choices[0]).face%4:s.style
const emblem=s=>isDealt(s)?piece(s.style):styleIcons[s.style]
const tone=s=>isDealt(s)?shades[rarity(s.style)]:styles[s.style].tone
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
let started=false,screenName='home'
// The next run is dealt ahead. The same three playstyles wait until it starts
let next={seed:0,seen:false},deck=null,choice=''
let choir=true,state=newRun(),soft=matchMedia('(prefers-reduced-motion: reduce)').matches,fast=false,stored=null
try{
 stored=localStorage.getItem(storeKey)
 const data=JSON.parse(stored)
 if(data?.state){
  state=recover(data);started=isActive(state,data.started);choir=data.choir??true;soft=data.soft??soft;fast=!!data.fast
  audioBus.config.enabled=data.config?.enabled!==false;audioBus.config.music=data.config?.music!==false
  if(Number.isSafeInteger(data.next?.seed)&&data.next.seed>0)next={seed:data.next.seed,seen:!!data.next.seen}
 }
}catch{}
let parked=null
function save(){
 try{
  const snapshot=JSON.stringify({started:parked?.started??started,state:parked?.state??spin?.outcome??state,choir,fast,soft,next,config:audioBus.config})
  if(snapshot===stored)return
  if(localStorage.getItem(storeKey)!==stored){location.reload();return}
  localStorage.setItem(storeKey,snapshot);stored=snapshot
 }catch{}
}
let render=display($('wheel'),!soft),ang=state.idx*step,lastTime=0,spin=null,settle=-3,dialog='',lastWin=0,anim=null
const accent=(...args)=>{if(!soft&&!document.hidden)render.cue?.(...args)}
document.addEventListener('visibilitychange',()=>render.reset?.())
// The skulls on the wheel, and those that the next spin has to miss
let pack=null,hazards=null,awake=[],bustAt=0
const guide=scout()
const coast=waterfront($('sky'))
const react=reactions(audioBus,()=>soft)
const sound=audioBus.ui
function shuffle(){
 const [a,b]=crypto.getRandomValues(new Uint32Array(2)),{best,wins}=state
 if(!next.seed)next={seed:1+a*2**18+(b>>>14),seen:false}
 const {seed}=next
 guide.deal(seed).then(words=>{
  if(seed!==next.seed)return
  deck=words.length?begin(words,best,wins):deal(seed,best,wins)
  guide.watch(state,deck)
  if(screenName==='choose'&&!dialog)audition()
 })
}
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
 const text=finalFloor(s)?'Finish run':crossing(s)?'Set sail':atSea(s)?'Take loot':'Pick relic'
 const more=finalFloor(s)?'All twelve cleared':crossing(s)?'Stage 2 · Blacktide':perk(s)
 markup(cash,'<small>'+more+'</small><b>'+text+' <kbd>F</kbd></b>')
 cash.className='cash'+guarantee(s)
}
const busy=()=>!!bustAt||!!spin||!!(anim&&!anim.unlocked)
const now=()=>performance.now()*.001
const mouse={x:0,y:0},target={x:0,y:0}
onpointermove=e=>{target.x=2*e.clientX/innerWidth-1;target.y=2*e.clientY/innerHeight-1}
const S=$('spin')
const switchFX=plunger(S,$('wheel'),audioBus,react,()=>soft,()=>!screenName&&!busy()&&!dialog)
function risk(s){
 hazards=onWheel(s,hazards,!!spin&&!spin.nudge)
 awake=isOver(s)?hazards:skulls(s)
 const count=awake.length,{exposed,text}=danger(s)
 const alert=$('danger'),warning=$('warning')
 const escape=s.phase==='escape'
 $('game').classList.toggle('rescue',!spin&&threatened(s))
 $('wheel').setAttribute('aria-label','16 wedges. Gold scores '+sheet(s).faces[0]+'. '+count+(count===1?' skull.':' skulls.')+(count?(exposed?' A skull ends the run.':s.nudges?' Use a nudge to escape a skull.':s.lives?' You can start a lost floor over.':' A relic takes the skull.'):''))
 // what a further spin risks is news for after the count
 if(!anim||anim.previewOnly||anim.unlocked){
  alert.className=(exposed?'exposed':'')+(count?'':' gone')
  if(count)markup(alert,skullIcon+'<span><b>'+count+'/16</b> '+text+'</span>')
 }
 warning.hidden=!!spin||(!escape&&!bustAt)
 if(!warning.hidden)markup(warning,skullIcon+'<b>'+(escape?'Skull!':'Run over')+'</b><small>'+(escape?'Nudge to escape':s.nudges?'Target out of reach':'No nudges left')+'</small>')
 $('game').classList.toggle('trapped',!warning.hidden)
}
$('suits').innerHTML=suits.map((name,i)=>'<button data-id="'+i+'" class="bet">'+suit(i)+'<b>'+name+'</b><span class="odds"></span></button>').join('')
$('help').innerHTML=icon('help');$('settings').innerHTML=icon('settings')
let voyageChart
function sceneFor(s){
 const boarding=crossing(s)&&(s.phase==='draft'||shuffling)
 const chart=chartOf(s)
 const sea=!!chart||boarding
 $('game').classList.toggle('blacktide',sea)
 audioBus.voyage(sea)
 orb.voyage(!!chart)
 // treasure lies on the wheels of the sea, and wherever a relic puts it
 const dial=dialOf(s),marks=marksAtSea.filter(([id])=>dial?.[id]?.length)
 $('game').classList.toggle('marked',!!marks.length)
 markup($('seaKey'),marks.map(([id,label,desc])=>'<span title="'+label+'">'+badgeFor(id)+toned(desc)+'</span>').join(''))
 if(chart===voyageChart)return
 voyageChart=chart
 $('game').classList.toggle('kraken',!!chart?.kraken)
 if(!chart)return
 markup($('voyageTitle'),'<span>'+chart.name+'</span>')
}
// The relics of the settings preview are always in stock
const stock=()=>hold('run',[...new Set([...plates([...state.rel,'small','echo','hunt'],atSea(state)),emblem(state)])])
function update(){
 // relics that see ahead tell where the next spin stops
 if(!busy()&&!screenName&&isDealt(state)&&state.phase==='ready'&&sheet(state).veiled)state=glimpse(state)
 const s=state
 if(stocked)stock()
 guide.watch(state,deck)
 sceneFor(s);risk(s);updateCash(s)
 if(!anim)react.level(energy(s))
 $('game').classList.toggle('secured',secured(s)&&!spin&&(!anim||anim.unlocked))
 $('game').classList.toggle('soft',soft)
 markup($('sound'),icon(audioBus.config.enabled?'sound':'muted'))
 $('sound').setAttribute('aria-pressed',String(audioBus.config.enabled))
 if(!anim)paintBank(s.bank)
 const lamps=pips(s),left=spin&&!spin.nudge?lamps.left-lamps.next:lamps.left
 labelText($('remaining'),left+' spin'+(left===1?'':'s')+' left')
 markup($('pips'),Array.from({length:lamps.all},(_,i)=>'<i class="'+(i<left?'':'spent')+'"></i>').join(''))
 const loadout=s.rel.join()
 if(loadout!==slotKey){
  slotKey=loadout
  const count=s.rel.length
  labelText($('relics').firstElementChild,'Relics · '+count)
  $('relics').setAttribute('aria-label','View inventory · '+count+' relics and playstyle')
  $('relics').setAttribute('aria-keyshortcuts','I')
  $('slots').innerHTML=Array.from({length:Math.max(5,count)},(_,i)=>{
   const id=s.rel[i]
   if(!id)return '<span class="slot"></span>'
   const {name,lines}=card(id)
   const tip=[name+' · '+tiers[rarity(id)],...lines.map(line=>line.text)].join('&#10;').replaceAll('"','&quot;')
   return '<span class="slot have grade g'+rarity(id)+'" data-relic="'+id+'" title="'+tip+'">'+relic(id)+'</span>'
  }).join('')
  $('slots').style.setProperty('--columns',count>5?Math.ceil(count/2):5)
 }
 const mode=isDealt(s)?card(s.style):styles[s.style]
 $('game').style.setProperty('--tone',tone(s))
 $('style').setAttribute('aria-label','Playstyle · '+mode.name)
 if(styleKey!==s.style){
  styleKey=s.style
  $('style').title=[mode.name,...(mode.lines?.map(line=>line.text)??[mode.desc])].join('\n')
  $('style').dataset.relic=s.style
  $('style').innerHTML=prize(mode.model??mode.art)+'<span><small></small><b style="--n:'+mode.name.length+'">'+mode.name+'</b><i></i></span>'
 }
 const label=$('style').lastElementChild
 labelText(label.firstElementChild,!isDealt(s)&&readyStyle(s)?'Choose style':'Playstyle')
 markup(label.lastElementChild,toned(status(s)))
 $('style').disabled=$('stats').disabled=busy()
 const odds=outlooks(s)
 Array.from($('suits').children).forEach((el,i)=>{
  el.setAttribute('aria-pressed',String(i===s.boost));labelText(el.lastElementChild,odds[i].open?about(odds[i].pays):'Rests')
  el.disabled=busy()||s.phase!=='ready'||!odds[i].open
 })
 const steer=canNudge(s)&&!busy()?moves(s):[]
 markup($('nudgeInfo'),icon('nudge')+'<b>Nudge</b><i>×'+s.nudges+'</i>')
 if(steer.length)markup($('steer'),steering(steer,s.nudges))
 // the buttons that go keep their words until they have faded
 $('nudges').classList.toggle('open',!!steer.length)
 $('steer').inert=!steer.length;$('nudgeInfo').inert=!!steer.length
 let text=spin?(spin.nudge?'NUDGE':'SPINNING'):anim&&!anim.unlocked&&!bustAt?(anim.previewOnly?'PREVIEW':'COUNTING'):s.phase==='escape'?'ESCAPE':s.phase==='chance'?'NUDGE':s.phase==='ready'?(awake.length&&secured(s)?'RISK IT':'SPIN'):'CONTINUE'
 S.disabled=busy()
 S.classList.toggle('long',text.length>6);labelText($('spintext'),text)
 markup($('hint'),spin?(spin.nudge?'Shifting':'Good luck'):bustAt?'Skull':busy()?(anim.previewOnly?'Preview · Esc to close':anim.chain.length?'Relic chain':anim.plan.loss?'Losing chips':'Collecting chips'):s.phase==='escape'?'A / D to dodge · Space for best':s.phase==='chance'?'Last chance · Take the best nudge':s.phase!=='ready'?'Press Space to continue':secured(s)?(awake.length>hazards.length?'<kbd>F</kbd> to bank · A spin wakes '+(awake.length-hazards.length)+' more':'<kbd>F</kbd> to bank · Spin for more'):s.fate>=0?'Next stop · '+fmt(sheet(s).faces[s.fate])+(awake.includes(s.fate)?' · Skull':''):'Press <kbd>Space</kbd> to spin')
 save()
}
function choose(i){
 if(screenName||dialog||busy()||state.phase!=='ready')return
 if(!outlooks(state)[i].open){sound('reject',.26);return}
 state.boost=i;sound(['hearts','diamonds','spades'][i],.44,(i-1)*.32);update()
 keys.suit(i,sheet(state).kinds,state.idx,awake)
 if(!isDealt(state)&&state.style===3&&state.last>=0&&state.last!==i)keys.style()
 react.touch($('suits').children[i]);react.hit(.39,['#ff3589','#31dfff','#da6eff'][i])
}
function roll(dir=0){
 if(screenName||dialog||busy())return
 if(threatened(state)&&!dir){
  const best=moves(state).filter(m=>m.valid).sort((a,b)=>b.bank-a.bank)[0]
  if(!best)return
  dir=best.d
 }
 if(dir&&(!canNudge(state)||!moves(state).some(m=>m.d===dir&&m.valid))){sound('reject',.26);return}
 if(!dir&&state.phase!=='ready'){show(state.phase);return}
 // a relic may carry the wheel on, so the rules say where it comes to rest
 const outcome=dir?shove(state,dir):launch(state),index=outcome.idx
 keys.stop()
 const snd=audioBus.start()
 const {turns,duration}=floorTempo(state,fast,soft)
 const way=Math.sign(dir),far=wrap(way*(index-state.idx))||16
 const p=dir?{span:way*far,ticks:Array.from({length:far},(_,i)=>.154+.21*i/far),duration:soft?.24:.48}:motion(state.idx,index,turns,duration)
 spin={...p,outcome,from:ang,to:index,nudge:!!dir,start:now(),idx:0,kick:-2}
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
 if(dir)snd?.nudge(way)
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
 const {left,next}=pips(state)
 if(dir)keys.nudge(way)
 else keys.spent(left-next,next)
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
 hud.classList.remove('counting','preview','losing')
 $('game').classList.remove('deposit','stacking')
 for(const node of document.querySelectorAll('.slot.proc'))node.classList.remove('proc')
 orb.clear();surge.clear();paintBank(state.bank)
}
// Two cards that belong together share a name once they bring a good part of the target in one go
function linked(r,award){
 if(!isDealt(state)||award*4<targetFor(state))return r.link
 const by=id=>r.steps.some(e=>e.id===id)
 return guide.pairs(state).find(({a,b})=>by(a)&&by(b))?.name??''
}
function payout(t,old,r,award,previewOnly=false){
 const s=state
 r={...r,link:previewOnly?r.link:linked(r,award)}
 const victory=!previewOnly&&old<targetFor(s)&&s.bank>=targetFor(s)
 const jackpot=r.i===0&&!r.spared,big=jackpot||victory||r.points>=300
 const kind=tier(r,victory,!previewOnly&&s.phase==='lost',award),gone=award<0
 const revealRate=previewOnly?1:floorTempo(s,fast,soft).revealRate
 const plan=tally(award,previewOnly?false:fast,soft,revealRate)
 const chain=chainPlan(r,plan.fast,revealRate)
 const goal=targetFor(s)
 const marks=milestones(old,goal,plan,previewOnly)
 const lamps=previewOnly?[]:contacts(old,goal,plan)
 const last=chain.steps.filter(e=>e.source.length).at(-1)
 const style=r.flash?emblem(s):null
 const icons=[style??last?.icon[0]??(jackpot?8:[10,11,12,8][symbol(r.i)]),r.link?16:last&&style!==null?last.icon[0]:victory?8:1]
 if(atSea(s)&&!previewOnly){
  icons[0]=treasureBase+(jackpot?1:[6,3,5][symbol(r.i)])
  icons[1]=finalFloor(s)?treasureBase+5:last?.icon[0]??treasureBase
 }
 const tag=r.link||r.flash||(chain.length?chain.steps.length+' HIT'+(chain.steps.length>1?'S':''):jackpot?'Gold star':victory?'Floor clear':r.hit?'Match ×'+r.mult:'')
 const title=gone?'Chips lost':r.spared?'Spared!':previewOnly&&award===3200?'Supernova!':!previewOnly&&s.phase==='won'?'Seas conquered!':!previewOnly&&atSea(s)&&jackpot?'Treasure!':!previewOnly&&s.phase==='passage'?'Set sail!':jackpot?'Jackpot!':victory?'Floor clear!':!award?'No chips':r.nudged?'Nudged!':r.hit?'Suit match!':r.points>=500?'Mega win!':big?'Big win!':'Chips!'
 const formula=fmt(r.base)+' × '+r.mult+(r.bonus?' + '+fmt(r.bonus):'')
 // a short formula where it tells the whole story, else what the wheel showed
 // or, for a loss, the step that took the most
 const thief=gone&&chain.steps.filter(e=>e.total<e.from).sort((a,b)=>a.total-a.from-b.total+b.from)[0]
 const line=previewOnly?'PREVIEW':thief?thief.name+' '+thief.sign:r.spared?'A relic took the skull':r.nudged?fmt(r.points)+' − '+fmt(r.points-award):!isDealt(s)||r.base*r.mult+r.bonus===award?formula:fmt(r.n)+' on the wheel'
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
 anim.light=awardCues(accent,r.i,plan,chain.steps,kind==='out'||gone)
 anim.reveal=(stamp)=>{
  hud.classList.toggle('losing',gone)
  if(gone)react.hit(.86,'#b3121f')
  else{
   settle=stamp;lastWin=big?1:award?.58:0
   react.hit(kind==='royal'?1.04:.56,'#ffcb3d')
  }
  $('game').classList.remove('stacking')
  if(award>0)fx.burst(stamp,jackpot?4:big?2.45+.19*plan.rank:r.hit?1.8:1,soft)
  if(kind&&!soft)surge.show(stamp,{kind,style:flair(s),tag,icons,plan},plan.hold+plan.flight*.77)
  $('result').textContent=previewOnly?'Preview. No chips awarded.':title+' '+signed(award)+' '+line
 }
 $('result').className='orbOnly';$('result').textContent=''
 if(chain.length)$('game').classList.add('stacking')
 orb.show({suit:symbol(r.i),value:signed(award).replaceAll(',',''),headline:title,sub:line},plan,chain)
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
 if(s.prev.spared){sound('secure',.5);react.hit(1.1,'#5bffda')}
 if(!s.prev.nudged&&s.windfall?.turn===s.turn)surprise(s.windfall.kind,audioBus,react,soft)
 const effects=audioBus.start(),dial=dialOf(s)
 if(dial&&!s.prev.spared){
  const mark=markAt(dial,s.idx)
  if(atSea(s)&&s.idx===0||mark==='cannon')effects?.cannon(.47)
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
  for(const arrow of $('steer').querySelectorAll('button:enabled'))react.touch(arrow)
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
   if(step&&(step.id===state.style||['prism','burnout','mirror'].includes(step.id)))keys.style()
   for(const node of document.querySelectorAll('.slot.have')){
    const active=!!step?.source.includes(node.dataset.relic)
    node.classList.toggle('proc',active)
    if(active)keys.proc(node)
   }
   if(step&&time<0)$('result').textContent=step.name+' '+step.sign+' = '+(step.total<0?signed(step.total):fmt(step.total))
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
  react.hit(.42+.062*plan.rank,plan.loss?'#ff3f35':'#ffe26f')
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
   if(ctr.done&&rises(state,a.old,state.bank)&&!finalFloor(state)){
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
 guide.tick()
 if(lobby!=='choose'&&!boarding)render(soft?0:t,screenName?(soft?.06:t*.105):ang,soft?0:kick,soft?0:heat,soft?0:flash,soft?0:win,beat,mouse,screenName?[]:hazards??[],!soft&&spin&&!document.hidden?flair(state):-1,state.heat,dialOf(state),screenName?-1:state.fate??-1)
 const pirate=$('game').classList.contains('blacktide')
 coast(t,mouse,soft,pirate?(atSea(state)?state.floor:0):-1,heat,beat)
 react.tick(t,beat,heat);fx.paint(t,dt,heat,beat,soft,boarding||!!lobby)
 const camera=surge.tick(t,counter);orb.tick(counter,camera)
 marquee(t,dt,heat,win,soft,pirate,boarding?$('landfall'):null,lobby==='choose')
 prizeFrame(t,soft)
 requestAnimationFrame(frame)
}
// Which card of an album is looked at, and which pages hold a pack
let looked='',filter=-1,shuffling=false,again=false,armed='',claimEnd=0,bellDemo=0
const context=()=>({s:state,config:audioBus.config,choir,fast,soft,filter,looked,pending:shuffling,again,practice:!!parked,
 menu:!!screenName,older:!isDealt(state)&&isActive(state,started),get pairs(){return isDealt(state)?guide.pairs(state):[]}})
// Puts the next pack on the table. Mostly it was drawn and worked out while the floor was played,
// otherwise the cards stay face down until the first one knows its figures
const PATIENCE=1500
function dealPack(covered=false){
 const s=state,from=s.run,gone=()=>state!==s||s.run!==from
 if(!isDealt(s)){draft(s);show('draft');return}
 // behind the tide nobody waits at an empty table
 const late=covered?0:setTimeout(()=>{shuffling=true;show('draft')},80)
 return guide.pack(s).then(async cards=>{
  if(!cards.length)cards=draw(s,sheet(s).rank)
  if(!gone()){
   const next={...s,met:[]}
   offer(next,cards)
   await Promise.race([guide.figures(next),new Promise(done=>setTimeout(done,PATIENCE))])
  }
  clearTimeout(late)
  const placed=shuffling
  shuffling=false
  if(gone())return
  offer(s,cards);show('draft',{placed:placed||covered,wait:covered})
 })
}
const page=glider($('sheet'))
function show(what,table={}){
 if(spin||bustAt||!pages[what]&&!['clear','passage'].includes(what))return
 if(dialog==='debug')audioBus.stopTest()
 if(anim){
  if(!anim.previewOnly&&!anim.unlocked)return
  announce(anim,Infinity,now(),playAward)
  render.reset?.();anim=null;resetMeter();audioBus.start()?.cancelMeter();update()
 }
 $('result').className='';$('result').textContent=''
 surge.clear();orb.clear()
 const s=state
 if(what==='clear'){dealPack();return}
 if(what==='passage'){
  // Keep the last Neon payout on its own stage. A reload during the
  // crossing resumes here until the exact three offers have been saved.
  dialog='passage';medal.clear();focusLayer();save()
  crossTide(soft,covered=>{
   if(state!==s)return
   audioBus.start()?.cannon(.44)
   audioBus.start()?.aboard('landfall',.47,1,0,.18)
   return dealPack(covered)
  },()=>{const own=pack;setTimeout(()=>own?.begin(),soft?0:700)})
  return
 }
 const boarding=what==='draft'&&crossing(s),dealing=what==='draft'||what==='sample',dealt=isDealt(s)
 if(boarding)sceneFor(s)
 $('modal').classList.toggle('crossing',boarding)
 if(pack){pack.cancel();pack=null}
 if(what==='won')sound('win',.75)
 else if(!dealing&&what!=='lost'&&what!==dialog)sound(['relics','credits'].includes(what)?'open':what,.42)
 const {head,sub='',body,back=true,css='',hint}=pages[what](context()),sheetNode=$('sheet')
 const open=!$('modal').hidden&&!boarding,same=dialog===what
 dialog=what
 const move=page.turn(css,(back?'<button class="close" aria-label="Close" data-action="close">'+icon('close')+'</button>':'')+
  (sub?'<h3>'+sub+'</h3>':'')+'<h2 class="heading" id="modalHeading">'+head+'</h2>'+body,{open,same,soft})
 $('modal').hidden=false;fitLabels()
 if(what==='relics'){
  const selected=sheetNode.querySelector('.inventory .tile[aria-pressed=true]')
  if(selected)selected.scrollIntoView({block:'nearest'})
 }
 focusLayer()
 if(dealt)guide.open(sheetNode,s,dealing?'':looks(what==='gallery'?what:'relics',s,looked,filter),'with your relics')
 if(dealing)fitHand(sheetNode)
 armed=''
 if(dealing&&!shuffling)openHand(what==='sample',boarding,{calm:boarding,...table},hint)
 else if(!dealing)sheetNode.querySelector('button')?.focus({preventScroll:true})
 move()
 save()
}
// Long texts make a page a little smaller, so that its buttons stay in sight
function fitHand(node){
 node.style.removeProperty('--fit')
 const over=(node.scrollHeight+node.offsetHeight-node.clientHeight)/node.offsetHeight
 if(over>1&&innerWidth>1.1*innerHeight)node.style.setProperty('--fit',(.996/over).toFixed(3))
}
// Cards that lay on the table before the last pick are not dealt a second time
function openHand(preview,boarding,table,hint){
 const node=$('sheet'),hand=preview?previewHand:state.choices,skip=node.querySelector('[data-action=skip]')
 pack=openPack(node,hand,audioBus,{fast,soft,preview,early:boarding,...table,hint,
  turned:id=>{if(!guide.at)guide.point(id)},
  done(){
   if(skip)skip.hidden=true
   const reroll=node.querySelector('[data-action=reroll]')
   if(reroll)reroll.disabled=false
   for(const b of node.querySelectorAll('[data-preview]'))b.disabled=false
   if(!preview)node.querySelector('.face').focus({preventScroll:true})
  }})
 if(boarding&&!pack.ready)skip?.focus({preventScroll:true})
}
function take(id){
 if(dialog!=='draft'||!pack)return
 if(!pack.ready&&crossing(state))pack.skip()
 if(!pack.ready)return
 medal.clear();pick(state,id);again=state.phase==='draft';if(!again)hazards=null
 react.relic(id);sound('advance',.37)
 if(again){show('draft',{laid:true});return}
 guide.leave();close(false)
 keys.floor()
 audioBus.start()?.accent('insert',.49,1+.083*rarity(id))
 if(atSea(state))ang=state.idx*step
 if(finalFloor(state))audioBus.start()?.aboard('kraken',.57)
 else if(atSea(state))audioBus.start()?.aboard('eight',.68)
 const grantsNow=grants(state.rel)
 const cards=grantsNow.map(g=>({id:g.id,sign:g.sign}))
 if(!cards.find(g=>g.id===id))cards.unshift({id,sign:''})
 const span=fast?.64:.97
 $('result').innerHTML=cards.map(({id,sign},i)=>'<div class="claimed" style="--span:'+span+'s;--at:'+i*span+'s">'+relic(id)+'<b>'+card(id).name+(sign?' <span class="gain">'+sign+'</span>':'')+'</b></div>').join('')
 $('result').className='show'
 settle=now();lastWin=.42;claimEnd=settle+span*cards.length+.11
 fx.burst(settle,1.5,soft)
 audioBus.start()?.collect(grantsNow.map(g=>({...g,at:cards.findIndex(c=>c.id===g.id)*span+.16})))
}
// Looks at another card of the open album
function look(id){
 const node=$('sheet')
 if(node.querySelector('.tile[aria-pressed=true]')?.dataset.action==='look-'+id)return
 looked=id
 const frame=node.querySelector('.album .mount'),before=[...frame.children].at(-1)
 page.part(()=>{
  frame.innerHTML=mount(state,id)
  if(soft||!before)return
  // the next card comes up over the last one
  before.classList.add('under');before.inert=true;frame.prepend(before)
  frame.lastElementChild.animate([{opacity:0},{opacity:1}],{duration:170,easing:'ease-out'}).finished.then(()=>before.remove(),()=>before.remove())
 },soft)
 for(const tile of node.querySelectorAll('.tile'))tile.setAttribute('aria-pressed',String(tile.dataset.action==='look-'+id))
 if(isDealt(state))guide.point(id)
 sound('inspect',.34);react.relic(id,.24)
}
function close(cue=true){
 if(dialog==='debug')audioBus.stopTest()
 if(pack){pack.cancel();pack=null}
 if(cue)sound('close',.39)
 dialog='';shuffling=false;$('modal').hidden=true;$('modal').classList.remove('crossing')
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
 if(pack){pack.cancel();pack=null}
 screenName=name;returnTo=from;choice=''
 medal.clear()
 $('secret').hidden=true
 $('result').className='';$('result').textContent=''
 $('game').dataset.lobby=name
 if(name==='choose')audition()
 else foyer.innerHTML=front(state,isActive(state,started),icon('sound'))
 foyer.hidden=false;refreshSound();focusLayer();fitLabels()
 if(from)sound(name==='home'?'open':'style',.46)
}
// The three playstyles of the next run. They turn over once, and wait face up after that
function audition(){
 foyer.innerHTML=picker(deck?.choices??[],isActive(state,started));fitLabels()
 if(!deck)return
 guide.open(foyer,deck,'','')
 pack=openPack(foyer,deck.choices,audioBus,{fast,soft,early:true,laid:next.seen,done(){
  foyer.querySelector('[data-door=skip]').hidden=true
  if(!next.seen){next.seen=true;save()}
  if(!choice)foyer.querySelector('.face').focus({preventScroll:true})
 }})
}
function enterGame(fresh){
 if(fresh){
  if(!deck?.choices.includes(choice))return
  state=startRun(state,deck.run,choice);started=true;ang=0
  next={seed:0,seen:false};deck=null;looked='';again=false;guide.leave();shuffle()
  sound('restart',.47);audioBus.start()?.collect()
  settle=now();lastWin=.42;react.hit(.81,tone(state))
 }else sound('advance',.44)
 if(pack){pack.cancel();pack=null}
 screenName='';returnTo='';hazards=null
 delete $('game').dataset.lobby
 foyer.hidden=true;foyer.textContent=''
 focusLayer();update();fitLabels()
 if(fresh)keys.floor()
 if(!['ready','chance','escape'].includes(state.phase))show(state.phase)
}
function selectCard(id,focus=false){
 choice=id
 for(const node of foyer.querySelectorAll('.face')){
  const own=node.dataset.action==='pick-'+id
  node.setAttribute('aria-pressed',String(own))
  if(own&&focus)node.focus({preventScroll:true})
 }
 foyer.querySelector('.launch').disabled=false
 react.relic(id)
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
 state=parked.state;started=parked.started;parked=null;hazards=null;ang=state.idx*step
 $('game').classList.remove('practice')
 $('stats').querySelector('.runTitle').textContent='Run score'
 update()
}
function door(action){
 if(!screenName||dialog)return
 if(action==='skip')pack?.skip()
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
// Pointing at a card, or moving the focus to it, shows what it goes with
let finger=false,aiming=0
const DWELL=110
function regard(e){
 clearTimeout(aiming)
 const action=e.target.closest?.('.face:enabled')?.dataset.action
 if(dialog==='draft'&&pack&&isDealt(state)&&action?.startsWith('take-')&&!(e.type==='pointerover'&&e.pointerType==='touch')){
  // on its way to the window the pointer crosses other cards, which must not change what it shows
  if(e.type==='pointerover'&&guide.at)aiming=setTimeout(()=>{if(dialog==='draft')guide.point(action.slice(5))},DWELL)
  else guide.point(action.slice(5))
 }
}
document.addEventListener('pointerover',regard)
document.addEventListener('focusin',regard)
document.addEventListener('pointerdown',e=>{finger=e.pointerType==='touch'},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(e.target===$('modal')&&!['draft','passage','won','lost'].includes(dialog)){close();return}
 if(!b)return
 if(b.dataset.door){door(b.dataset.door);return}
 if(b===S){if(!e.detail)switchFX.tap();roll();return}
 if(b.id==='cash'){leaveFloor();return}
 if(b.dataset.lens){guide.turn(b.dataset.lens);sound('inspect',.26);return}
 if(b.dataset.preview){
  if(dialog==='draft'&&pack?.ready){
   armed=''
   guide.point(b.dataset.preview)
   sound('inspect',.34)
   $('sheet').querySelector('.dealhint').textContent='Preview only · Choose a card to take it'
  }
  return
 }
 if(b.dataset.filter!==undefined){
  filter=+b.dataset.filter
  sound('toggleOn',.37,0,1+filter*.094);show('gallery');return
 }
 if(b.id==='sound'){mute();return}
 if(b.dataset.id){choose(+b.dataset.id);return}
 if(b.dataset.nudge){roll(+b.dataset.nudge);return}
 if(spin||(anim&&!anim.previewOnly&&!anim.unlocked))return
 const action=b.dataset.action||b.id
 if(action.startsWith('pick-')){selectCard(action.slice(5));return}
 if(action.startsWith('look-')){look(action.slice(5));return}
 if(action==='relics'&&!dialog)looked=e.target.closest('.slot.have')?.dataset.relic??''
 if(action==='gallery'&&dialog==='relics')filter=-1
 // a dealt playstyle stays for the whole run, so its key shows what it does
 if(action==='style'&&isDealt(state)){looked=state.style;show('relics');return}
 if(action.startsWith('mode-')&&readyStyle(state)){setStyle(state,+action.slice(5));close(false);keys.style();sound('collect',.53);react.hit(.826,tone(state));audioBus.start()?.collect();return}
 if(action.startsWith('take-')){
  const id=action.slice(5)
  // a finger can't point, so its first tap shows what goes with the card
  if(finger&&isDealt(state)&&pack?.ready&&armed!==id&&!e.target.closest('.claim')){
   armed=id;guide.point(id);sound('inspect',.34)
   $('sheet').querySelector('.dealhint').textContent='Tap again to take it'
   return
  }
  take(id);return
 }
 if(action==='skip'){pack?.skip();return}
 if(action==='reroll'&&dialog==='draft'&&pack?.ready){sound('reroll',.54);dealPack();return}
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
 if(action==='revive'&&state.lives){
  state=revive(state);guide.leave();close(false);keys.floor()
  sound('restart',.47);react.hit(.81,tone(state))
  return
 }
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
  if(dialog==='draft'&&/^[1-9]$/.test(k)){
   const face=$('sheet').querySelectorAll('.face')[k-1]
   if(face&&!face.disabled){finger=false;face.click()}
  }
  return
 }
 if(screenName){
  if(k==='escape'){screenName==='choose'?door('back'):show('settings');return}
  if(screenName==='choose'){
   const ids=deck?.choices??[],to=/^[1-9]$/.test(k)?k-1:{arrowleft:ids.indexOf(choice)-1,arrowright:ids.indexOf(choice)+1}[k]
   if(to!==undefined){
    e.preventDefault()
    const id=ids.at(to%ids.length),face=[...foyer.querySelectorAll('.face')].find(f=>f.dataset.action==='pick-'+id)
    if(face&&!face.disabled)selectCard(id,true)
    return
   }
   if((k===' '||k==='enter')&&pack&&!pack.ready){e.preventDefault();pack.skip();return}
  }
  if(k===' '||k==='enter'){
   const button=e.target.closest?.('button')
   // a card that is not picked yet takes the key itself
   if(!button||button.dataset.action==='pick-'+choice){e.preventDefault();foyer.querySelector('.launch').click()}
  }
  return
 }
 if(k==='f'){leaveFloor();return}
 if(k==='i'){$('relics').click();return}
 if(k==='s'){$('style').click();return}
 if(k===' '){e.preventDefault();if(!busy())switchFX.tap();roll()}
 if(['1','2','3'].includes(k))choose(+k-1)
 if(k==='a'||k==='arrowleft')roll(-1)
 if(k==='d'||k==='arrowright')roll(1)
 if(k==='escape')show('settings')
})
update();lobby('home');shuffle()
let stocked=false
// What this save can show soonest comes first, the sea stage last
function* wings(){
 yield ()=>shorten()
 yield* prizeFrame.prepare([emblem(state),...state.rel.map(piece)])
 const chain=chainPlan(example())
 yield ()=>{stocked=true;return stock()}
 if(!soft){
  const plan=tally(900)
  yield* fx.rehearse(()=>!foyer.hidden)
  yield* surge.rehearse(plan)
  for(const order of [chain,chainPlan([])])yield* orb.rehearse(plan,order)
  const loss=tally(-450)
  yield* surge.rehearse(loss)
  yield* orb.rehearse(loss,{...chain,steps:chain.steps.map(step=>({...step,sign:'−300',total:-150}))})
 }
 yield* rehearsePages($('game'),()=>!foyer.hidden&&!dialog)
 // locked buttons have a look of their own, first seen when a spin starts
 yield async()=>{
  if(foyer.hidden)return
  for(const key of document.querySelectorAll('#console button,#right button'))key.disabled=true
  await painted();await painted()
  update()
 }
 for(const i of names.keys())yield ()=>{if(i<urls.length)strip(i);return still(i)}
 yield* render.prepare?.()??[]
 yield marquee.prepare
 yield* coast.prepare?.()??[]
 yield* audioBus.prepare()
}
ahead(wings()).then(()=>performance.mark('ready'))
requestAnimationFrame(frame)
