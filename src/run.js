import {ask} from './engine.js'
import {move,orders,report} from './wire.js'
import {atSea,chartOf,charts,crossing,finalFloor,seaPack,treasures} from './blacktide.js'
import * as older from './older.js'
export const suits=['Hearts','Diamonds','Spades']
const oldGoals=[500,925,1350,1775,2300,3000]
export const goals=[500,950,1400,1875,2425,3250]
export const targetFor=(s,i=s.floor)=>atSea(s)?charts[i].goal:(s.classic?[500,775,1050,1400,1850,2400]:s.rules===2?goals:oldGoals)[i]
export const styles=[
 {name:'Overdrive',art:'On Fire',tone:'#ff6422',desc:'Build heat with each match. Each adds 1× to the next match multiplier, up to three stacks.'},
 {name:'Prism',art:'Blue Ice',tone:'#03ceff',desc:'Land all three suits in any order for 22% of the floor target. Gold fills a missing suit. Repeat for another set.'},
 {name:'Burnout',art:'Sky High',tone:'#ff2766',desc:'Spend two spins at once for 2×. A lone spin pays 1.25×. You can still nudge after landing.'},
 {name:'Mirror',art:'Wild Card',tone:'#ab65ff',desc:'Switch your picked suit and match it to collect the opposite wedge’s face value plus 100 chips.'}
]
export function cost(s){return s.style===2?Math.min(s.left,2):1}
export function readyStyle(s){return s.phase==='ready'&&!s.prev}
export function setStyle(s,j){
 if(!readyStyle(s)||!Number.isInteger(j)||!styles[j])throw Error('Style locked')
 s.style=j
}
export const nums=[500,50,100,75,125,25,100,75,150,50,100,75,125,50,75,100]
export const symbol=i=>i===0?3:(i-1)%3
export const wrap=i=>(i+16)%16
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
export const tiers=['Common','Rare','Epic','Legendary']
const grade=new Map([
 'house vip change hot seven purple rise replay storm cherry loop top',
 'wild key echo end hunt velvet rainbow twin switch clover drum',
 'extra double small blue gravity slide sand magnet elixir',
 'moon scarab oracle eclipse'
].flatMap((ids,grade)=>ids.split(' ').map(id=>[id,grade])))
export const collection=[...gifts,...treasures]
for(const [i,[id]] of treasures.entries())grade.set(id,[0,1,2,1,2,3,2,0,3][i])
export const rarity=id=>grade.get(id)
export const secured=s=>s.phase==='ready'&&s.left>0&&s.bank>=targetFor(s)
const places=new Map(collection.map(([id],k)=>[id,k]))
const known={place:id=>places.get(id)}
const words=s=>older.words(s,{goal:targetFor(s),...known})
// What the rules say of a run as it stands
const sheet=s=>report(words(s))
export const threshold=(s,rank)=>rank?sheet(s)[['','rare','epic'][rank]]:targetFor(s)
export const guarantee=s=>sheet(s).rank
export function skulls(s){
 const set=sheet(s).skulls
 return nums.map((_,i)=>i).filter(i=>set>>i&1)
}
export const skullAt=(s,i)=>skulls(s).includes(i)
export const threatened=s=>s.phase==='escape'||s.phase==='chance'
// Puts a move to the rules and takes over what comes of it
function play(s,name,order,refusal){
 const next=move(name,words(s),order)
 if(!next.length)throw Error(refusal)
 older.settle(s,next,k=>collection[k][0])
 return next
}
export function cashOut(s){
 play(s,'cash',{},'Floor not secured')
 if(s.phase==='won')s.wins++
}
export const gift=id=>collection.find(x=>x[0]===id)
export function newRun(best=0,wins=0){
 return {stage:1,rules:2,style:0,heat:0,mask:0,seen:0,landed:-1,turn:0,floor:0,bank:0,total:0,boost:0,last:-1,rel:[],reroll:1,wins,best,idx:0,left:5,nudges:1,prev:null,hit:false,phase:'ready',choices:[],spins:0}
}
const extraSpin=s=>s.windfall?.kind==='spin'&&s.turn>=s.windfall.turn
export const turnCount=s=>5+Number(s.rel.includes('extra'))+Number(extraSpin(s))
export const boostMult=s=>(s.rel.includes('double')?3:2)+(s.style===0?Math.min(s.heat,3):0)
export const faces=s=>chartOf(s)?.values??nums
export const opposite=(i,s={})=>faces(s)[wrap(i+8)]
export function styleStatus(s){
 if(s.style===0)return 'Heat '+Math.min(3,s.heat)+'/3 · '+boostMult(s)+'× match'
 if(s.style===1)return ['♥','♦','♠'].map((q,i)=>s.mask&(1<<i)?q:'○').join(' ')+' · +'+Math.round(targetFor(s)*.22)
 if(s.style===2)return s.left>1?'2 spins · 2×':'Final spin · 1.25×'
 return s.last<0?'Switch & match':s.last===s.boost?'Switch to arm':'Armed · match!'
}
export const fusions=[
 ['slide','key','Skeleton Crew','Nudges add 100 chips.'],
 ['rise','gravity','Black Hole','Every spin adds 55 to its base.'],
 ['double','hot','Supernova','Every match adds 150 chips.'],
 ['echo','end','Showtime','First and last spins add another 1.5×.'],
 ['change','switch','Arc Flash','Each switch adds 100 chips.'],
 ['blue','rainbow','Aurora','Every diamond adds another 1.5×.']
]
export const combos=(s,id)=>fusions.filter(([a,b])=>id?(a===id&&s.rel.includes(b))||(b===id&&s.rel.includes(a)):s.rel.includes(a)&&s.rel.includes(b))
const pairs=s=>fusions.map(([a,b,name],i)=>[i,name,a,b]).filter(([,,a,b])=>s.rel.includes(a)&&s.rel.includes(b))
const plain={match:'Match',cache:'Chest',cannon:'Cannon',saber:'Cutlass'}
const names=id=>plain[id]??(id.startsWith('pair')?fusions[+id.slice(4)][2]:gift(id)?.[1]??styles.find(m=>m.name.toLowerCase()===id).name)
const retell=(s,said,nudged)=>older.retell(s,said,nudged,{names,pairs:pairs(s)})
export const evaluate=(s,i,nudged=false)=>retell(s,move('guess',words({...s,prev:null}),{a:i,b:+nudged,pick:s.boost}),nudged)
export function earn(s,i,nudge=false,die){
 if(!Number.isInteger(i)||i<0||i>15)throw Error('Bad wedge')
 const right=i===wrap(s.idx+1),before=nudge?s.prev?.before:older.before(s)
 if(nudge&&!right&&i!==wrap(s.idx-1))throw Error('Invalid nudge')
 const next=play(s,nudge?'nudge':'spin',nudge?{a:+right,b:1}:{a:i,die:Number.isInteger(die)&&die>=0&&die<256?die:255,pick:s.boost},nudge?'Invalid nudge':'Spin unavailable')
 const dead=(s.phase==='escape'||s.phase==='lost')&&!nudge&&skullAt({...s,...before,prev:null},i)
 const r={...dead?older.trapped(before,i):retell({...s,...before},move('story',next),nudge),boost:before.boost}
 s.prev={...r,before}
 if(s.phase==='won')s.wins++
 s.best=Math.max(s.best,s.total+s.bank)
 return r
}
export function preview(s,d){
 if(!canNudge(s)||![-1,1].includes(d))throw Error('No nudge')
 const start={...s,...s.prev.before,prev:null},i=wrap(s.idx+d)
 const r=skullAt(s,i)?older.trapped(s,i):evaluate(start,i,true)
 const bank=start.bank+r.points
 return {...r,bank,delta:r.points-s.prev.points,valid:move('nudge',words(s),{a:+(d>0),b:1}).length>0}
}
export const canNudge=s=>!!(s.nudges&&s.prev&&!s.prev.nudged&&(threatened(s)||s.phase==='ready'))
export function draft(s,rng=Math.random){
 if(!['clear','passage','draft'].includes(s.phase)||finalFloor(s))throw Error('Draft unavailable')
 if(s.phase==='draft'&&!s.reroll)throw Error('No reroll')
 const run=words(s)
 run[0]=Math.floor(rng()*2**53)
 play(s,'offer',{cards:ask(orders.pack,0,0,guarantee(s),0,run)},'Draft unavailable')
}
export function pick(s,id){
 if(s.phase!=='draft'||!s.choices.includes(id))throw Error('Unknown relic')
 play(s,'take',{a:s.choices.indexOf(id)},'Unknown relic')
 s.rules=2;s.prev=null
 delete s.classic
}
// Settle on a separate copy before animation starts. The durable state never contains a pending bet.
export function resolveSpin(s,i,nudged=false,die){
 const next=structuredClone(s)
 earn(next,i,nudged,die)
 return next
}
export function recover(data){
 const input=data?.state
 if(!input)return newRun()
 const valid=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max
 const baseline=newRun(valid(input.best)?input.best:0,valid(input.wins)?input.wins:0)
 const s={...baseline,...input}
 if(input.rules===undefined&&(input.spins||input.floor||input.prev||s.phase!=='ready'))s.rules=1
 if(![1,2].includes(s.rules)||![1,2].includes(s.stage))return baseline
 if(atSea(s)&&(s.rules!==2||s.classic))return baseline
 if(s.windfall!==undefined){
  const w=s.windfall
  if(!w||!['spin','nudge','reroll'].includes(w.kind)||!valid(w.turn,1,6)||w.turn>s.turn||
    (w.kind==='reroll'&&s.floor===5)||!s.prev||(w.turn===s.turn&&s.prev.skull))return baseline
 }
 const validList=(a,k)=>Array.isArray(a)&&a.length===k&&new Set(a).size===k&&a.every(id=>!!gift(id))
 if(!valid(s.floor,0,5)||!valid(s.style,0,3)||!valid(s.boost,0,2)||!validList(s.rel,s.floor+(atSea(s)?6:0))||!validList(s.choices,s.phase==='draft'?3:0)
  ||s.choices.some(id=>s.rel.includes(id))||s.rel.slice(0,5).some(id=>!gifts.some(g=>g[0]===id))
  ||(!seaPack(s)&&s.choices.some(id=>!gifts.some(g=>g[0]===id)))
  ||(crossing(s)&&s.choices.some(id=>!treasures.some(g=>g[0]===id)))
  ||(s.phase==='draft'&&finalFloor(s))||(atSea(s)&&!treasures.some(([id])=>id===s.rel[5]))
  ||!valid(s.left,0,turnCount(s))||!valid(s.nudges,0,1+Number(s.rel.includes('key'))+Number(s.windfall?.kind==='nudge'))||!valid(s.mask,0,6)
  ||!valid(s.reroll,0,1+(atSea(s)?5:0)+s.floor+Number(s.windfall?.kind==='reroll'))||![s.best,s.wins].every(n=>valid(n)))return baseline
 if(input.style===undefined){
  s.classic=!!(s.spins||s.floor);s.turn=turnCount(s)-s.left
  if(s.prev){
   s.landed=symbol(s.idx);s.seen=1<<s.landed
   s.prev.before={turn:Math.max(s.turn-1,0),heat:0,mask:0,seen:0,landed:-1,...s.prev.before}
  }
 }
 // A v1.3 victory already credited the profile. Continue from that safe
 // harbor exactly once, preserving both the historical win and the build.
 if(s.phase==='won'&&!atSea(s)){
  if(input.stage!==undefined||s.bank<targetFor(s))return baseline
  s.phase='passage'
 }
 const b=s.prev?.before,legacy=s.classic&&s.prev&&s.prev.base===undefined
 if(s.prev&&(!b||Object.keys(b).some(k=>!older.mark.includes(k))||!valid(s.prev.points)||s.prev.points+b.bank!==s.bank||s.rules===2&&!valid(b.idx,0,15)))return baseline
 // The rules replay the last landing. Runs from before v1.2 did not store enough for that
 const checked=move(legacy?'report':'sane',words(s))
 if(!checked.length)return baseline
 if(!legacy){
  older.settle(s,checked,k=>collection[k][0])
  if(b){
   const start={...s,...b,prev:null}
   s.prev={...s.prev.skull?older.trapped(b,s.idx):evaluate(start,s.idx,!!s.prev.nudged),boost:b.boost,before:b}
  }
 }else s.prev={points:s.prev.points,n:faces(s)[s.idx],i:s.idx,nudged:!!s.prev.nudged,before:b,boost:b.boost,hit:!!s.prev.hit,details:[]}
 return s
}
