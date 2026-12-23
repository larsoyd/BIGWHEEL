// Runs from before relics were dealt from a seed. Their saves keep names, the rules know numbers
import {ask} from './engine.js'
import {orders,phases,read,tale} from './wire.js'

const sets=[2,4,8,1],kinds=['','spin','nudge','reroll']
const suitSet=seen=>sets.reduce((sum,bit,i)=>seen>>i&1?sum+bit:sum,0)
const suitMask=set=>sets.reduce((sum,bit,i)=>set&bit?sum+(1<<i):sum,0)
const deck=[]
const card=k=>deck[k]??=ask(orders.older,k)
export const mark=['idx','bank','left','boost','last','hit','turn','heat','mask','seen','landed']
export const before=s=>Object.fromEntries(mark.map(k=>[k,s[k]]))
const moment=(m,nudges)=>[m.bank,m.left,m.turn,m.turn%12,nudges,m.last<0?3:m.last,+m.hit,Math.min(m.heat,12),
 suitSet(m.seen),m.landed<0?0:sets[m.landed],m.mask,0,0,0,0,0,16,0]
// A run as the rules read it
export function words(s,{goal,place}){
 const r=s.prev,found=kinds.indexOf(s.windfall?.kind??''),turn=s.windfall?.turn??0
 const held=s.nudges+(r?.nudged?1:0)-(r&&found===2&&turn===s.turn?1:0),start=r?.before??s
 const drafting=s.phase==='draft',phase=drafting?(s.stage===1&&s.floor===5?4:3):phases.indexOf(s.phase)
 return [0,drafting?2:1,s.floor+(s.stage===2?6:0),1,goal,+(s.rules!==2),s.rel.length,0,0,0,0,0,0,0,0,0,
  ...moment(s,s.nudges),...moment(start,held),r?.boost??s.boost,s.idx,s.idx,start.idx??s.idx,s.idx,r?r.skull?2:1:0,phase,r?.nudged?1:0,0,0,r?.points??0,0,found,turn,
  1+s.rel.length,...card(45+s.style),...s.rel.flatMap(id=>card(place(id))),s.choices.length,...s.choices.flatMap(id=>card(place(id))),
  drafting?1:0,0,s.reroll,0,0,s.total,s.spins,0,0,0,0]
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
