// Runs from before relics were dealt from a seed. Their saves keep names, the rules know numbers
import {ask} from './engine.js'
import {orders,phases,read,tale} from './wire.js'
import {treasures} from './blacktide.js'

export const styles=[
 {name:'Overdrive',art:'On Fire',tone:'#ff6422',desc:'Build heat with each match. Each adds 1× to the next match multiplier, up to three stacks.'},
 {name:'Prism',art:'Blue Ice',tone:'#03ceff',desc:'Land all three suits in any order for 22% of the floor target. Gold fills a missing suit. Repeat for another set.'},
 {name:'Burnout',art:'Sky High',tone:'#ff2766',desc:'Spend two spins at once for 2×. A lone spin pays 1.25×. You can still nudge after landing.'},
 {name:'Mirror',art:'Wild Card',tone:'#ab65ff',desc:'Switch your picked suit and match it to collect the opposite wedge’s face value plus 100 chips.'}
]
export const gifts=[
 ['wild','Wild Card','All suits pay at least 1.5×. Matches keep their full bonus.','cards'],
 ['extra','Encore','Get one extra spin on every floor.','coin'],
 ['double','High Roller','Every matching suit pays 3× instead of 2×.','gem'],
 ['key','Skeleton Key','Get a second nudge on each floor.','key'],
 ['small','Bottoms Up','Numbers of 50 or less gain 100 before multipliers.','glass'],
 ['echo','Opening Act','The first spin of each floor pays twice.','star'],
 ['end','Final Call','Your last spin on each floor pays triple.','bell'],
 ['house','House Edge','Each spin scores 25 extra before multipliers.','chip'],
 ['hunt','Crown Jewel','Gold and its two neighbors pay triple.','crown'],
 ['hot','On Fire','Each match after the first in a streak pays another 2×.','fire'],
 ['velvet','Red Carpet','Add 100 to every heart before multipliers.','heart'],
 ['blue','Blue Ice','Diamonds always pay double on top of any boost.','diamond'],
 ['purple','Night Shift','Spades score 150 extra after multipliers.','spade'],
 ['seven','Lucky Seven','All 75s pay triple.','seven'],
 ['slide','Loaded Dice','Every nudged spin pays double.','dice'],
 ['vip','VIP Pass','Start each floor with 150 chips.','ticket'],
 ['change','Quick Change','Switch suits between spins to earn 60 extra chips.','bolt'],
 ['rise','Sky High','Numbers of 100 or more add 75 before multipliers.','rocket'],
 ['gravity','Gravity Well','Land on 25 or 50 to add both neighbors to the base payout.','rocket'],
 ['storm','Storm Cell','Each match adds 60 per earlier match this floor.','bolt'],
 ['replay','Déjà Vu','Repeat the last symbol to triple your payout.','cards'],
 ['twin','Crossfire','Every second spin adds the opposite number to the base.','dice'],
 ['rainbow','Color Rush','Each new suit per floor adds 100 chips. Gold counts too.','gem'],
 ['switch','Aftershock','A suit match after changing your pick pays another 2×.','fire'],
 ['cherry','Cherry Bomb','Hearts and diamonds add 60 chips each after multipliers.','cherry'],
 ['loop','Lucky Loop','Gold and the three wedges on each side add 65 to the base.','shoe'],
 ['clover','Four Leaf','Every fourth spin pays 4×. Nudges keep the spin number.','clover'],
 ['sand','Borrowed Time','With 1 or 2 spins left, add 125 before multipliers.','sand'],
 ['moon','Moonshot','Landing on 25 pays 12×. Landing on 50 pays 2×.','moon'],
 ['top','Top Spin','Keep your suit pick to add 55 before multipliers.','top'],
 ['magnet','Polar Pull','On a match, add the higher neighbor to the base payout.','magnet'],
 ['scarab','Sun Scarab','Gold pays 3×. Other numbers of 100 or more pay 2×.','scarab'],
 ['elixir','Double Dose','Your first two suit matches on each floor pay another 2×.','potion'],
 ['drum','Drum Roll','Add 25 to the base per earlier spin this floor.','drum'],
 ['oracle','Oracle','Two misses in a row triple the second. Gold is a miss.','eye'],
 ['eclipse','Eclipse','Spades pay 2×. After the goal, all spins pay 3× instead.','sun']
]
export const fusions=[
 ['slide','key','Skeleton Crew','Nudges add 100 chips.'],
 ['rise','gravity','Black Hole','Every spin adds 55 to its base.'],
 ['double','hot','Supernova','Every match adds 150 chips.'],
 ['echo','end','Showtime','First and last spins add another 1.5×.'],
 ['change','switch','Arc Flash','Each switch adds 100 chips.'],
 ['blue','rainbow','Aurora','Every diamond adds another 1.5×.']
]
const grade=new Map([
 'house vip change hot seven purple rise replay storm cherry loop top',
 'wild key echo end hunt velvet rainbow twin switch clover drum',
 'extra double small blue gravity slide sand magnet elixir',
 'moon scarab oracle eclipse'
].flatMap((ids,grade)=>ids.split(' ').map(id=>[id,grade])))
for(const [i,[id]] of treasures.entries())grade.set(id,[0,1,2,1,2,3,2,0,3][i])
export const rarity=id=>grade.get(id)

const sets=[2,4,8,1],kinds=['','spin','nudge','reroll']
const suitSet=seen=>sets.reduce((sum,bit,i)=>seen>>i&1?sum+bit:sum,0)
const suitMask=set=>sets.reduce((sum,bit,i)=>set&bit?sum+(1<<i):sum,0)
const deck=[]
const card=k=>deck[k]??=ask(orders.older,k)
export const mark=['idx','bank','left','boost','last','hit','turn','heat','mask','seen','landed']
export const before=s=>Object.fromEntries(mark.map(k=>[k,s[k]]))
const moment=(m,nudges)=>[m.bank,m.left,m.turn,m.turn%12,nudges,m.last<0?3:m.last,+m.hit,Math.min(m.heat,12),
 suitSet(m.seen),m.landed<0?0:sets[m.landed],m.mask,0,0,0,0,0,16,0,0,0,0,0,0]
// A run as the rules read it
export function words(s,{goal,place}){
 const r=s.prev,found=kinds.indexOf(s.windfall?.kind??''),turn=s.windfall?.turn??0
 const held=s.nudges+(r?.nudged?1:0)-(r&&found===2&&turn===s.turn?1:0),start=r?.before??s
 const drafting=s.phase==='draft',phase=drafting?(s.stage===1&&s.floor===5?4:3):phases.indexOf(s.phase)
 return [0,drafting?2:1,s.floor+(s.stage===2?6:0),1,goal,+(s.rules!==2),s.rel.length,0,0,0,0,0,0,0,0,0,0,
  ...moment(s,s.nudges),...moment(start,held),r?.boost??s.boost,s.idx,s.idx,start.idx??s.idx,s.idx,r?r.skull?2:1:0,phase,r?.nudged?1:0,0,0,r?.points??0,0,found,turn,
  1+s.rel.length,...card(45+s.style),...s.rel.flatMap(id=>card(place(id))),s.choices.length,...s.choices.flatMap(id=>card(place(id))),
  0,drafting?1:0,0,s.reroll,0,0,s.total,s.spins,0,0,0,0,0]
}
// Writes back what a move has changed
export function settle(s,list,name){
 const r=read(list),p=r.play,m=p.now,stage=r.entry.site<6?1:2
 if(stage!==(s.stage??1))s.stage=stage
 s.floor=r.entry.site%6
 for(const k of ['bank','left','turn','nudges','heat'])s[k]=m[k]
 s.hit=!!m.hit;s.mask=m.lamps;s.seen=suitMask(m.seen);s.last=m.last===3?-1:m.last;s.landed=m.landed?sets.indexOf(m.landed):-1
 s.idx=p.wedge;s.phase=r.stage===2?'draft':phases[p.phase];s.reroll=r.rerolls;s.total=r.total;s.spins=r.spins
 if(p.found)s.windfall={kind:kinds[p.found],turn:p.foundTurn}
 else delete s.windfall
 s.rel=r.build.slice(1).map(c=>name(c.k));s.choices=r.offers.map(c=>name(c.k))
 return r
}
const trap={points:0,hit:false,n:0,details:[],steps:[],nudged:false,base:0,mult:1,bonus:0,flash:'',link:'',skull:true}
export const trapped=(s,i)=>({...structuredClone(trap),i,boost:s.boost})

const flashes=['Overdrive','Prism burst','Burnout','Mirror hit'],styleIds=['match','prism','burnout','mirror']
// A payout step by step, in the words of the older relics
export function retell(s,said,nudged,{names,pairs}){
 const t=tale(said),steps=[],owners=new Map(),i=t.wedge
 const step=(op,amount,id)=>{if(amount&&!(op==='mul'&&amount===1))steps.push({op,amount,id})}
 for(const p of t.parts){
  const o=owners.get(p.by)??{add:0,mul:1,extra:0}
  if(p.does===1)o.add+=p.amount
  if(p.does===3)o.mul*=1+p.amount
  if(p.does===21)o.mul/=2**p.amount
  if(p.does===4)o.extra+=p.amount
  owners.set(p.by,o)
 }
 if(t.mark===1)step('extra',250,'cache')
 if(t.mark===2)step('add',t.facing,'cannon')
 if(t.mark===3&&t.hit)step('mul',2,'saber')
 let link=''
 for(const [by,o] of owners){
  const pair=pairs[by-1-s.rel.length],id=by?pair?'pair'+pair[0]:s.rel[by-1]:styleIds[s.style]
  step('add',o.add,id);step('mul',o.mul,id);step('extra',o.extra,id)
  if(pair&&(o.add||o.extra||o.mul!==1))link=pair[1]
 }
 if(t.hit)step('mul',t.plus/2,s.rel.includes('double')?'double':'match')
 else if(t.plus>2)step('mul',t.plus/2,'wild')
 const style=owners.get(0),bold=[t.hit&&s.heat>0,!!style?.extra,t.hit,!!style?.extra][s.style]
 return {points:t.points,hit:!!t.hit,i,n:t.face,details:steps.map(e=>names(e.id)+' '+(e.op==='mul'?'×':'+')+e.amount),steps,boost:s.boost,nudged,
  base:t.base,mult:t.plus/2*t.times/2**t.halves,bonus:t.extras,flash:bold?flashes[s.style]:'',link}
}
