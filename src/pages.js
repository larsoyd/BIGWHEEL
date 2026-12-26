// What each page of the dialog says. The game decides which one is open and gives it what it needs
import {chartOf,charts,crossing,marksAtSea,seaPack} from './blacktide.js'
import {blanks,brand,effect,face,pocket} from './cards.js'
import {previewHand} from './deal.js'
import {nameOf,offered,targetWith} from './dealt.js'
import {dealerOf,isDealer} from './house.js'
import {inscription} from './lettering.js'
import {prize} from './prizes.js'
import {card,collection,combos,fusions,guarantee,isDealt,rarity,readyStyle,sheet,styles,suits,symbol,targetFor,tiers} from './run.js'
import {badgeFor} from './seaDial.js'
import {lean,signed,toned,way} from './signs.js'
import {medals,windowFrame} from './synergy.js'
import {posted,road} from './ways.js'
import {change} from './words.js'
const fmt=new Intl.NumberFormat('en-US').format
const btn=(text,act,css='action')=>'<button class="'+css+'" data-action="'+act+'">'+(css==='action'?inscription(text):text)+'</button>'
const line=(html,css='')=>'<div class="line'+css+'">'+html+'</div>'
const para=text=>'<p>'+text+'</p>'
export const place=s=>chartOf(s)?.name??'Floor '+(s.floor+1)
const relic=id=>prize(card(id).model)
// The pairs of an older run that a relic is part of, as further lines on its card
const paired=(s,id)=>isDealt(s)?[]:combos(s,id).map(([a,b,name,text])=>({sign:1,text:name+' with '+card(a===id?b:a).name+': '+text}))

const bonuses=[
 ['Nudge','Move one wedge after a spin or dodge a skull. The extra nudge lasts for this floor.'],
 ['Spin','Take one more spin on this floor.'],
 ['Reroll','Refresh the choices in a relic pack. Keep an unused reroll for a later floor.']
]
// The three hidden bonuses, then a medal for each pair of relics
function artifacts({s,pairs}){
 const found=bonuses.map(([name,text])=>{
  const active=s.windfall?.kind===name.toLowerCase()
  return {name,active,label:active?'Found':'Secret',sub:'Hidden bonus · +1 '+name,need:'One hidden bonus can appear per floor.',text}
 })
 if(!isDealt(s))return [...found,...fusions.map(([a,b,name,text])=>{
  const active=[a,b].every(id=>s.rel.includes(id))
  return {name,active,label:active?'Active':'Fusion',sub:active?'Active relic pair':'Relic pair',need:card(a).name+' + '+card(b).name,text}
 })]
 return [...found,...medals.map((name,i)=>{
  const pair=pairs[i],place=['Strongest','Second','Third','Fourth','Fifth','Sixth'][i]
  return {name,active:!!pair,label:pair?toned(change(pair.gain)):place,sub:place+' pair of this run',need:pair?card(pair.a).name+' + '+card(pair.b).name:'Not found yet',
   text:pair?'Together they bring '+toned(change(pair.gain))+' to your chance of clearing this floor, on top of what each brings alone.':'Two cards of your run earn this medal once they help each other clear a floor.'}
 })]
}

// All that a page of small tiles lists
function listing(what,s,filter){
 if(what==='relics')return isDealt(s)?s.cards:s.rel
 const all=isDealt(s)?offered(s):collection.map(([id])=>id)
 return all.filter(id=>filter<0||rarity(id)===filter)
}
// The one that is looked at: the last that was picked, or else the first
export function looks(what,s,looked,filter){
 const ids=listing(what,s,filter)
 return ids.includes(looked)?looked:ids[0]??''
}
// The relic that some cards act on: the pick before, and for a playstyle the first relic
export function prior(s,id){
 const at=s.cards?.indexOf(id)??-1,other=s.cards?.[at<0?s.cards.length-1:at?at-1:1]
 return other&&other!==id?card(other).name:''
}
// These pages only open during a floor, so the odds are for that one
export const mount=(s,id)=>face(id,{prior:prior(s,id),note:s.style===id||s.rel.includes(id)?'':isDealt(s)?'Passed on':'Collection',more:paired(s,id),bonds:isDealt(s),goal:isDealt(s)?'Clear odds':''})
function inventory(s,ids,at){
 const style=isDealt(s)?'':'<div class="legacyStyle entry"><b>'+styles[s.style].name+'</b><small>Playstyle</small><span>'+styles[s.style].desc+'</span></div>'
 const rows=ids.map(id=>{
  const {name,rank,lines}=card(id)
  return '<button class="tile grade g'+rank+'" data-action="look-'+id+'" aria-pressed="'+(id===at)+'">'+
   '<span class="medal">'+relic(id)+'</span><span class="entry"><b>'+name+'</b><small>'+brand(id)+'</small>'+(isDealt(s)?'<em data-mate="'+id+'"></em>':'')+lines.map(l=>effect(l,prior(s,id),id===s.style)).join('')+'</span></button>'
 }).join('')
 return '<div class="album inventory"><div class="tiles">'+style+rows+'</div>'+
  (at?'<div class="mount">'+mount(s,at)+'</div>':'')+(isDealt(s)?windowFrame:'')+'</div>'
}
function album(what,{s,looked,filter}){
 const ids=listing(what,s,filter),at=looks(what,s,looked,filter)
 if(what==='relics')return inventory(s,ids,at)
 if(!at)return ''
 return '<div class="album"><div class="tiles">'+ids.map(id=>'<button class="tile grade g'+rarity(id)+(what==='gallery'&&s.rel.includes(id)?' kept':'')+'" data-action="look-'+id+'" aria-pressed="'+(id===at)+'"><span class="medal">'+relic(id)+'</span><b>'+card(id).name+'</b></button>').join('')+'</div>'+
  '<div class="mount">'+mount(s,at)+'</div>'+(isDealt(s)?windowFrame:'')+'</div>'
}

// How the last payout came about, one line for each step with what it led to
function ladder(r){
 const total=n=>n<0?'<span class="cost">−'+fmt(-n)+'</span>':'<span>'+fmt(n)+'</span>'
 const row=(name,sign,sum,css='')=>'<li'+css+'><b>'+name+'</b> <i>'+sign+'</i> '+total(sum)+'</li>'
 return '<ol class="ladder">'+row(r.n?'The wheel':'Nothing on the wheel','',r.n)+
  r.steps.map(e=>row(nameOf(e.id),e.sign+(e.round?' rounded':''),e.total,' class="'+lean(e.sign)+'"')).join('')+'</ol>'
}
function stats({s}){
 const r=s.prev
 let body='<p>Spin the wheel to see your last payout here.</p>'
 if(r?.skull)body='<p>Skull · No payout. Spend a nudge to escape.</p>'
 else if(r)body='<div class="value '+way(s.bank-r.before.bank)+'">'+signed(s.bank-r.before.bank)+'</div><p>'+(r.spared?'Spared by a relic · No payout from the wheel':'Last spin · '+r.n+' '+(suits[symbol(r.i)]??'Gold star'))+(r.nudged?' · Nudged':'')+'</p>'+
  (isDealt(s)?ladder(r):r.base?para(fmt(r.base)+' × '+r.mult+(r.bonus?' + '+fmt(r.bonus):'')+(Math.abs(r.base*r.mult+r.bonus-r.points)>.001?' ≈ ':' = ')+'<strong>'+fmt(r.points)+'</strong>')+para(r.details.join(' · ')):'')
 return {head:'Score breakdown',sub:place(s)+' · '+fmt(s.bank)+' chips',body:body+para('Run total · '+fmt(s.total+s.bank))+btn('Back','close')}
}

const many=['','one','two','three']
function pack({s,pending,again,ahead}){
 const boarding=crossing(s),ship=seaPack(s),dealt=isDealt(s),sure=guarantee(s)
 const next=ship?charts[boarding?0:s.floor+1]:null,goal=dealt?sheet(s).next:next?.goal??targetFor({...s,rules:2,classic:false},s.floor+1)
 const width=pending?sheet(s).width??3:s.choices.length
 const hand=pending?blanks(width):s.choices.map((id,i)=>pocket(id,{prior:prior(s,id),key:i+1,badge:String(i+1),bonds:dealt,more:paired(s,id),goal:dealt?'Clear odds':'',foot:boarding&&!dealt?'<em class="claim">'+(i+1)+' · Take</em>':''})).join('')
 const arrival=!boarding?'':'<aside class="arrival"><div id="landfall"></div><div class="port">Stage II · '+next.name+'</div>'+
  '<p><strong>'+fmt(s.total+s.bank)+' chips</strong> · '+s.rel.length+' relics kept</p>'+
  '<div class="bonusTitle">Wheel bonuses</div><div class="seaGuide">'+marksAtSea.map(([id,name,effect])=>'<div>'+badgeFor(id)+'<strong>'+name+'</strong><span>'+toned(effect)+'</span></div>').join('')+'</div></aside>'
 return {back:false,css:'wide deck',
  head:again?'Pick '+many[s.picks]+' more':boarding?'Choose your treasure':ship?'Choose your loot':'Pick '+(s.picks>1?many[s.picks]+' relics':'a relic'),
  hint:boarding?'Take one treasure to set sail':'Pick '+many[s.picks||1]+' to keep · '+s.choices.map((_,i)=>i+1).join(' / '),
  sub:(boarding?'Neon Royale':place(s))+' cleared · '+fmt(s.bank)+' chips'+(sure?' · One '+tiers[sure]+(sure<3?'+':'')+' guaranteed':'')+(ahead?.length?' · Next: '+ahead.map(id=>card(id).name).join(' or '):''),
  body:'<div class="table" style="--cards:'+width+'">'+arrival+'<div class="hand">'+hand+'</div>'+(dealt?windowFrame:'')+'</div>'+
   '<div class="dealer"><p class="dealhint">'+(pending?'Shuffling':'Opening pack')+'</p>'+(pending?'':btn('Skip reveal · Space','skip','sub'))+
   (dealt&&!pending?'<button disabled class="action" data-take>'+inscription('Take it')+'</button>':'<p class="nextfloor">'+(next?next.name:'Next floor')+' · '+fmt(goal)+' chips</p>')+
   (s.reroll?'<button disabled class="sub" data-action="reroll" aria-keyshortcuts="R">Reroll · '+s.reroll+' left</button>':'')+'</div>'}
}

// The ways to the next floor. Where a dealer bars it there is one, and nothing to choose
function route({s,pending}){
 const {stage,floor}=crossing(s)?{stage:2,floor:0}:{stage:s.stage,floor:s.floor+1},boss=floor===5,next=place({...s,stage,floor}),usual=sheet(s).next
 const hand=pending?blanks(boss?1:2):s.choices.map((id,i)=>road(id,{key:i+1,goal:targetWith(s,id),usual})).join('')
 return {back:false,css:'wide deck roads'+(boss?' seat':''),head:boss?'A dealer waits':'Choose your way',hint:boss?'Beat them to go on':'Both ways lead to '+next,
  sub:place(s)+' cleared · Next: '+next,
  body:'<div class="table" style="--cards:'+(boss?1:2)+'"><div class="hand">'+hand+'</div></div><div class="dealer"><p class="dealhint">'+(pending?boss?'The dealer is on their way':'Opening the gates':'')+'</p></div>'}
}

// A line breaks between two hints and never inside one
const hints=list=>list.map(hint=>hint.replaceAll(' ','&nbsp;')).join('&nbsp; ')
function help({older,s}){
 const old=older&&s.rules!==2
 return {head:'How to play',body:[
  '<strong>Beat two stages of six floors.</strong> Reach the target, then press F to bank or spin again for a stronger pack. Each floor starts with a fresh balance. The wheel speeds up each floor and returns to its starting speed when you board Blacktide.',
  ...old?[]:['<strong>Watch the skulls.</strong> A skull is worth zero to relics and ends the run unless you spend a nudge to escape. Press A or D to choose a side, or Space for the higher payout. On the final spin you must still hit the target. More skulls appear after you hit the goal.'],
  '<strong>Pick a suit.</strong> Matching numbers pay double. Other suits pay the number. Gold pays 500 in Neon Royale, 750 at sea and 1,000 in Kraken’s Maw. All 16 wedges are equally likely'+(older?'.':' unless a card says otherwise. Faded wedges never come up, and those with a double arrow come up twice as often. The ≈ on a suit is what a spin with that pick pays on average.'),
  '<strong>Set sail.</strong> After the sixth floor, keep your relics and choose pirate loot. A chest adds 250 after multipliers. A cannon adds the opposite wedge before multipliers. A cutlass doubles a suit match again. Skulls cover the whole slice. Press F after the final target to claim the win.',
  '<strong>Use your nudge.</strong> Start each floor with one nudge. Spend it to move one wedge after a spin. The buttons show the change in chips. Spin again to keep your result.',
  ...older?['<strong>Choose a style.</strong> Press S before the first spin of each floor. Overdrive builds heat, Prism collects suits, Burnout spends two spins and Mirror rewards switching.']:
  ['<strong>No two runs are alike.</strong> Every new run deals its own relics and three playstyles. You keep your playstyle for the whole run. Rarer cards do more and cost less, and Legendary ones cost nothing.',
   '<strong>Read a card.</strong> The picture beside a line shows what it does. A green + line helps you, a red − line costs you and a ± line can do both. The last line is your chance to clear the next floor without the card and with it, worked out exactly for the best play.',
   '<strong>Look for combos.</strong> Each card says how well it fits your build. The plate shows what the card adds to an average floor, the ribbon how well it fits, and the row below which of your relics it owes that to.',
   '<strong>See it on the wheel.</strong> The wheel beside the cards lights the wedges where a card pays, for the suit and the spin that you choose there. Point at a wedge to see how its payout comes about. Your strongest pairs earn medals under Artifacts.',
   '<strong>Choose your way.</strong> Between two floors you pick a steady way or a bold one. Its rules hold for one floor, and the plate below shows how they change your chance. On the last floor of each stage a dealer waits. The dealer pays for each move with coins and shows it one spin ahead.',
   '<strong>Mind the valve.</strong> Some cards and ways build up pressure and pay it out when you spin with the valve open. Press V to open or shut it before a spin.'],
  'Spin again as soon as the score starts rising. The large counter and music follow your total run score. The smaller number shows this floor.',
  '<strong>Hidden bonuses.</strong> A normal spin can uncover a spare nudge, an extra spin or a pack reroll. One surprise per floor. Only rerolls carry forward.',
  '<strong>Build your run.</strong> Choose one permanent relic per cleared floor. You start with one reroll per run. At '+(old?150:165)+'% of the target, one choice is Rare or better. At '+(old?200:225)+'%, one is Epic or better.'
 ].map(text=>line(para(text))).join('')+'<p>'+hints(['1 / 2 / 3 · Suit','A / D · Nudge','Space · Spin','F · Leave floor',...older?[]:['Shift + A / D · Two wedges']])+'<br>'+hints(['R · Reroll',...older?[]:['V · Valve'],'I · Relics','S · Playstyle','M · Sound','Esc · Settings'])+'</p>'+btn('Got it','close')}
}

function lost({s,practice}){
 const skull=s.prev?.skull,why=s.nudges?'Neither neighbor could reach the target.':s.bank>=targetFor(s)?'You risked a clear with no nudges left. Press F to bank next time.':'No nudges left. Keep one in reserve to dodge a skull.'
 return {back:false,head:skull?'Skull took the '+(s.lives?'floor':'run'):'Out of spins',sub:place(s)+' · '+fmt(s.bank)+' / '+fmt(targetFor(s))+' chips',
  body:(skull?para(why):'')+score(s,practice)+(s.lives?para('A relic gives this floor another try. You keep your cards.')+btn('Try again','revive').replace('<button','<button aria-keyshortcuts="R"'):practice?btn('Retry floor','retry'):btn('Play again','restart'))+
   '<div>'+(s.lives?btn('New run','restart','sub'):'')+btn('Main menu','home','sub')+'</div>'}
}
const score=(s,practice)=>'<div class="value">'+fmt(s.total+s.bank)+'</div><p>Run score · '+s.spins+' spins</p>'+
 (practice?para('Debug · Score unranked'):para('Best <strong>'+fmt(s.best)+'</strong> &nbsp; Wins <strong>'+s.wins+'</strong>'))

export const pages={
 stats,help,lost,draft:pack,route,
 house:({s})=>({css:'wide roads'+(isDealer(s.house)?' seat':''),head:isDealer(s.house)?'The dealer':'Rules of this floor',sub:place(s)+' · '+fmt(s.bank)+' / '+fmt(targetFor(s))+' chips',
  body:posted(s.house,dealerOf(s)?.told)+btn('Resume','close')}),
 won:({s,practice})=>({back:false,head:'Seas conquered!',sub:'Both stages · All 12 floors cleared',
  body:'<div class="captain">'+prize('Dead Man’s Chest')+'</div>'+score(s,practice)+(practice?btn('Retry floor','retry'):btn('Play again','restart'))+'<div>'+btn('Main menu','home','sub')+'</div>'}),
 sample:()=>({css:'wide deck',head:'Legendary pack',sub:'Preview · No chips or relics spent',hint:'Preview only · No relics awarded',
  body:'<div class="table" style="--cards:'+previewHand.length+'"><div class="hand">'+previewHand.map((id,i)=>pocket(id,{key:i+1,badge:String(i+1)})).join('')+'</div></div><div class="dealer"><p class="dealhint">Opening pack</p>'+
   btn('Skip reveal · Space','skip','sub')+btn('Replay','sample','sub')+btn('Back','debug','sub')+'</div>'}),
 relics:ctx=>({css:'wide shelf holdings',head:'Inventory',sub:ctx.s.rel.length+(ctx.s.rel.length===1?' relic':' relics')+' · '+fmt(ctx.s.total+ctx.s.bank)+' chips',
  body:(ctx.s.rel.length?'':para(isDealt(ctx.s)?'Clear a floor to pick your first relic.':'Clear a floor to draft your first relic. Carry up to eleven powers across both stages.'))+album('relics',ctx)+
   btn('Relic gallery','gallery','sub')+btn('Artifacts','artifacts','sub')+(isDealt(ctx.s)?'':btn('Pairs','pairs','sub'))+btn('Back','close')}),
 gallery(ctx){
  const {s,filter}=ctx,all=listing('gallery',s,-1).length
  return {css:'wide shelf',head:'Relic gallery',sub:isDealt(s)?all+' offered · '+s.rel.length+' in this run':'Collection · '+s.rel.length+' in this run',
   body:'<div class="filters" aria-label="Rarity">'+['All',...tiers].map((name,i)=>'<button class="filter grade g'+(i-1)+'" data-filter="'+(i-1)+'" aria-pressed="'+(filter===i-1)+'">'+name+'</button>').join('')+'</div>'+
    (album('gallery',ctx)||para(all?'No '+tiers[filter]+' relic has come up in this run yet.':'Every relic that a pack offers you is kept here. Clear a floor to open the first one.'))+btn('Back','relics','sub')}
 },
 artifacts:ctx=>({css:'wide',head:'Artifacts',sub:'Hidden bonuses · '+(isDealt(ctx.s)?'Strongest pairs':'Relic pairs'),
  body:'<div class="artcase">'+artifacts(ctx).map((e,i)=>'<button data-action="artifact-'+i+'"'+(e.active?' class="found"':'')+'><small>'+e.label+'</small>'+prize(e.name)+'<b>'+e.name+'</b></button>').join('')+'</div>'+btn('Back','relics','sub')}),
 pairs:()=>({head:'Relic pairs',sub:'Collect both to activate',
  body:fusions.map(([a,b,name,text])=>line(relic(a)+relic(b)+prize(name)+para('<strong>'+name+'</strong> · '+card(a).name+' + '+card(b).name+'<br>'+text))).join('')+btn('Back','relics')}),
 style:({s})=>({css:'wide',head:'Playstyle',sub:readyStyle(s)?'Choose before your first spin':'Locked until next floor',
  body:'<div class="styles">'+styles.map((m,i)=>'<button data-action="mode-'+i+'" aria-pressed="'+(s.style===i)+'" style="--hue:'+m.tone+'" '+(readyStyle(s)?'':'disabled')+'>'+prize(m.art)+'<span><b>'+m.name+'</b><span>'+m.desc+'</span></span></button>').join('')+'</div>'+btn('Resume','close')}),
 nudge:({s})=>({head:'Nudge',sub:s.nudges+' left on this floor',
  body:(s.rules===1?'':para('A skull ends your run if you have no nudge left. After you reach the target, press F to bank safely. Spinning again adds extra skulls.'))+
   para('After a spin, move the pointer one wedge to the left or right. Use a nudge before your next spin or save it for later this floor.')+
   para('Only moves that improve your payout are enabled. The last spin offers a rescue if a neighbor can clear the floor.')+btn('Got it','close')}),
 debug:({config})=>({head:'Debug',sub:'Settings',
  body:'<section class="checks"><h3>Sound</h3>'+
   (config.enabled?'<div>'+btn('Test diamonds','testDiamonds','sub')+btn('Test bell','testBell','sub')+btn('Test drawer','testDrawer','sub')+btn('Test stop','testStop','sub')+
    btn('75 chips','testWedge','sub')+btn('Suit match','testMatch','sub')+'</div>':'<p>Press M to enable sound tests.</p>')+
   '<h3>Previews</h3><div>'+btn('Preview jackpot','demo','sub')+btn('3,200 test','maxdemo','sub')+
   btn('Legendary pack','sample','sub')+btn('Relic chain','chain','sub')+'</div>'+
   '<h3>Practice</h3>'+btn('Blacktide floors','ports','sub')+'</section>'+btn('Back','settings')}),
 ports:()=>({head:'Blacktide',sub:'Debug · Stage II',
  body:para('Choose a floor to practise with a ready-made build. Your run, wins and records stay separate.')+
   '<div class="ports">'+charts.map((chart,i)=>btn((i+1)+' · '+chart.name+'<span>'+fmt(chart.goal)+'</span>','debug-'+i,'toggle')).join('')+'</div>'+btn('Back','debug','sub')}),
 settings:({s,config,choir,fast,soft,system,menu,practice})=>({head:'Settings',sub:'Best run · '+fmt(s.best),
  body:[['Sound','mute',config.enabled],['Music','music',config.music],['Hyper effects','effects',!soft],['Jackpot choir','choir',choir],['Fast spins','speed',fast]]
   .map(([name,id,on])=>btn(name+'<span>'+(on?'On':id==='effects'&&system?'Off · system':'Off')+'</span>',id,'toggle')).join('')+
   para(practice?'Practice progress will be discarded':'Play chips only · Progress saves on this device')+
   '<div>'+btn('Debug','debug','sub')+btn('Credits','credits','sub')+'</div>'+
   (menu?btn('Back','close'):'<div>'+btn('Main menu','home','sub')+btn('New run','restart','sub')+'</div>'+btn('Resume','close'))}),
 credits:()=>({head:'Credits',sub:'Big Wheel',
  body:'<p>CC0 models from Quaternius and Kenney. Captain sculpt adapted from Quaternius’s <em>Skull</em> and <em>Captain Barbarossa</em>. Pirate effects mix CC0 Freesound recordings and Kenney’s <em>RPG Audio</em>. Low hits generated with Stable Audio 3 Medium.</p><p>Blacktide features a new instrumental arrangement of the traditional shanty <em>Drunken Sailor</em>.</p><p>Cheering excerpts from <a href="https://opengameart.org/content/free-crowd-cheering-sounds" target="_blank" rel="noopener">Free Crowd Cheering Sounds</a> by Gregor Quendel, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>. Trimmed, filtered and mixed for the game.</p><p>Well Done applause by qubodup, CC0. Hallelujah performed by the Oratorio Chorus, circa 1916.</p>'+btn('Back','settings')})
}
for(let i=0;i<9;i++)pages['artifact-'+i]=ctx=>{
 const {name,sub,need,text}=artifacts(ctx)[i]
 return {head:name,sub,body:'<div class="artifactModel">'+prize(name)+'</div><p><strong>'+need+'</strong><br>'+text+'</p>'+btn('All artifacts','artifacts','sub')+btn('Resume','close')}
}
