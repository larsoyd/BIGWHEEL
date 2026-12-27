// Runs whose relics are dealt from a seed. The numbers in run are the truth, named fields show them
import {ask} from './engine.js'
import {cardWords,listWords,move,nameWords,orders,phases,read,readCards,renew,report,story,write} from './wire.js'
import {claim} from './foundry.js'
import {legible,lines,title} from './words.js'
import {models} from './casts.js'

export const coin=25
const fmt=new Intl.NumberFormat('en-US').format
const finds=['','spin','nudge','reroll']
let plain
// How strong no relic at all is, which every deal is measured from
export const base=()=>plain??=ask(orders.base)

const shelf=new Map()
export const known=id=>shelf.get(id)
// Since ruleset 4 a run makes the names and models of its cards itself
export function file(seed,card,rules=4){
 const id=card.k.toString(36)+'_'+seed.toString(36)+(rules>3?'_'+rules:'')
 if(!shelf.has(id)){
  const own=rules>3,name=own&&String.fromCharCode(...ask(nameWords(seed,card)))
  shelf.set(id,{...card,id,name:name||title(card),model:own?claim(id,seed,card):models[card.face],lines:lines(card.parts,card.k>=100)})
 }
 return id
}
// The rules of a floor are one thing for the player, named and shaped after the first of their cards
const LANE=4,HOUSE=112
export function way(seed,site,group){
 const own={...group[0],k:128*site+group[0].k},id=own.k.toString(36)+'_'+seed.toString(36)+'_4',parts=group.flatMap(c=>c.parts)
 if(!shelf.has(id))shelf.set(id,{...own,id,parts,group,site,lane:(group[0].k-HOUSE)/LANE,name:String.fromCharCode(...ask(nameWords(seed,own))),model:claim(id,seed,own),lines:lines(parts,false,true)})
 return id
}
// Four numbers in a row belong together
export const ways=(seed,site,cards)=>cards.filter(c=>c.k%LANE===0).map(({k})=>way(seed,site,cards.filter(c=>c.k-c.k%LANE===k)))
const sheets=new WeakMap()
export function sheet(s){
 if(!sheets.has(s.run))sheets.set(s.run,report(s.run))
 return sheets.get(s.run)
}

const trap={points:0,hit:false,n:0,details:[],steps:[],nudged:false,base:0,mult:1,bonus:0,flash:'',link:'',skull:true}
const acts=[1,2,3,4,14,16,20,21,28,38,13,22,23]
// What each card did to a payout, in the order in which the rules count
export function ladder(t,{who,dead,first,from}){
 const steps=[],sums=new Map(acts.map(does=>[does,new Map()]))
 for(const {by,does,amount} of t.parts){
  const sum=sums.get(does)
  if(!sum)continue
  if(does===3)sum.set(by,(sum.get(by)??1)*(1+amount))
  else if(does===28)sum.set(by,Math.min(sum.get(by)??Infinity,amount))
  else if(does===14)sum.set(by,Math.max(sum.get(by)??0,amount))
  else sum.set(by,(sum.get(by)??0)+amount)
 }
 let value=dead?0:t.face
 const tell=(id,op,sign,total)=>{value=total;steps.push({id,op,sign,total})}
 const every=(does,op,run)=>{for(const [by,amount] of sums.get(does))if(amount)run(who(by),op,amount)}
 if(!dead){
  if(t.grow)tell('grow','add','+'+fmt(t.grow),value+t.grow)
  every(1,'add',(id,op,n)=>tell(id,op,'+'+fmt(n*coin),value+n*coin))
  if(t.mark===2&&t.facing)tell('cannon','add','+'+fmt(t.facing),value+t.facing)
  every(20,'add',(id,op,n)=>tell(id,op,'−'+fmt(n*coin),Math.max(0,value-n*coin)))
  if(t.rust)tell('rust','add','−'+fmt(t.rust),Math.max(0,value-t.rust))
  const from=value
  let halves=2,times=1,parts=1
  const now=()=>from*halves/2*times/parts
  if(t.hit){halves=4;tell('match','mul','×2',now())}
  every(2,'mul',(id,op,n)=>{halves+=n;tell(id,op,'+'+(n>1?n>>1:'')+(n%2?'½':'')+'×',now())})
  every(3,'mul',(id,op,n)=>{times*=n;tell(id,op,'×'+fmt(n),now())})
  if(t.charge>1&&t.hit){times*=t.charge;tell('charge','mul','×'+fmt(t.charge),now())}
  if(t.mark===3&&t.hit){times*=2;tell('saber','mul','×2',now())}
  every(21,'mul',(id,op,n)=>{parts*=2**n;tell(id,op,'÷'+fmt(2**n),now())})
  // one rounding, to whole chips of the wheel, with a half going up
  const whole=coin*Math.floor(value/coin+.5)
  if(whole!==value){steps.at(-1).round=true;value=steps.at(-1).total=whole}
 }
 every(4,'extra',(id,op,n)=>tell(id,op,'+'+fmt(n*coin),value+n*coin))
 if(t.mark===1)tell('cache','extra','+250',value+250)
 every(14,'extra',(id,op,n)=>{if(value<n*coin)tell(id,op,'≥'+fmt(n*coin),n*coin)})
 // all that round up start from the same payout, and the largest result counts
 const raised=t.parts.filter(e=>e.does===15).map(({by,amount:n})=>[Math.ceil(value/(2*n*coin))*2*n*coin,by]).sort((a,b)=>b[0]-a[0])[0]
 if(raised?.[0]>value)tell(who(raised[1]),'extra','↑'+fmt(raised[0]),raised[0])
 if(t.also)every(16,'extra',(id,op)=>{if(!steps.some(e=>e.far)){tell(id,op,'+'+fmt(t.also),value+t.also);steps.at(-1).far=true}})
 every(28,'extra',(id,op,n)=>{if(value>n*coin)tell(id,op,'≤'+fmt(n*coin),n*coin)})
 if(first)every(38,'extra',(id,op)=>tell(id,op,'+'+fmt(first),value+first))
 // shares of the bank are added up before they are rounded down
 const share=(does,run)=>{
  let sum=0,done=0
  every(does,'bank',(id,op,n)=>{
   sum+=n
   const all=coin*Math.floor(t.bank/coin*Math.min(sum,10)/10),part=all-done
   done=all
   if(part)run(id,op,part)
  })
 }
 share(13,(id,op,n)=>tell(id,op,'+'+fmt(n),value+n))
 every(22,'bank',(id,op,n)=>tell(id,op,'−'+fmt(n*coin),value-n*coin))
 share(23,(id,op,n)=>tell(id,op,'−'+fmt(n),value-n))
 // nobody loses more than the floor holds
 if(value+from<0)steps.at(-1).total=0-from
 return steps
}
const names={match:'Match',cache:'Chest',cannon:'Cannon',saber:'Cutlass',grow:'Raised numbers',rust:'Lowered numbers',charge:'Charged match'}
export const nameOf=id=>names[id]??known(id)?.name??''

function landing(s,r){
 const p=r.play
 if(!p.rest)return null
 const pick=p.pick%3,vent=p.pick>2&&{vent:true},before={bank:coin*p.before.bank,left:p.before.left,idx:p.origin,boost:pick},nudged=!!p.pushed
 if(p.rest===2&&!nudged)return {...structuredClone(trap),i:p.fell,boost:pick,...vent,before}
 const t=story(s.run),dead=p.rest===3&&!nudged
 const first=nudged&&t.parts.some(e=>e.does===38)?coin*p.first:0
 const steps=ladder(t,{who:by=>s.cards[by]??s.house,dead,first,from:before.bank})
 return {points:t.points+first,hit:!!t.hit,i:t.wedge,n:dead?0:t.face,details:steps.map(e=>nameOf(e.id)+' '+e.sign),steps,boost:pick,...vent,nudged,spared:dead,
  base:t.base,mult:t.plus/2*t.times/2**t.halves,bonus:t.extras,flash:steps.some(e=>e.id===s.cards[0])?nameOf(s.cards[0]):'',link:'',before}
}
// Shows what a list of numbers says
export function settle(s,list){
 const r=read(list),p=r.play,m=p.now
 s.run=list
 s.stage=r.entry.site<6?1:2;s.floor=r.entry.site%6
 s.phase=['style',phases[p.phase],'draft','route'][r.stage]
 s.cards=r.build.map(c=>file(r.seed,c,s.rules));s.rel=s.cards.slice(1);s.style=s.cards[0]??''
 // runs of an older make have neither ways nor a valve
 if(r.age)Object.assign(s,{house:ways(r.seed,r.entry.site,r.house)[0]??'',valve:false})
 s.choices=s.phase==='route'?ways(r.seed,r.entry.site+1,r.offers):r.offers.map(c=>file(r.seed,c,s.rules))
 s.bank=coin*m.bank;s.total=coin*r.total;s.spins=r.spins
 for(const k of ['left','turn','nudges','heat'])s[k]=m[k]
 s.last=m.last===3?-1:m.last;s.idx=p.wedge;s.reroll=sheet(s).rerolls;s.lives=r.lives;s.picks=r.picks
 s.fate=p.fate-1
 if(p.found)s.windfall={kind:finds[p.found],turn:p.foundTurn}
 else delete s.windfall
 s.prev=landing(s,r);s.hit=!!s.prev?.hit
 // a suit that is closed for now gives way to the open one that pays best
 const {suits}=sheet(s)
 if(s.phase==='ready'&&!suits[s.boost].open)s.boost=suits.map((e,i)=>[e.open?e.pays:-1,i]).sort((a,b)=>b[0]-a[0])[0][1]
 return s
}
// A run from the list that a deal came up with, which may have been worked out ahead
export const begin=(words,best=0,wins=0)=>settle({rules:4,best,wins,boost:0,met:[]},words)
export const deal=(seed,best,wins)=>begin(ask(orders.deal,seed,base()),best,wins)
// The same with ways between the floors and a dealer on two of them, as new runs have it
export const sail=(seed,best,wins)=>begin(ask(orders.sail,seed,base()),best,wins)
// Puts a move to the rules and takes over what comes of it
export function play(s,name,order,refusal){
 const next=move(name,s.run,order)
 if(!next.length)throw Error(refusal)
 settle(s,next)
 s.best=Math.max(s.best,s.total+s.bank)
 if(s.phase==='won')s.wins++
 return s
}
export function preview(s,d){
 const seen=sheet(s),one=seen.nudges[(Math.abs(d)-1)*2+(d>0?1:0)],to=s.idx+d+32&15
 const skull=!one.open&&!!(read(s.run).play.shut>>to&1),i=one.open?one.wedge:to
 return {i,n:seen.faces[i],points:one.points,bank:one.bank,delta:one.open?one.bank-s.bank:0,valid:!!one.open,skull}
}
export const canNudge=s=>sheet(s).nudges.some(n=>n.open)
export function toss(s,random){
 const {parts}=sheet(s)
 return {a:random(parts),b:random(parts),die:random(256)}
}
export function pack(s,least=sheet(s).rank,rolled=read(s.run).rolled){
 return readCards(ask(orders.pack,base(),least,rolled,s.run,read(s.run).age?ask(routeWords(s)):[]))
}
export function offer(s,cards){
 play(s,'offer',{cards:[cards.length,...cards.flatMap(cardWords)]},'Draft unavailable')
 for(const c of read(s.run).offers)if(!s.met.some(w=>w[0]===c.k))s.met.push(cardWords(c))
}
// Where the rules hold a card, or the first one of a way
const slotOf=(s,id)=>s.phase==='route'?read(s.run).offers.findIndex(c=>c.k===known(id)?.group?.[0].k):s.choices.indexOf(id)
export const take=(s,id)=>play(s,'take',{a:slotOf(s,id)},'Unknown relic')
// The ways to the next floor, or the dealer who waits there. The seed settles them, not the player
export const routeWords=s=>[orders.routes,read(s.run).seed,read(s.run).entry.site+1]
export function lay(s,cards=readCards(ask(routeWords(s)))){
 return play(s,'offer',{cards:listWords(cards)},'No way on')
}
export const enter=(s,id)=>play(s,'take',{a:slotOf(s,id)},'Unknown route')
// The next floor's target once a card is taken, with the dealer who may bar that floor
export function targetWith(s,id,barred=[]){
 let next=move('take',barred.length?write({...read(s.run),picks:1}):s.run,{a:slotOf(s,id)})
 if(barred.length)next=move('take',move('offer',next,{cards:listWords(barred)}),{a:0})
 return report(next)[read(next).stage===1?'goal':'next']
}
// Every relic that this run has offered, in the order in which they came up
export const offered=s=>{
 const {seed}=read(s.run)
 return s.met.map(words=>file(seed,readCards([1,...words])[0],s.rules))
}
export function recover(input){
 const whole=n=>Number.isSafeInteger(n)&&n>=0
 const {run,met=[],boost=0,best=0,wins=0}=input
 if(![run,met].every(Array.isArray)||![0,1,2].includes(boost)||!whole(best)||!whole(wins))return null
 const shown=readCards(ask(orders.cards,met.length,...met.flat())),checked=move('sane',renew(run))
 if(shown.length!==met.length||!checked.length)return null
 const {build,offers,house}=read(checked)
 if(![...build,...offers,...house,...shown].every(card=>card.parts.length&&card.parts.every(legible)))return null
 return settle({rules:input.rules,best,wins,boost,met:shown.map(cardWords)},checked)
}
