import {prize} from './prizes.js'
import {card} from './run.js'
import {ladder,nameOf,sheet} from './dealt.js'
import {chances,tray,verdict} from './cards.js'
import {glyph} from './glyphs.js'
import {average,bestView,busy,controls,payAt,receipt,topWedge,wheel} from './lens.js'
import {bond,signed,wayOf} from './worth.js'
const STRONG=5000
export const medals=['Supernova','Black Hole','Aurora','Arc Flash','Showtime','Skeleton Crew']
// The pairs of a run that bring the most together, each with a model of its own
export function strongest(s,tiesOf){
 const pairs=s.cards.flatMap((b,at)=>(tiesOf(b)??[]).filter(tie=>tie.i<at&&tie.gain>=STRONG).map(({i,gain})=>({a:s.cards[i],b,gain})))
 return pairs.sort((x,y)=>y.gain-x.gain).slice(0,medals.length).map((pair,i)=>({...pair,name:medals[i]}))
}
// What a card brings to a run, with the relics that it owes that to
export function bondOf(s,id,{worth,at}){
 if(!worth)return worth
 const all=s.cards.includes(id)?s.cards:[...s.cards,id],told=bond(worth,at)
 return {...told,mates:told.mates.map(m=>({...m,id:all[m.i]}))}
}
const fmt=new Intl.NumberFormat('en-US').format
const named=id=>'<b class="grade g'+card(id).rank+'">'+card(id).name+'</b>'
// What the card brings and how far a floor goes with it, against the target
export function gauge({floor,brings,alone,combos},goal){
 const before=floor-brings,most=1.07*Math.max(goal,floor,before,1),both=alone>0&&combos>0
 const piece=(css,n)=>'<i class="'+css+'" style="width:'+(100*n/most).toFixed(1)+'%"></i>'
 const part=(css,n,text)=>'<span class="'+css+wayOf(n)+'"><b>'+signed(n)+'</b> <span>'+text+'</span></span>'
 return '<p class="sums">'+part('all ',brings,'chips a floor')+'<span class="parts">'+part('',alone,'on its own')+part('',combos,'with your relics')+'</span></p>'+
  '<div class="bar">'+piece('base',Math.min(before,floor))+(both?piece('gain',alone)+piece('combo',combos):piece(wayOf(brings),Math.abs(brings)))+'<i class="goal" style="left:'+(100*goal/most).toFixed(1)+'%">'+glyph('Flag')+'</i></div>'+
  '<p class="reach"><span>Average floor '+fmt(before)+' → <b class="'+wayOf(brings)+'">'+fmt(floor)+'</b></span><span>Target '+fmt(goal)+'</span></p>'
}

// Keeps the figures on the cards and in the window up to date with what the solver has found out
export function advisor({insight,lens}){
 let root,run,state,id='',heading,panel,icons=new Map(),pictures=new Map(),shown='',seen='',glass=null
 const written=new WeakMap()
 function write(node,html){
  if(!node||written.get(node)===html)return
  written.set(node,html);node.innerHTML=html
 }
 // Each relic keeps its picture, wherever it comes up next
 function icon(id,value){
  if(!icons.has(id))icons.set(id,Object.assign(document.createElement('span'),{innerHTML:'<i>'+prize(card(id).model)+'</i><b></b>'}))
  const node=icons.get(id)
  node.className=wayOf(value);node.title=card(id).name
  write(node.lastElementChild,value?signed(value):'·')
  return node
 }
 const part=name=>panel.querySelector('.'+name)
 // The pictures of a receipt are kept too, since it changes with every wedge
 function picture(slot,k){
  const key=slot.dataset.pic+k
  if(!pictures.has(key))pictures.set(key,Object.assign(document.createElement('span'),{innerHTML:prize(card(slot.dataset.pic).model)}))
  slot.replaceChildren(pictures.get(key))
 }
 function aim(){
  const {chart,view,wedge,pays}=glass
  write(part('dial'),wheel(chart,view,wedge))
  for(const key of panel.querySelectorAll('[data-lens]')){
   const [what,n]=key.dataset.lens.split('-')
   key.setAttribute('aria-pressed',String(what==='nudged'?!!view.nudged:view[what]===+n))
   if(what==='nudged')key.disabled=!chart.turns.find(t=>t.turn===view.turn).nudges
   if(what==='turn')key.classList.toggle('acts',[0,1,2].some(pick=>busy(chart,{turn:+n,pick,nudged:0})))
   if(what==='pick'){
    const mean=10*Math.round(average(chart,{...view,pick:+n})/10)
    write(key.lastElementChild,mean?signed(mean):'0');key.lastElementChild.className=wayOf(mean)
   }
  }
  const cell=payAt(chart,view,wedge),t=cell.state===2?pays({...view,wedge}):null,all=[...state.cards,id]
  write(part('receipt'),t?receipt({face:t.face,steps:ladder(t,{who:by=>all[by],dead:false,first:t.first,from:t.bank}),pay:cell.pay,was:cell.was,mine:id,name:nameOf,lasts:cell.lasts,nudge:cell.nudge,spin:cell.spin}):
   '<p>'+(cell.state?'A skull pays nothing':'This wedge never comes up')+'</p>')
  part('receipt').querySelectorAll('[data-pic]').forEach(picture)
 }
 function look(){
  const {chart,pays}=lens(state,id),view=chart&&bestView(chart)
  glass=view&&{chart,pays,view,wedge:topWedge(chart,view)}
  part('lens').classList.toggle('idle',!view)
  write(part('keys'),view?controls(chart):'')
  if(view){aim();return}
  write(part('dial'),'<p>'+glyph(card(id).lines[0].icon)+'This card never touches the wheel. It pays off elsewhere.</p>')
  write(part('receipt'),'')
 }
 function paint(){
  if(!root?.isConnected)return
  for(const node of root.querySelectorAll('[data-chance]'))write(node,chances(insight(state,node.dataset.chance)))
  for(const node of root.querySelectorAll('[data-bond]'))write(node,tray(bondOf(state,node.dataset.bond,insight(state,node.dataset.bond))))
  for(const node of root.querySelectorAll('.pocket .face'))node.classList.toggle('at',node.dataset.action==='take-'+id)
  if(!panel||!id)return
  const told=bondOf(state,id,insight(state,id)),now=JSON.stringify([id,told])
  if(shown===now)return
  shown=now
  for(const key of panel.querySelectorAll('[data-preview]'))key.setAttribute('aria-pressed',String(key.dataset.preview===id))
  // a card that tells the verdict itself has no need of a second one
  write(part('title'),named(id)+(told&&!root.querySelector('[data-bond]')?verdict(told):''))
  write(part('gauge'),told?gauge(told,sheet(state)[state.phase==='draft'?'next':'goal']):'<p class="reach">'+(told===null?'Nobody can tell':'Working it out…')+'</p>')
  const value=new Map(told?.mates.map(m=>[m.id,m.value])),others=state.cards.filter(c=>c!==id)
  part('strip').replaceChildren(...others.map(c=>icon(c,value.get(c)??0)))
  part('strip').style.setProperty('--count',others.length)
  part('friends').hidden=!others.length
  for(const node of root.querySelectorAll('[data-mate]')){
   const n=value.get(node.dataset.mate)??0
   node.className=wayOf(n)
   write(node,n?glyph('Link')+signed(n):'')
  }
  if(seen!==id){seen=id;look()}
 }
 return {
  paint,
  // The cards lie in this part of the page
  open(node,s,first,words){
   if(root!==node||run!==s)icons=new Map(),pictures=new Map()
   // the run may move on while its cards are still on their way out
   root=node;run=s;state={...s};id=first;heading=words;panel=node.querySelector('.synergy');shown=seen='';glass=null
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
export const windowFrame='<aside class="synergy" aria-label="With your relics"><div class="top"><h4 class="title"></h4></div><div class="gauge"></div><div class="keys"></div><div class="lens"><div class="dial"></div><div class="receipt"></div></div><footer class="friends"><span>Combo with each relic</span><div class="strip"></div></footer></aside>'
