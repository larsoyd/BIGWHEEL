import {move,pose} from './flow.js'
import {prize} from './prizes.js'
import {card} from './run.js'
import {ladder,nameOf,sheet,targetWith} from './dealt.js'
import {chances,own,payout,rail,ribbon} from './cards.js'
import {glyph} from './glyphs.js'
import {average,bestView,busy,controls,payAt,receipt,topWedge,wedges,wheel} from './lens.js'
import {replicate} from './replica.js'
import {bond,signed,wayOf} from './worth.js'
const STRONG=5000
export const medals=['Supernova','Black Hole','Aurora','Arc Flash','Showtime','Skeleton Crew']
// The pairs of a run that bring the most together, each with a model of its own
export function strongest(s,tiesOf){
 const pairs=s.cards.flatMap((b,at)=>(tiesOf(b)??[]).filter(tie=>tie.i<at&&tie.gain>=STRONG).map(({i,gain})=>({a:s.cards[i],b,gain})))
 return pairs.sort((x,y)=>y.gain-x.gain).slice(0,medals.length).map((pair,i)=>({...pair,name:medals[i]}))
}
// What a card brings to a run, with the relics that it owes that to
export function bondOf(s,id,{worth,at,house}){
 if(!worth)return worth
 const all=s.cards.includes(id)?s.cards:[...s.cards,id],told=bond(worth,at,s.cards.includes(id)),mates=new Map()
 // the rules of a floor are one thing, however many cards they take
 for(const {i,value} of told.mates)mates.set(all[i]??house,(mates.get(all[i]??house)??0)+value)
 return {...told,mates:[...mates].map(([id,value])=>({id,value})).filter(m=>m.value).sort((a,b)=>Math.abs(b.value)-Math.abs(a.value))}
}
const fmt=new Intl.NumberFormat('en-US').format
const named=id=>'<b class="grade g'+card(id).rank+'">'+card(id).name+'</b>'
// How far an average floor goes without the card and with it, against the target
const sums=(before,after,way,goal,moved='')=>[['Floor without it',before,''],['Floor with it',after,way],['Target',goal,moved]].map(([name,n,css])=>'<span><small>'+name+'</small><b class="'+css+'">'+n+'</b></span>').join('')
export const gauge=({floor,brings},goal,moved=wayOf(0))=>sums(fmt(floor-brings),fmt(floor),wayOf(brings),fmt(goal),moved)
// The chart of the floor that a card is judged by, if that is at sea

// Keeps the figures on the cards and in the window up to date with what the solver has found out
export function advisor({insight,lens}){
 let root,run,state,id='',panel,pictures=new Map(),shown='',seen='',glass=null
 let written=new WeakMap(),last=new Map(),waits=false
 function write(node,html){
  if(!node||written.get(node)===html)return
  written.set(node,html);node.innerHTML=html
 }
 // What is being worked out anew keeps its last figures until then
 function known(name,ready,html){
  waits||=!ready
  const key=name+state.floor
  if(ready||!last.has(key))last.set(key,html)
  return last.get(key)
 }
 const part=name=>panel.querySelector('.'+name)
 // The pictures of a receipt are kept too, since it changes with every wedge
 function picture(slot,k){
  const key=slot.dataset.pic+k
  if(!pictures.has(key))pictures.set(key,Object.assign(document.createElement('span'),{innerHTML:prize(card(slot.dataset.pic).model)}))
  slot.replaceChildren(pictures.get(key))
 }
 function aim(){
  const {chart,view,wedge,pays}=glass,means=[0,1,2].map(pick=>10*Math.round(average(chart,{...view,pick})/10))
  write(part('dial'),wheel(chart,view,wedge))
  const plate=part('dial').querySelector('canvas')
  if(plate)replicate(plate,chart.after,wedges(chart,view))
  for(const key of panel.querySelectorAll('[data-lens]')){
   const [what,n]=key.dataset.lens.split('-')
   key.setAttribute('aria-pressed',String(what==='nudged'?!!view.nudged:view[what]===+n))
   if(what==='nudged')key.disabled=!chart.turns.find(t=>t.turn===view.turn).nudges
   if(what==='turn')key.classList.toggle('acts',[0,1,2].some(pick=>busy(chart,{turn:+n,pick,nudged:0})))
   if(what==='pick'){
    write(key.lastElementChild,means.some(Boolean)?signed(means[n]):'');key.lastElementChild.className=wayOf(means[n])
   }
  }
  const cell=payAt(chart,view,wedge),t=cell.state===2?pays({...view,wedge}):null,all=state.cards.includes(id)?state.cards:[...state.cards,id]
  write(part('receipt'),t?receipt({view,face:t.face,steps:ladder(t,{who:by=>all[by]??glass.house,dead:false,first:t.first,from:t.bank}),pay:cell.pay,was:cell.was,mine:id,name:nameOf,lasts:cell.lasts,nudge:cell.nudge,spin:cell.spin}):
   '<p>'+(cell.state?'A skull pays nothing':'This wedge never comes up')+'</p>')
  part('receipt').querySelectorAll('[data-pic]').forEach(picture)
 }
 function look(){
  glass=null
  const {chart,pays,house}=lens(state,id),view=chart&&bestView(chart)
  // the rules of the next floor are still on their way
  if(!pays)return
  seen=id
  glass=view&&{chart,pays,house,view,wedge:topWedge(chart,view)}
  part('lens').classList.toggle('idle',!view)
  write(part('keys'),view?controls(chart):'')
  for(const own of panel.children)move(own,{seen:1},{span:.22})
  if(view){aim();return}
  write(part('dial'),'<p><span class="sign">'+glyph(card(id).lines[0].icon)+'</span>Never touches the wheel</p>')
 }
 function paint(){
  if(!root?.isConnected)return
  waits=false
  for(const node of root.querySelectorAll('[data-chance]')){
   const id=node.dataset.chance,odds=insight(state,id)
   write(node,known('chance'+id,odds.now!==undefined&&odds.after!==undefined,chances(odds)))
  }
  for(const [key,fill] of [['bond',payout],['own',own],['rail',rail]])for(const node of root.querySelectorAll('[data-'+key+']')){
   const id=node.dataset[key],told=bondOf(state,id,insight(state,id))
   write(node,known(key+id,told!==undefined,fill(told)))
  }
  root.classList.toggle('counting',waits)
  for(const node of root.querySelectorAll('.pocket .face'))node.classList.toggle('at',node.dataset.action==='take-'+id)
  if(!panel||!id)return
  const told=bondOf(state,id,insight(state,id)),now=JSON.stringify([id,told])
  if(shown===now)return
  shown=now
  write(part('title'),named(id))
  const pack=state.phase==='draft',usual=sheet(state)[pack?'next':'goal'],offered=pack&&state.choices.includes(id),{house}=insight(state,id)
  const goal=offered?targetWith(state,id,house?card(house).group:[]):usual,moved=wayOf(offered?usual-targetWith(state,id):0)
  write(part('gauge'),known('gauge'+id,told!==undefined,told?gauge(told,goal,moved):sums(...told===null?['?','?']:['…','…'],'',fmt(goal),moved)))
  const value=new Map(told?.mates.map(m=>[m.id,m.value])),button=root.querySelector('[data-take]')
  if(button){button.dataset.action='take-'+id;write(button.querySelector('em'),'Take '+card(id).name)}
  for(const node of root.querySelectorAll('[data-mate]')){
   const n=value.get(node.dataset.mate)??0
   node.className=wayOf(n)
   write(node,n?glyph('Link')+signed(n):'')
  }
  if(seen!==id)look()
  // what does nothing on the wheel still moves the odds
  if(!glass)write(part('receipt'),'<span class="caption">Clear odds</span><span class="figures">'+chances(insight(state,id))+'</span>')
 }
 return {
  paint,
  // The cards lie in this part of the page
  open(node,s,first){
   if(root!==node||run!==s){pictures=new Map();last=new Map()}
   // the page may have been written anew on the nodes that were filled before
   written=new WeakMap()
   // the run may move on while its cards are still on their way out
   root=node;run=s;state={...s};id=first;panel=node.querySelector('.synergy');shown=seen='';glass=null
   // the window of a new pack is empty until its first card has turned over
   if(panel&&!id)for(const own of panel.children)if(!pose(own).seen)move(own,{seen:0},{span:0})
   if(panel)panel.onpointerover=e=>{
    const wedge=e.target.closest?.('[data-wedge]')?.dataset.wedge
    if(glass&&wedge!==undefined&&+wedge!==glass.wedge){glass.wedge=+wedge;aim()}
   }
   paint()
  },
  point(next){id=next},
  // Another suit, another spin or the wedges after a nudge
  turn(key){
   if(!glass)return
   const [what,n]=key.split('-'),view=what==='nudged'?{...glass.view,nudged:1-glass.view.nudged}:{...glass.view,[what]:+n}
   if(!glass.chart.turns.find(t=>t.turn===view.turn).nudges)view.nudged=0
   glass.view=view;aim()
  },
  get at(){return id}
 }
}
// An empty window. The advisor fills it
export const windowFrame='<aside class="synergy" aria-label="With your relics"><h4 class="title"></h4><div class="gauge"></div><div class="lens"><div class="dial"></div><div class="keys"></div></div><div class="receipt"></div></aside>'
