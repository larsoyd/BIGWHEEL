import {rehearsePages} from './backstage.js'
import {shorten} from './skins.js'
import {crossTide,ready} from './crossing.js'
import {entrance} from './entrance.js'
import {fill} from './slots.js'
import {carrier,rest,withdraw} from './carry.js'
import {room} from './shaded.js'
import {caption,glider,veil} from './glide.js'
import * as flow from './flow.js'
import {follow} from './curve.js'
import {atSea,chartOf,crossing,finalFloor,marksAtSea,markAt} from './blacktide.js'
import {badgeFor} from './seaDial.js'
import {front,picker} from './lobby.js'
import {isActive,startRun,practiceRun} from './session.js'
import {CARDS,actFor,actOf,nearest,sight,taken} from './acts.js'
import {earned,floorOf,foretold,refusal,rim,stopped} from './spoken.js'
import {fitLabels} from './lettering.js'
import {hush,surprise} from './windfall.js'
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
import {fortune} from './chance.js'
import {errand} from './desk.js'
import {store} from './store.js'
import {begin,lay,offer,pack as draw,sail,settle as adopt} from './dealt.js'
import {gauges,isDealer} from './house.js'
import {kindOf,sill,tallies,threat} from './ways.js'
import {canNudge,card,cashOut,draft,glimpse,goals,guarantee,isDealt,launch,newRun,pick,rarity,readyStyle,recover,revive,secured,setStyle,sheet,shove,skulls,styles,suits,symbol,targetFor,threatened,tiers} from './run.js'
import {about,bets,danger,isOver,moves,onWheel,outlooks,perk,pips,rises,status,steering} from './hud.js'
import {looks,mount,pages,place as floorName} from './pages.js'
import {scout} from './scout.js'
import {want} from './foundry.js'
import {lean,signed,toned} from './signs.js'
import {dialOf} from './dial.js'
import {bearing} from './bearing.js'
import {flick,motion,push,step,floorTempo} from './motion.js'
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
function icon(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[id]+'</svg>'}
import {ahead,painted} from './ready.js'
import urls,{hold,still,strip} from './sheets.js'
import {piece,plates,chainPlan,example,grants,activeSteps,scoreLight,treasureBase,unit,exitDuration} from './chain.js'
const relic=id=>prize(card(id).model)
const models=ids=>want(ids.map(id=>card(id).model))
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
 if(cue.kind==='clear')say(floorName(state)+' cleared.')
 audioBus.start()?.milestone(cue,delay,state.floor)
 medal.show(cue,delay,state.floor+1,soft)

}
const surge=showtime(),orb=bonus(),audioBus=audio(),fx=makeFX(cabinetWave),desktop=location.protocol==='game:'
// The desktop version keeps what is saved in memory for a while unless it is told to write it down
const records=store(()=>localStorage,()=>{if(desktop)fetch('./keep',{method:'POST'}).catch(()=>{})})
let started=false,screenName='home'
// The next run is dealt ahead. The same three playstyles wait until it starts
const AGE=1
let next={seed:0,seen:false},deck=null,choice=''
// The game can ask for less motion than the system does, and never for more
const system=matchMedia('(prefers-reduced-motion: reduce)')
let choir=true,state=newRun(),asked=false,soft=system.matches,fast=false
try{
 const data=records.load()
 if(data?.state){
  state=recover(data);started=isActive(state,data.started);choir=data.choir??true;asked=!!data.soft;soft=asked||system.matches;fast=!!data.fast
  audioBus.config.enabled=data.config?.enabled!==false;audioBus.config.music=data.config?.music!==false
  // the playstyles that were seen under older rules are dealt anew
  if(Number.isSafeInteger(data.next?.seed)&&data.next.seed>0)next={seed:data.next.seed,seen:!!data.next.seen&&data.next.age===AGE}
 }
}catch{}
let parked=null
function save(){
 if(!records.save({started:parked?.started??started,state:parked?.state??spin?.outcome??state,choir,fast,soft:asked,next:{...next,age:AGE},config:audioBus.config}))location.reload()
}
// Without a save the run is gone with the page, so the browser asks first
if(!desktop)addEventListener('beforeunload',e=>{if(!records.safe&&isActive(state,started)&&!parked)e.preventDefault()})
let render=display($('wheel'),!soft),ang=state.idx*step,lastTime=0,spin=null,settle=-3,dialog='',lastWin=0,anim=null
flow.calm(soft)
const accent=(...args)=>{if(!soft&&!document.hidden)render.cue?.(...args)}
document.addEventListener('visibilitychange',()=>{flow.seen(!document.hidden);render.reset?.()})
// The skulls on the wheel, and those that the next spin has to miss
let pack=null,hazards=null,awake=[],bustAt=0
const guide=scout(),nextPack=errand(),nextRun=errand()
const coast=waterfront($('sky'))
const react=reactions(audioBus,()=>soft)
const sound=audioBus.ui
// Whatever runs ends in the pose that it aims for, and what starts from now on is calm
function quiet(){
 soft=asked||system.matches;flow.calm(soft);render.enable?.(!soft);update()
}
system.addEventListener('change',()=>{quiet();if(dialog==='settings')show('settings')})
const stage=entrance($('wheel'),react.place),carry=carrier($('carry'),prizeFrame.lift)
function shuffle(){
 const {best,wins}=state
 if(!next.seed)next={seed:fortune(),seen:false}
 const {seed}=next
 nextRun.run({work:()=>Promise.race([guide.deal(seed),patience()]),done(words){
  deck=words?.length?begin(words,best,wins):sail(seed,best,wins)
  guide.watch(state,deck);models(deck.choices)
  if(screenName==='choose'&&!dialog)audition()
 }})
}
function leaveFloor(){
 audioBus.start()?.accent('latch',.51);cashOut(state);sound('bank',.53);react.hit(.72,'#ffb800');show(state.phase)
}
// These fragments have no other writers. Preserve their live elements
// across score ticks, including focus and any in-flight key animation.
const fragments=new WeakMap()
// What goes on, for a player who hears it
function say(text){
 const line=document.createElement('p')
 line.textContent=text;$('told').append(line)
 if($('told').childElementCount>5)$('told').firstElementChild.remove()
}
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
const {now}=flow
// the pull that a share of .08 a frame has at 180 Hz
const PULL=15
const mouse={x:0,y:0},target={x:0,y:0},gaze={x:flow.chaser(PULL),y:flow.chaser(PULL)}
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
 if(!spin)markup($('rim'),rim(s,hazards??[]).map(text=>'<li>'+text+'</li>').join(''))
 // what a further spin risks is news for after the count
 if(!anim||anim.previewOnly||anim.unlocked){
  alert.className=(exposed?'exposed':'')+(count?'':' gone')
  if(count)markup(alert,skullIcon+'<span><b>'+count+'/16</b> '+text+'</span>')
 }
 warning.hidden=!!spin||(!escape&&!bustAt)
 if(!warning.hidden)markup(warning,skullIcon+'<b>'+(escape?'Skull!':'Run over')+'</b><small>'+(escape?'Nudge to escape':s.nudges?'Target out of reach':'No nudges left')+'</small>')
 $('game').classList.toggle('trapped',!warning.hidden)
}
$('suits').innerHTML=bets
$('help').innerHTML=icon('help');$('settings').innerHTML=icon('settings')
let voyageChart
function sceneFor(s){
 const boarding=crossing(s)&&(['draft','route'].includes(s.phase)||shuffling)
 const chart=chartOf(s)
 const sea=!!chart||boarding
 $('game').classList.toggle('blacktide',sea)
 audioBus.voyage(sea)
 orb.voyage(!!chart)
 // treasure lies on the wheels of the sea, and wherever a relic puts it
 const dial=dialOf(s),marks=marksAtSea.filter(([id])=>dial?.[id]?.length)
 $('game').classList.toggle('marked',!!marks.length)
 if(sea||marks.length)markup($('seaKey'),marks.map(([id,label,desc])=>'<span title="'+label+'">'+badgeFor(id)+toned(desc)+'</span>').join(''))
 if(chart===voyageChart)return
 voyageChart=chart
 $('game').classList.toggle('kraken',!!chart?.kraken)
 if(!chart)return
 markup($('voyageTitle'),'<span>'+chart.name+'</span>')
}
function fillSlot(node,id){
 const {name,lines}=card(id)
 node.dataset.relic=id;node.className='slot have grade g'+rarity(id)
 node.title=[name+' · '+tiers[rarity(id)],...lines.map(line=>line.text)].join('\n')
 node.innerHTML=relic(id)
}
// Where a thing that was taken belongs: a relic in its slot, a way on the plate of the floor
const slotOf=id=>state.house===id?$('house'):$('slots').querySelector('[data-relic="'+id+'"]')
// The picture of a taken card goes on to its slot, which shows its own from then on
function toSlot(flight,id){
 flight.to(()=>rest(slotOf(id).querySelector('.art')),{scale:1/room,span:fast?.34:.46,done(){
  const slot=slotOf(id)
  slot.classList.remove('awaited');flight.land();keys.pop(slot,1.42)
 }})
}
// The relics of the settings preview are always in stock
const stock=()=>hold('run',[...new Set([...plates([...state.rel,'small','echo','hunt'],atSea(state)),emblem(state)])])
function update(){
 keepFocus()
 // relics that see ahead tell where the next spin stops
 if(!busy()&&!screenName&&isDealt(state)&&state.phase==='ready'&&sheet(state).veiled){
  state=glimpse(state)
  if(state.fate>=0)say(foretold(state))
 }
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
 const row=$('pips')
 while(row.children.length>lamps.all)row.lastChild.remove()
 while(row.children.length<lamps.all)row.append(document.createElement('i'))
 Array.from(row.children).forEach((lamp,i)=>lamp.classList.toggle('spent',i>=left))
 const loadout=s.rel.join()
 if(loadout!==slotKey){
  slotKey=loadout
  const count=s.rel.length
  labelText($('relics').firstElementChild,'Relics · '+count)
  $('relics').setAttribute('aria-label','View inventory · '+count+' relics and playstyle')
  fill($('slots'),s.rel,fillSlot)
 }
 const mode=isDealt(s)?card(s.style):styles[s.style]
 $('game').style.setProperty('--tone',tone(s))
 $('style').setAttribute('aria-label',['Playstyle',mode.name,status(s)].filter(Boolean).join(' · '))
 if(styleKey!==s.style){
  styleKey=s.style
  $('style').title=[mode.name,...(mode.lines?.map(line=>line.text)??[mode.desc])].join('\n')
  $('style').dataset.relic=s.style
  $('style').innerHTML=prize(mode.model??mode.art)+'<span><small></small><b style="--n:'+mode.name.length+'">'+mode.name+'</b><i></i></span>'
 }
 const label=$('style').lastElementChild
 labelText(label.firstElementChild,!isDealt(s)&&readyStyle(s)?'Choose style':'Playstyle')
 markup(label.lastElementChild,toned(status(s)))
 $('style').disabled=$('stats').disabled=$('house').disabled=busy()
 house(s);counters(s)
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
 tipped();tip();giveFocus()
 save()
}
// The rules of this floor beside those of the run, for as long as there are any
function house(s){
 const node=$('house'),own=isDealt(s)&&!isOver(s)&&s.house
 node.hidden=!own
 if(!own)return
 markup(node,sill(s));node.classList.toggle('foe',isDealer(own))
 node.setAttribute('aria-label',[kindOf(own),card(own).name,threat(s)].filter(Boolean).join(' · '))
}
// What the rules make the player keep count of. What stands below makes room
const SWING=228
function counters(s){
 const kept=isDealt(s)&&!isOver(s)?gauges(s):{},{pressure}=kept,rows=tallies(kept),valve=$('valve'),table=$('tallies'),[needle]=valve.firstElementChild.children
 const lay=()=>{valve.hidden=!pressure;table.hidden=!rows}
 if(valve.hidden===!!pressure||table.hidden===!!rows)flow.flip([$('nudges'),$('danger')],lay,{span:.24})
 if(rows)markup(table,rows)
 if(!pressure)return
 const {n,all,opens}=pressure
 valve.disabled=busy()||!opens;valve.setAttribute('aria-pressed',String(!!s.valve))
 labelText(valve.querySelector('b'),!pressure.valve?'Pressure':s.valve?'Valve is open':'Open the valve')
 labelText(valve.querySelector('small'),n+' of '+all+(pressure.valve?' pressure':''))
 flow.move(needle,{turn:SWING*(n/all-.5)},{span:soft?0:.5,slow:true})
}
// A key that is locked while the wheel turns loses the focus, and gets it back once it is free
let locked=null
const reached=node=>node?.matches('button:enabled')&&node.checkVisibility()&&!node.closest('[inert]')
function keepFocus(){
 const own=document.activeElement
 if(!screenName&&!dialog&&busy()&&own!==document.body)locked=own
}
function giveFocus(){
 if(!locked||busy())return
 if(!screenName&&!dialog&&[document.body,locked].includes(document.activeElement))react.focus(reached(locked)?locked:S)
 locked=null
}
// The line under the key, unless it tells for a moment why something was not taken
let tipped=()=>{}
function tip(){
 const s=state
 markup($('hint'),spin?(spin.nudge?'Shifting':'Good luck'):bustAt?'Skull':busy()?(anim.previewOnly?'Preview · Esc to close':anim.chain.length?'Relic chain':anim.plan.loss?'Losing chips':'Collecting chips'):s.phase==='escape'?'A / D to dodge · Space for best':s.phase==='chance'?'Last chance · Take the best nudge':s.phase!=='ready'?'Press Space to continue':secured(s)?(awake.length>hazards.length?'<kbd>F</kbd> to bank · A spin wakes '+(awake.length-hazards.length)+' more':'<kbd>F</kbd> to bank · Spin for more'):s.fate>=0?'Next stop · '+fmt(sheet(s).faces[s.fate])+(awake.includes(s.fate)?' · Skull':''):'Press <kbd>Space</kbd> to spin')
}
function choose(i){
 state.boost=i;sound(['hearts','diamonds','spades'][i],.44,(i-1)*.32);update()
 keys.suit(i,sheet(state).kinds,state.idx,awake)
 if(!isDealt(state)&&state.style===3&&state.last>=0&&state.last!==i)keys.style()
 react.touch($('suits').children[i]);react.hit(.39,['#ff3589','#31dfff','#da6eff'][i])
}
// The next spin lets the pressure out, or keeps it
function vent(){
 state.valve=!state.valve
 const open=outlooks(state)
 if(!open[state.boost].open)state.boost=open.findIndex(suit=>suit.open)
 sound(state.valve?'open':'close',.44);update();react.touch($('valve'));react.hit(.3,'#ffb22d')
 say(state.valve?'The valve is open for the next spin.':'The valve is shut.')
}
function roll(dir=0){
 if(threatened(state)&&!dir){
  const best=moves(state).filter(m=>m.valid).sort((a,b)=>b.bank-a.bank)[0]
  if(!best)return
  dir=best.d
 }
 if(!dir&&state.phase!=='ready'){show(state.phase);return}
 // a relic may carry the wheel on, so the rules say where it comes to rest
 const outcome=dir?shove(state,dir):launch(state),index=outcome.idx
 keys.stop()
 const snd=audioBus.start()
 const {turns,duration}=floorTempo(state,fast,soft)
 const way=Math.sign(dir),p=dir?push(state.idx,index,way,soft?.24:.48):motion(state.idx,index,turns,duration)
 heading.grip(p.duration)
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
 if(dir)snd?.nudge(way,p.ticks)
 else{
  if(secured(state)){
   snd?.accent('risk',.54);react.touch($('danger'));react.hit(.72,'#ff4539')
  }
  snd?.spin(p.ticks,p.duration)
 }
 if(spin.outcome.left===0&&!dir)sound('last',.26,0,1,.28)
 if(!anim)resetMeter()
 parade?.skip()
 if($('result').className==='show')settlePlate()
 update()
 const {left,next}=pips(state)
 if(dir)keys.nudge(way)
 else keys.spent(left-next,next)
}
// The figures of the score shrink into their plate as they get longer
const figures={}
flow.through(figures,({em,grow})=>{$('score').style.fontSize=em+'em';$('score').style.setProperty('--grow',grow)})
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
  flow.move(figures,{em:size,grow:(runScore>=100000?4.11:runScore>=10000?4.81:5.18)/size-1},{span:.18})
 }
 const text=fmt(runScore),balance=fmt(sum),target='/ '+fmt(goal)
 if($('score').textContent!==text)$('score').textContent=text
 if($('bank').textContent!==balance)$('bank').textContent=balance
 if($('goal').textContent!==target)$('goal').textContent=target
 meter.paint(sum,goal)
}
// The plate that the count has raised and lit
const plate={},lights=['hit','focus','active']
const lit=()=>Object.fromEntries(lights.map(name=>[name,[+$('stats').style.getPropertyValue('--'+name)||0,0,0]]))
flow.through(plate,values=>{for(const name of lights)$('stats').style.setProperty('--'+name,values[name])})
function resetMeter(){
 if(screenName&&!stage.at)visit(screenName)
 flow.move(plate,{hit:0,focus:0,active:0},{pose:lit(),span:.26,done(){$('stats').classList.remove('counting','preview','losing')}})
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
 flow.move(plate,{hit:0,focus:0,active:0},{span:0})
 hud.classList.remove('losing');hud.classList.add('counting');hud.classList.toggle('preview',previewOnly)
 const clock=flow.playhead(audioBus.start()?.counter(plan,chain,show))
 // Auto-open the pack after the award is readable. Player inputs stay
 // unlocked from the very first tick exactly as they do for a regular win.
 const auto=['clear','passage','won'].includes(s.phase)
 const tail=auto&&marks.length?Math.max(room,marks[0].at+marks.reduce((v,m)=>v+m.span,0)-plan.end-.14):room
 anim={old,plan,chain,clock,marks,lamps,goal,previewOnly,victory,previous:energy(s,old),stop:chain.length+plan.end+tail,room}
 anim.light=awardCues(accent,r.i,plan,chain.steps,kind==='out'||gone)
 anim.reveal=(stamp,late)=>{
  hud.classList.toggle('losing',gone)
  if(gone)react.hit(.86,'#b3121f',late)
  else{
   settle=stamp;lastWin=big?1:award?.58:0
   react.hit(kind==='royal'?1.04:.56,'#ffcb3d',late)
  }
  $('game').classList.remove('stacking')
  if(award>0)fx.burst(stamp,jackpot?4:big?2.45+.19*plan.rank:r.hit?1.8:1,soft)
  if(kind&&!soft)surge.show(stamp,{kind,style:flair(s),tag,icons,plan},plan.hold+plan.flight*.77)
  $('result').textContent=previewOnly?'Preview':title+' '+signed(award)+' '+line
  say(previewOnly?'Preview. No chips awarded.':earned(s,award))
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
 say(stopped(s))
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
 if(!s.prev.nudged&&s.windfall?.turn===s.turn)say('Hidden bonus. '+surprise(s.windfall.kind,audioBus,react,soft))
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
// The plate with the name of a relic goes out when something else begins
function settlePlate(){
 if($('result').className==='show'){$('result').className='leaving';claimEnd=now()+.15}
 else if($('result').className!=='leaving'){$('result').className='';$('result').textContent=''}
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
 const elapsed=a.elapsed=outro?outro.from+(a.stop-outro.from)*unit((t-outro.t)/outro.duration):Math.max(a.elapsed??0,a.clock())
 const time=elapsed-chain.length,rate=outro?(a.stop-outro.from)/outro.duration:1,late=at=>(elapsed-at)/rate
 if(elapsed>=a.stop){
  finish()
  return null
 }
 a.light(elapsed)
 const ctr=readout(plan,time)
 const met=ctr.index&&late(chain.length+plan.ticks[ctr.index-1].at)
 ctr.elapsed=elapsed;ctr.outro=outro?unit((t-outro.t)/outro.duration):0
 if(chain.length&&time<.15){
  const step=activeSteps(chain,elapsed).at(-1)?.step
  if(step!==a.current){
   a.current=step
   if(step)react.hit(.55+.55*step.strength,accents[(step.sample+1)%4],late(step.at))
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
  a.reveal(t-late(chain.length),late(chain.length));a.reveal=null
  for(const node of document.querySelectorAll('.slot.proc'))node.classList.remove('proc')
 }
 if(ctr.index&&!a.unlocked){
  a.unlocked=true;update()
  if(!a.previewOnly&&state.prev){
   if(state.prev.hit)keys.pop($('suits').children[state.boost].querySelector('.odds'),1.36)
   if(state.prev.flash||state.prev.hit)keys.style()
   if(!spin)for(const button of $('nudges').querySelectorAll('button.good'))keys.pop(button,1.065)
  }
  react.hit(.42+.062*plan.rank,plan.loss?'#ff3f35':'#ffe26f',met)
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
    react.level(next);react.hit(.42+next*.17,accents[next],met)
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
// In the title the wheel turns by itself. Life is the clock of all that moves for no reason
const DRIFT=.105,EASE=7
const glow={title:flow.chaser(EASE,1)}
let life=0,lag=0,pace=soft?0:1,spare=soft?.06:0,loud=0
const heading=bearing($('wheel'),()=>screenName?[spare+life*DRIFT,pace*DRIFT]:[ang,0])
let previousHeat,previousBeat
function frame(ms){
 flow.frame(ms)
 const t=flow.shownAt(),gone=t-lastTime,dt=Math.min(.09,gone)
 lastTime=t
 pace=follow(pace,soft?0:1,EASE,gone);lag+=(1-pace)*gone;life=t-lag
 if(bustAt&&t>=bustAt){bustAt=0;update();show('lost')}
 let heat=0,kick=0
 if(spin){
  let elapsed=t-spin.start,u=Math.max(0,Math.min(1,elapsed/spin.duration))
  while(spin.idx<spin.ticks.length&&elapsed>=spin.ticks[spin.idx]){
   spin.kick=spin.ticks[spin.idx++]
   const met=spin.kick/spin.duration
   if(met>.69||spin.nudge)react.hit(.115+.232*met,'#ffa42b',elapsed-spin.kick)
  }
  kick=flick(elapsed-spin.kick,(spin.ticks[spin.idx]??Infinity)-elapsed)*Math.sign(spin.span)
  ang=spin.from+Math.sign(spin.span)*step*spin.turned(u)
  heat=spin.nudge?.18*Math.sin(Math.PI*u):Math.min(1,Math.sin(Math.PI*u)**.73*1.16)
  if(u===1){if(anim)finish();land(t)}
 }
 heat=Math.max(heat,glow.title(stage.at==='home'&&!soft?1:0)*(.23+.08*Math.sin(life*2.7)))
 const counter=anim?advance(t):null
 if(['show','leaving'].includes($('result').className)&&t>claimEnd){$('result').className='';$('result').innerHTML=''}
 const beatTime=audioBus.beat(),beat=loud=soft||beatTime===null?follow(loud,0,EASE,gone):Math.pow(1-Math.max(0,beatTime%1),4)
 const flash=Math.max(0,1-(t-settle)/.73),win=lastWin*Math.max(0,1-(t-settle)/1.77)
 for(const way of ['x','y'])mouse[way]=gaze[way](soft?0:target[way])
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
 // Attract mode is visual only. It never advances the player's wheel or RNG
 const lobby=stage.at,boarding=['draft','route'].includes(dialog)&&crossing(state),away=lobby==='choose'&&opened&&!stage.rolling
 guide.tick()
 if(!away&&!boarding)render(life,heading.shown(),soft?0:kick,soft?0:heat,soft?0:flash,soft?0:win,beat,mouse,screenName?[]:hazards??[],!soft&&spin&&!document.hidden?flair(state):-1,state.heat,dialOf(state),screenName?-1:state.fate??-1)
 const pirate=$('game').classList.contains('blacktide')
 coast(t,mouse,soft,pirate?(atSea(state)?state.floor:0):-1,heat,beat)
 react.tick(t,beat,heat);fx.paint(t,dt,heat,beat,soft,boarding||!!lobby)
 const camera=surge.tick(t,counter);orb.tick(counter,camera)
 marquee(t,dt,heat,win,soft,pirate,boarding?$('landfall'):null,away)
 prizeFrame(t,soft)
 requestAnimationFrame(frame)
}
// Which card of an album is looked at, and which pages hold a pack
let looked='',filter=-1,shuffling=false,again=false,armed='',claimEnd=0,bellDemo=0
const context=()=>({s:state,config:audioBus.config,choir,fast,soft,filter,looked,pending:shuffling,again,practice:!!parked,
 menu:!!screenName,system:system.matches,get ahead(){return isDealt(state)?guide.ahead(state):[]},older:!isDealt(state)&&isActive(state,started),get pairs(){return isDealt(state)?guide.pairs(state):[]}})
// Puts the next pack on the table. Mostly it was drawn and worked out while the floor was played,
// otherwise the cards stay face down until the first one knows its figures
const PATIENCE=1500,SWEEP=.34,patience=()=>new Promise(done=>setTimeout(done,PATIENCE))
function dealPack(covered=false){
 const s=state,from=s.run,fits=()=>state===s&&s.run===from
 // the hand that is given back leaves the table before the next one comes
 const old=[...$('sheet').querySelectorAll('.leaf:not(.past) .pocket')],swept=dialog==='draft'&&!!pack?.ready
 if(swept){
  pack.cancel();pack=null
  for(const node of $('sheet').querySelectorAll('.leaf:not(.past) :is(.synergy>*'+(s.reroll>1?'':',[data-action=reroll]')+')'))flow.move(node,{seen:0},{span:.6*SWEEP})
  old.forEach((node,i)=>{node.inert=true;flow.move(node,{x:-.3*innerWidth,y:-.12*innerHeight,turn:-16,seen:0},{span:SWEEP-.03*i,delay:.03*i,slow:true})})
 }
 const cleared=swept&&!soft?new Promise(done=>flow.timeline(flow.after(flow.wait(SWEEP),flow.cue(done)))):null
 if(!isDealt(s)){draft(s);Promise.resolve(cleared).then(()=>{if(fits()&&s.phase==='draft')show('draft',{swept})});return}
 return nextPack.run({
  fits,
  // behind the tide nobody waits at an empty table
  late:covered||swept?null:()=>{shuffling=true;show('draft')},wait:80,
  async work(wanted){
   let cards=await Promise.race([guide.pack(s),patience()])
   if(!wanted())return
   if(!cards?.length)cards=draw(s,sheet(s).rank)
   const next={...s,met:[]}
   offer(next,cards)
   await Promise.race([Promise.all([guide.figures(next),models(next.choices)]),patience()])
   await cleared
   return cards
  },
  done(cards){
   const placed=shuffling&&dialog==='draft'
   shuffling=false
   offer(s,cards)
   // with no card left to choose from, the ways come next
   if(s.phase==='route')return void toWays()
   show('draft',{placed:placed||covered,wait:covered,swept})
  }
 })
}
// Lays out the ways to the next floor. Mostly they are known by the time the last card is picked
function toWays(){
 const s=state,from=s.run
 return nextPack.run({
  fits:()=>state===s&&s.run===from,wait:80,
  late(){shuffling=true;show('route')},
  async work(){
   const cards=await guide.roads(s),next={...s}
   lay(next,cards.length?cards:undefined)
   await Promise.race([Promise.all([guide.figures(next),models(next.choices)]),patience()])
   return next.run
  },
  done(run){
   const placed=shuffling
   shuffling=false;adopt(s,run);show('route',{placed,laid:!placed})
  }
 })
}
const page=glider($('sheet')),curtain=veil($('modal'),$('sheet'))
// What has to be there before the tide goes out
const harbor={
 cards:()=>!!pack&&dialog==='draft',letters:()=>document.fonts.status==='loaded',scene:()=>soft||!$('sky').querySelector('canvas')||$('sky').lastElementChild.dataset.stage==='blacktide',
 icons:()=>[...$('sheet').querySelectorAll('.leaf:not(.past) canvas[data-model]')].every(node=>node.lastPaint!==undefined)
}
// The news of the other shore rises beside the cards, once the tide is off it
const arrive=(panel,span)=>panel&&flow.move(panel,{seen:1,y:0},{from:{seen:0,y:.03*innerHeight},span})
function show(what,table={}){
 if(spin||bustAt||!pages[what]&&!['clear','passage'].includes(what))return
 if(dialog==='debug')audioBus.stopTest()
 if(anim){
  if(!anim.previewOnly&&!anim.unlocked)return
  announce(anim,Infinity,now(),playAward)
  render.reset?.();anim=null;resetMeter();audioBus.start()?.cancelMeter();update()
 }
 parade?.skip()
 settlePlate();surge.clear();orb.clear()
 const s=state
 if(what==='clear'){dealPack();return}
 if(what==='route'&&!s.choices.length&&!shuffling){toWays();return}
 if(what==='passage'){
  // Keep the last Neon payout on its own stage. A reload during the
  // crossing resumes here until the exact three offers have been saved.
  dialog='passage';medal.clear();focusLayer();save()
  crossTide(()=>{
   if(state!==s)return
   audioBus.start()?.cannon(.44)
   audioBus.start()?.aboard('landfall',.47,1,0,.18)
   return Promise.resolve(dealPack(true)).then(()=>ready(harbor,1.5,painted,now)).then(late=>{if(late?.length)console.warn('[tide] late='+late.join())})
  },()=>{
   const own=pack,panel=$('sheet').querySelector('.arrival')
   flow.later(soft?0:.35,()=>arrive(panel,.6));flow.later(soft?0:.7,()=>own?.begin())
  })
  return
 }
 const boarding=['draft','route'].includes(what)&&crossing(s),onTable=['draft','route','sample'].includes(what),dealt=isDealt(s)
 if(boarding)sceneFor(s)
 $('modal').classList.toggle('crossing',boarding)
 if(pack){pack.cancel();pack=null}
 if(what==='won')sound('win',.75)
 else if(!onTable&&what!=='lost'&&what!==dialog)sound(['relics','credits'].includes(what)?'open':what,.42)
 const {head,sub='',body,back=true,css='',hint}=pages[what](context()),sheetNode=$('sheet')
 // one that is still on its way out counts as open
 const open=!curtain.gone&&!boarding,same=dialog===what
 if(!dialog)opener=document.activeElement
 dialog=what
 const landed=sheetNode.querySelector('.arrival'),waiting=[...sheetNode.querySelectorAll('.leaf:not(.past) .blank .turn')].map(bobbing)
 // what stays on the page goes to its new place, and keys that are new come up in theirs
 const stays=new Map(open&&same?[...sheetNode.querySelectorAll('.leaf:not(.past) :is(.synergy,.dealer>*)')].map(node=>[node,flow.spot(node)]):[])
 const move=page.turn(css,(back?'<button class="close" aria-label="Close" data-action="close">'+icon('close')+'</button>':'')+
  (sub?'<h3>'+sub+'</h3>':'')+'<h2 class="heading" id="modalHeading">'+head+'</h2>'+body,{open,same:same&&(!onTable||!!table.laid||!!table.swept||!!waiting.length)})
 // the tide covers the harbor page, and the pages of the cabinet's works take longer
 curtain.up(boarding?{span:0}:sheetNode.querySelector('.checks,.deck')?{span:.42,slow:true}:{});fitLabels()
 const panel=sheetNode.querySelector('.leaf:not(.past) .arrival')
 if(panel&&panel!==landed)table.wait?flow.move(panel,{seen:0,y:.03*innerHeight},{span:0,gently:true}):arrive(panel,.6)
 if(what==='relics'){
  const selected=sheetNode.querySelector('.inventory .tile[aria-pressed=true]')
  if(selected)selected.scrollIntoView({block:'nearest'})
 }
 focusLayer()
 if(dealt)guide.open(sheetNode,s,onTable?'':looks(what==='gallery'?what:'relics',s,looked,filter))
 if(onTable||dealt)fitHand(sheetNode)
 armed=''
 if(onTable&&!shuffling)openHand(what==='sample',boarding,{calm:boarding,lying:waiting,...table},hint)
 else if(!onTable)sheetNode.querySelector('button')?.focus({preventScroll:true})
 move()
 // the ways come up side by side, there is nothing to turn over
 if(what==='route'&&table.laid)sheetNode.querySelectorAll('.leaf:not(.past) .pocket').forEach((node,i)=>flow.move(node,{seen:1,y:0},{from:{seen:0,y:.05*innerHeight},span:.4,delay:.09*i}))
 for(const [node,was] of stays)if(node.isConnected)flow.settle(node,was,{as:node.nodeName==='P'?'text':'box',span:.34})
 if(stays.size)for(const node of sheetNode.querySelectorAll('.leaf:not(.past) .dealer>*'))flow.move(node,{seen:1},{...!stays.has(node)&&{from:{seen:0}},span:.2})
 save()
}
// Long texts make a page a little smaller, so that its buttons stay in sight
// Measured without a scroll bar, which would take width from the cards and so change their height
function fitHand(node){
 let fit=1
 node.style.removeProperty('--fit');node.style.overflow='hidden'
 for(let k=0;k<9&&innerWidth>1.1*innerHeight;k++){
  const over=(node.scrollHeight+node.offsetHeight-node.clientHeight)/node.offsetHeight
  if(over<=1)break
  fit*=.996/over;node.style.setProperty('--fit',fit.toFixed(3))
 }
 node.style.removeProperty('overflow')
}
// Cards that lay on the table before the last pick are not dealt a second time
function openHand(preview,boarding,table,hint){
 const node=$('sheet'),hand=preview?previewHand:state.choices,skip=node.querySelector('[data-action=skip]')
 pack=openPack(node,hand,audioBus,{fast,soft,preview,early:boarding,...table,hint,
  turned:id=>{if(!guide.at)guide.point(id)},
  done(){
   if(skip&&table.laid)skip.remove()
   else if(skip){skip.inert=true;flow.move(skip,{seen:0},{span:.16})}
   const reroll=node.querySelector('[data-action=reroll]')
   if(reroll)reroll.disabled=false
   const button=node.querySelector('[data-take]')
   if(button)button.disabled=false
   if(!preview)node.querySelector('.face').focus({preventScroll:true})
  }})
 if(boarding&&!pack.ready)skip?.focus({preventScroll:true})
}
let parade=null
function take(id){
 if(!pack.ready)pack.skip()
 parade?.skip()
 const way=dialog==='route',hand=()=>[...$('sheet').querySelectorAll('.leaf:not(.past) .hand .pocket')],key=node=>node.querySelector('.face').dataset.action
 const art=$('sheet').querySelector('.leaf:not(.past) [data-action="take-'+id+'"] :is(.medal,.portal) .art')
 const spots=new Map(hand().map(node=>[key(node),flow.spot(node)])),own=hand().find(node=>key(node)==='take-'+id),flight=art&&!soft?carry.take(art):null
 nextPack.cancel()
 medal.clear();pick(state,id);again=state.phase==='draft';const ahead=state.phase==='route';if(!again&&!ahead)hazards=null
 react.relic(id);sound('advance',.37)
 // the picture is on its way there, or comes up where it belongs
 const expect=()=>{if(flight)slotOf(id).classList.add('awaited');else flow.move(slotOf(id).querySelector('.art'),{seen:1},{from:{seen:0},span:.2})}
 if(again){
  own.inert=true;show('draft',{laid:true});update();expect();say(card(id).name+' is yours. Take one more.')
  withdraw(own,spots.get('take-'+id),$('sheet').querySelector('.leaf:not(.past) .table'))
  for(const node of hand())flow.settle(node,spots.get(key(node)),{span:.34})
  if(flight)toSlot(flight,id)
  return
 }
 if(ahead){
  own.inert=true;show('route');update();expect();say(card(id).name+' is yours.')
  if(flight)toSlot(flight,id)
  return
 }
 guide.leave();close(false);expect();say((way?card(id).name+'. ':card(id).name+' is yours. ')+floorOf(state))
 keys.floor()
 audioBus.start()?.accent('insert',.49,1+.083*rarity(id))
 if(atSea(state))heading.face(()=>{ang=state.idx*step})
 if(finalFloor(state))audioBus.start()?.aboard('kraken',.57)
 else if(atSea(state))audioBus.start()?.aboard('eight',.68)
 const grantsNow=grants(state.rel)
 const cards=grantsNow.map(g=>({id:g.id,sign:g.sign}))
 if(!cards.find(g=>g.id===id))cards.unshift({id,sign:''})
 const span=fast?.64:.97,turn=cards.findIndex(c=>c.id===id)
 $('result').innerHTML=cards.map(({id,sign},i)=>'<div class="claimed" style="--span:'+span+'s;--at:'+i*span+'s">'+relic(id)+'<b>'+card(id).name+(sign?' <span class="gain">'+sign+'</span>':'')+'</b></div>').join('')
 $('result').className='show'
 settle=now();lastWin=.42;claimEnd=settle+span*cards.length+.11
 if(flight){
  // the picture stops at the plate that says its name, and goes on when that one goes
  const plate=$('result').children[turn]
  plate.classList.add('awaited');plate.style.animation='none'
  const stop=rest(plate.querySelector('.art'));plate.style.removeProperty('animation')
  flight.to(()=>stop,{turn:-5,span:fast?.26:.36})
  parade=flow.timeline(flow.after(flow.wait((turn+.74)*span),flow.cue(()=>toSlot(flight,id))))
 }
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
  // the next card comes up over the last one
  if(!before)return
  before.classList.add('under');before.inert=true;frame.prepend(before)
  flow.move(frame.lastElementChild,{seen:1},{from:{seen:0},span:.17,done(){before.remove()}})
 })
 for(const tile of node.querySelectorAll('.tile'))tile.setAttribute('aria-pressed',String(tile.dataset.action==='look-'+id))
 if(isDealt(state))guide.point(id)
 if(node.scrollHeight>node.clientHeight)fitHand(node)
 sound('inspect',.34);react.relic(id,.24)
}
function close(cue=true){
 if(dialog==='debug')audioBus.stopTest()
 if(pack){pack.cancel();pack=null}
 if(cue)sound('close',.39)
 dialog='';shuffling=false;curtain.down()
 focusLayer()
 update()
 if(!screenName)react.focus(reached(opener)?opener:S)
}
let returnTo='',opener=null
const foyer=$('lobby')
function focusLayer(){
 for(const e of $('game').children){
  e.inert=dialog?e.id!=='modal':screenName?e!==foyer:e===foyer
 }
}
function refreshSound(){
 const key=foyer.querySelector('[data-door=sound]')
 if(key){key.innerHTML=icon(audioBus.config.enabled?'sound':'muted');key.setAttribute('aria-pressed',String(audioBus.config.enabled))}
}
function lobby(name,from=''){
 nextPack.cancel();render.reset?.()
 keys.stop();medal.clear();hush();settlePlate()
 if(pack){pack.cancel();pack=null}
 parade?.skip()
 heading.face(()=>{
  if(!screenName)spare=ang-life*DRIFT
  screenName=name;visit(name)
 })
 returnTo=from;choice=''
 if(from&&name==='home')react.focus(foyer.querySelector(':scope>:not([inert]) .launch'))
 if(from)sound(name==='home'?'open':'style',.46)
}
// Brings in a page of the foyer, or the cabinet when it has no name
function visit(name){
 const active=isActive(state,started),bring=stage.go(name,!name?'':name==='choose'?picker(deck?.choices??[],active):front(state,active,icon('sound'),records.note))
 refreshSound();focusLayer();fitLabels()
 if(name==='choose'&&deck)audition()
 bring()
}
// The three playstyles of the next run. They turn over once, and wait face up after that
function audition(){
 const table=foyer.querySelector('.hand'),waiting=[...table.querySelectorAll('.blank .turn')],lying=waiting.map(bobbing)
 if(waiting.length){
  const fresh=document.createElement('div')
  fresh.innerHTML=picker(deck.choices,isActive(state,started))
  table.replaceChildren(...fresh.querySelector('.hand').children);fitLabels()
 }
 guide.open(foyer,deck,'','')
 pack=openPack(foyer,deck.choices,audioBus,{fast,soft,early:true,laid:next.seen,placed:!!waiting.length,lying,done(){
  const skip=foyer.querySelector('[data-door=skip]')
  skip.inert=true;flow.move(skip,{seen:0},{span:.16})
  if(!next.seen){next.seen=true;save()}
  if(!choice)foyer.querySelector('.face').focus({preventScroll:true})
 }})
}
// How high a waiting card stands, and how fast it goes
function bobbing(node){
 const height=()=>new DOMMatrix(getComputedStyle(node).transform).m42,[wave]=node.getAnimations(),at=height()
 if(!wave)return [at,0]
 wave.currentTime+=1
 return [at,(height()-at)*1000]
}
function enterGame(fresh){
 let flight=null
 if(fresh){
  if(!deck?.choices.includes(choice))return
  const art=foyer.querySelector('[data-action="pick-'+choice+'"] .medal .art')
  if(art&&!soft)flight=carry.take(art)
  state=startRun(state,deck.run,choice);started=true
  next={seed:0,seen:false};deck=null;looked='';again=false;guide.leave();shuffle()
  sound('restart',.47);audioBus.start()?.collect()
  settle=now();lastWin=.42;react.hit(.81,tone(state))
 }else sound('advance',.44)
 if(pack){pack.cancel();pack=null}
 heading.face(()=>{
  if(fresh)ang=0
  screenName='';returnTo='';hazards=null
  visit('')
 })
 update();fitLabels();react.focus(S)
 if(fresh){keys.floor();say(floorOf(state))}
 if(flight){
  const key=$('style')
  key.classList.add('awaited')
  flight.to(()=>rest(key.querySelector('.art')),{span:.6,done(){key.classList.remove('awaited');flight.land();keys.style()}})
 }
 // the cabinet is seen first, then the page that the run was saved on
 if(!['ready','chance','escape'].includes(state.phase))flow.later(soft?0:.18,()=>{if(!screenName&&!dialog)show(state.phase)})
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
 nextPack.cancel()
 if(dialog)close(false)
 parked??={state,started}
 state=practiceRun(floor);started=true;heading.face(()=>{ang=0})
 $('game').classList.add('practice')
 $('stats').querySelector('.runTitle').textContent='Debug score'
 medal.clear();hush();settlePlate();render.reset?.();keys.stop()
 enterGame(false);keys.floor()
 audioBus.start()?.aboard(floor===5?'kraken':'landfall',.45)
}
function endPractice(){
 if(!parked)return
 state=parked.state;started=parked.started;parked=null;hazards=null;heading.face(()=>{ang=state.idx*step})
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
 else if(action==='quit'&&desktop)window.close()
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
const places={draft:3,route:3,passage:4,won:5,lost:5,ports:6,debug:7,sample:10}
const hand=()=>[...document.querySelectorAll((dialog?'#sheet>.leaf:not(.past)':'#lobby>:not([inert])')+' .pocket:not([inert]) .face:enabled')]
// Where the player is and what is offered there
function around(){
 const s=state,place=screenName&&anim?.previewOnly?9:dialog?places[dialog]??8:screenName==='choose'?2:+!!screenName
 if(place)return sight({place,cards:hand().length,picked:place===2&&deck?deck.choices.indexOf(choice)+1:0,open:pack?.ready,rolls:dialog==='draft'&&s.reroll,lives:s.lives})
 const [hearts,diamonds,spades]=outlooks(s).map(suit=>suit.open),ways=canNudge(s)?moves(s).filter(way=>way.valid).map(way=>way.d):[]
 return sight({place,free:!busy(),ready:s.phase==='ready',hearts,diamonds,spades,left:ways.includes(-1),right:ways.includes(1),farLeft:ways.includes(-2),farRight:ways.includes(2),safe:secured(s),vents:isDealt(s)&&s.phase==='ready'&&gauges(s).pressure?.opens})
}
const deeds={
 2:()=>roll(-1),3:()=>roll(1),4:()=>choose(0),5:()=>choose(1),6:()=>choose(2),7:leaveFloor,8:()=>pack?.skip(),9:()=>door(foyer.querySelector(':scope>:not([inert]) .launch').dataset.door),
 10:()=>door('back'),11:()=>close(),12:()=>show('settings'),16:()=>show('debug'),17(){sound('reroll',.54);dealPack()},19:()=>roll(-2),20:()=>roll(2),21:vent,
 1(node,pointed){if(!pointed)switchFX.tap();roll()},
 13(node){if(!dialog)looked=node?.closest('.slot.have')?.dataset.relic??'';show('relics')},
 // a dealt playstyle stays for the whole run, so its key shows what it does
 14(){if(isDealt(state)){looked=state.style;show('relics')}else show('style')},
 15(){mute();if(['settings','debug'].includes(dialog))show(dialog)},
 18(){
  state=revive(state);guide.leave();close(false);keys.floor()
  sound('restart',.47);react.hit(.81,tone(state));say(floorOf(state))
 }
}
// Whatever a player does comes through here, by key, mouse or finger
function act(n,node=null,pointed=false){
 const seen=around()
 if((n<10||n>16)&&!taken(seen,n)){refuse(seen,n);return}
 if(n<=CARDS){deeds[n](node,pointed);return}
 const id=hand()[n-CARDS-1].dataset.action.slice(5)
 if(dialog)take(id)
 else selectCard(id,!node)
}
// What the wheel does not take is heard, seen under its key and told
function refuse([place,flags],n){
 if(place||!(flags&1)&&n!==7)return
 sound('reject',.26)
 if(!(flags&1))return
 const why=refusal(state,n)
 tipped();markup($('hint'),why);react.touch($('hint'));say(why)
 tipped=flow.later(1.6,tip)
}
// The key that a finger meant, if nothing else lies under the finger, not even a locked key
function missed({clientX,clientY}){
 if(!finger||document.elementFromPoint(clientX,clientY)?.closest('button,#wheel'))return
 const seen=node=>{const r=node.getBoundingClientRect();return node.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}
 return nearest([...document.querySelectorAll('button')].filter(node=>reached(node)&&seen(node)),clientX,clientY)
}
document.addEventListener('pointerover',regard)
document.addEventListener('focusin',regard)
document.addEventListener('pointerdown',e=>{finger=e.pointerType==='touch'},true)
document.addEventListener('click',e=>{
 const b=e.target.closest('button')??missed(e)
 if(!b&&e.target===$('modal')&&!['draft','route','passage','won','lost'].includes(dialog)){close();return}
 if(!b)return
 const own=b.dataset.action?.match(/^take-(.+)/)?.[1]
 // a finger can't point, so its first tap shows what goes with the card
 if(own&&finger&&isDealt(state)&&pack?.ready&&armed!==own&&!b.matches('[data-take]')&&hand().length>1){
  armed=own;sound('inspect',.34)
  if(dialog==='draft')guide.point(own)
  caption($('sheet').querySelector('.dealhint'),dialog==='route'?'Tap again to go this way':'Tap again to take it')
  return
 }
 const n=actOf(b,hand())
 if(n){act(n,e.target,!!e.detail);return}
 if(b.dataset.door){door(b.dataset.door);return}
 if(b.dataset.lens){guide.turn(b.dataset.lens);sound('inspect',.26);return}
 if(b.dataset.filter!==undefined){
  filter=+b.dataset.filter
  sound('toggleOn',.37,0,1+filter*.094);show('gallery');return
 }
 if(spin||(anim&&!anim.previewOnly&&!anim.unlocked))return
 const action=b.dataset.action||b.id
 if(action.startsWith('look-')){look(action.slice(5));return}
 if(action==='gallery'&&dialog==='relics')filter=-1
 if(action.startsWith('mode-')&&readyStyle(state)){setStyle(state,+action.slice(5));close(false);keys.style();sound('collect',.53);react.hit(.826,tone(state));audioBus.start()?.collect();return}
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
  flow.later(.72,()=>{b.disabled=false;b.textContent='Test bell'})
  return
 }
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
  if(screenName)visit('')
  const amount=action==='demo'?500:3200
  const r=action==='chain'?example():{points:amount,i:0,base:amount,mult:1,details:[]}
  payout(now(),state.bank,r,r.points,true)
  return
 }
 if(['effects','choir','music','mute','speed'].includes(action)){
  if(action==='choir')choir=!choir
  if(action==='effects'&&!system.matches){asked=!asked;quiet()}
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
$('wheel').addEventListener('click',()=>act(1,null,true))
let held=''
addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
 const n=actFor(around(),e),own=e.target.closest?.('button')
 // a button takes enter and space itself, unless it is the card that is picked already
 if(n===9&&own&&own.dataset.action!=='pick-'+choice)return
 if(n||dialog==='passage'){e.preventDefault();held=e.key}
 finger=false
 if(n)act(n)
})
// Some browsers press the button in focus when space comes up, although the key was taken
addEventListener('keyup',e=>{if(e.key===held){e.preventDefault();held=''}})
if(isDealt(state))models([...state.cards,...state.choices])
// The title opens once the wheel and its letters are there, and waits outside until then
let opened=false
update();shuffle()
ready({wheel:()=>$('wheel').dataset.face==='ready'||$('wheel').dataset.renderer!=='three',letters:()=>document.fonts.status==='loaded'},1.5,painted,()=>performance.now()/1000).then(late=>{
 if(late.length)console.warn('[title] late='+late.join())
 opened=true;lobby('home')
})
let stocked=false
// What this save can show soonest comes first, the sea stage last
function* wings(){
 yield ()=>shorten()
 yield* prizeFrame.prepare([emblem(state),...state.rel.map(piece)])
 const chain=chainPlan(example())
 yield ()=>{stocked=true;return stock()}
 if(!soft){
  const plan=tally(900)
  yield* fx.rehearse(()=>stage.at)
  yield* surge.rehearse(plan)
  for(const order of [chain,chainPlan([])])yield* orb.rehearse(plan,order)
  const loss=tally(-450)
  yield* surge.rehearse(loss)
  yield* orb.rehearse(loss,{...chain,steps:chain.steps.map(step=>({...step,sign:'−300',total:-150}))})
 }
 yield* rehearsePages($('game'),()=>stage.at&&!dialog)
 // locked buttons have a look of their own, first seen when a spin starts
 yield async()=>{
  if(!stage.at)return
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
