import {ask} from './engine.js'
import {move,orders,report} from './wire.js'
import {chance,fraction} from './chance.js'
import {atSea,chartOf,charts,crossing,finalFloor,seaPack,treasures} from './blacktide.js'
import * as older from './older.js'
import * as dealt from './dealt.js'
import {gifts,styles,fusions} from './older.js'
export {gifts,styles,fusions}
// Runs with dealt relics keep all their numbers in one list, older ones only have named fields
export const isDealt=s=>s.rules===3||s.rules===4
export const suits=['Hearts','Diamonds','Spades']
const oldGoals=[500,925,1350,1775,2300,3000]
export const goals=[500,950,1400,1875,2425,3250]
export const targetFor=(s,i=s.floor)=>isDealt(s)?dealt.sheet(s).goal:atSea(s)?charts[i].goal:(s.classic?[500,775,1050,1400,1850,2400]:s.rules===2?goals:oldGoals)[i]
export function cost(s){return s.style===2?Math.min(s.left,2):1}
export function readyStyle(s){return s.phase==='ready'&&!s.prev}
export function setStyle(s,j){
 if(!readyStyle(s)||!Number.isInteger(j)||!styles[j])throw Error('Style locked')
 s.style=j
}
export const nums=[500,50,100,75,125,25,100,75,150,50,100,75,125,50,75,100]
export const symbol=i=>i===0?3:(i-1)%3
export const wrap=i=>(i+16)%16
export const tiers=['Common','Rare','Epic','Legendary']
export const collection=[...gifts,...treasures]
export const rarity=id=>dealt.known(id)?.rank??older.rarity(id)
export const secured=s=>s.phase==='ready'&&s.left>0&&s.bank>=targetFor(s)
const places=new Map(collection.map(([id],k)=>[id,k]))
const known={place:id=>places.get(id)}
const words=s=>isDealt(s)?s.run:older.words(s,{goal:targetFor(s),...known})
// What the rules say of a run as it stands
export const sheet=s=>isDealt(s)?dealt.sheet(s):report(words(s))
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
 if(isDealt(s)){dealt.play(s,'cash',{},'Floor not secured');return}
 play(s,'cash',{},'Floor not secured')
 if(s.phase==='won')s.wins++
}
export const gift=id=>collection.find(x=>x[0]===id)
// What a screen needs to know of a relic or playstyle: its name, model, rarity and effects
export function card(id){
 const [,name,text]=gift(id)??[]
 return dealt.known(id)??{id,name,model:name,rank:rarity(id),lines:[{sign:1,text}]}
}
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
 if(isDealt(s))return dealt.preview(s,d)
 if(!canNudge(s)||![-1,1].includes(d))throw Error('No nudge')
 const start={...s,...s.prev.before,prev:null},i=wrap(s.idx+d)
 const r=skullAt(s,i)?older.trapped(s,i):evaluate(start,i,true)
 const bank=start.bank+r.points
 return {...r,bank,delta:r.points-s.prev.points,valid:move('nudge',words(s),{a:+(d>0),b:1}).length>0}
}
export const canNudge=s=>isDealt(s)?dealt.canNudge(s):!!(s.nudges&&s.prev&&!s.prev.nudged&&(threatened(s)||s.phase==='ready'))
export function draft(s,rng=fraction){
 if(!['clear','passage','draft'].includes(s.phase)||finalFloor(s))throw Error('Draft unavailable')
 if(s.phase==='draft'&&!s.reroll)throw Error('No reroll')
 const run=words(s)
 run[0]=Math.floor(rng()*2**53)
 play(s,'offer',{cards:ask(orders.pack,0,0,guarantee(s),0,run)},'Draft unavailable')
}
export function pick(s,id){
 if(isDealt(s)){dealt[s.phase==='route'?'enter':'take'](s,id);return}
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
// One spin of the wheel by chance. This and the moves below give a new state
export function launch(s,random=chance){
 if(!isDealt(s))return resolveSpin(s,random(16),false,random(256))
 return dealt.play({...s},'spin',{...dealt.toss(s,random),pick:s.boost+(s.valve?3:0)},'Spin unavailable')
}
// Shows where the next spin will stop, for relics that see ahead
export const glimpse=(s,random=chance)=>dealt.play({...s},'look',dealt.toss(s,random),'Nothing to see')
// Moves the wheel by one or two wedges, to the left when the number is negative
export function shove(s,d){
 if(!isDealt(s))return resolveSpin(s,wrap(s.idx+d),true)
 return dealt.play({...s},'nudge',{a:+(d>0),b:Math.abs(d)},'Invalid nudge')
}
// A lost floor starts over while the run has a life for it
export const revive=s=>dealt.play({...s},'rise',{},'No life left')
const valid=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max
// The records of the player stay, also when the run is lost
const fresh=input=>newRun(valid(input?.best)?input.best:0,valid(input?.wins)?input.wins:0)
export const recover=data=>restore(data)??fresh(data?.state)
// A saved run as it goes on, or null for one that these rules can't read
export function restore(data){
 const input=data?.state
 if(!input)return null
 const baseline=fresh(input)
 if(isDealt(input))return dealt.recover(input)
 const s={...baseline,...input}
 if(input.rules===undefined&&(input.spins||input.floor||input.prev||s.phase!=='ready'))s.rules=1
 if(![1,2].includes(s.rules)||![1,2].includes(s.stage))return null
 if(atSea(s)&&(s.rules!==2||s.classic))return null
 if(s.windfall!==undefined){
  const w=s.windfall
  if(!w||!['spin','nudge','reroll'].includes(w.kind)||!valid(w.turn,1,6)||w.turn>s.turn||
    (w.kind==='reroll'&&s.floor===5)||!s.prev||(w.turn===s.turn&&s.prev.skull))return null
 }
 const validList=(a,k)=>Array.isArray(a)&&a.length===k&&new Set(a).size===k&&a.every(id=>!!gift(id))
 if(!valid(s.floor,0,5)||!valid(s.style,0,3)||!valid(s.boost,0,2)||!validList(s.rel,s.floor+(atSea(s)?6:0))||!validList(s.choices,s.phase==='draft'?3:0)
  ||s.choices.some(id=>s.rel.includes(id))||s.rel.slice(0,5).some(id=>!gifts.some(g=>g[0]===id))
  ||(!seaPack(s)&&s.choices.some(id=>!gifts.some(g=>g[0]===id)))
  ||(crossing(s)&&s.choices.some(id=>!treasures.some(g=>g[0]===id)))
  ||(s.phase==='draft'&&finalFloor(s))||(atSea(s)&&!treasures.some(([id])=>id===s.rel[5]))
  ||!valid(s.left,0,turnCount(s))||!valid(s.nudges,0,1+Number(s.rel.includes('key'))+Number(s.windfall?.kind==='nudge'))||!valid(s.mask,0,6)
  ||!valid(s.reroll,0,1+(atSea(s)?5:0)+s.floor+Number(s.windfall?.kind==='reroll'))||![s.best,s.wins].every(n=>valid(n)))return null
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
  if(input.stage!==undefined||s.bank<targetFor(s))return null
  s.phase='passage'
 }
 const b=s.prev?.before,legacy=s.classic&&s.prev&&s.prev.base===undefined
 if(s.prev&&(!b||Object.keys(b).some(k=>!older.mark.includes(k))||!valid(s.prev.points)||s.prev.points+b.bank!==s.bank||s.rules===2&&!valid(b.idx,0,15)))return null
 // The rules replay the last landing. Runs from before v1.2 did not store enough for that
 const checked=move(legacy?'report':'sane',words(s))
 if(!checked.length)return null
 if(!legacy){
  older.settle(s,checked,k=>collection[k][0])
  if(b){
   const start={...s,...b,prev:null}
   s.prev={...s.prev.skull?older.trapped(b,s.idx):evaluate(start,s.idx,!!s.prev.nudged),boost:b.boost,before:b}
  }
 }else s.prev={points:s.prev.points,n:faces(s)[s.idx],i:s.idx,nudged:!!s.prev.nudged,before:b,boost:b.boost,hit:!!s.prev.hit,details:[]}
 return s
}
