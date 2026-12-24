import {previewPlan} from './plan.js'
import {explain} from './explain.js'
import {prize} from './prizes.js'
import {card} from './run.js'
import {known} from './dealt.js'
import {chances} from './cards.js'
import {grip,pairing} from './words.js'
const ROWS=3,STRONG=5000
// The best of many, the first one on top. What hurts is never left out
export function foremost(all){
 const list=all.toSorted((a,b)=>b.value-a.value),good=list.filter(e=>e.value>0),bad=list.slice(good.length)
 const harms=Math.min(bad.length,Math.max(1,ROWS-good.length))
 return [...good.slice(0,ROWS-harms),...bad.slice(bad.length-harms)]
}
// What the relics of a run change about a card. Without an answer yet there are no rows
export function ledger(s,id,ties){
 const all=s.cards.includes(id)?s.cards:[...s.cards,id],at=all.indexOf(id)
 const told=(ties??[]).flatMap(tie=>{
  const own=known(all[tie.i]),mine=known(id),e=pairing(tie,own,mine,grip(tie.i,at,own,mine))
  return e?[{id:all[tie.i],...e}]:[]
 })
 return {rows:ties?foremost(told):null,marks:s.cards.filter(c=>c!==id).map(id=>({id,way:told.find(e=>e.id===id)?.way??''}))}
}
export const medals=['Supernova','Black Hole','Aurora','Arc Flash','Showtime','Skeleton Crew']
// The pairs of a run that bring the most together, each with a model of its own
export function strongest(s,tiesOf){
 const pairs=s.cards.flatMap((b,at)=>(tiesOf(b)??[]).filter(tie=>tie.i<at&&tie.gain>=STRONG).map(({i,gain})=>({a:s.cards[i],b,gain})))
 return pairs.sort((x,y)=>y.gain-x.gain).slice(0,medals.length).map((pair,i)=>({...pair,name:medals[i]}))
}
const named=id=>'<b class="grade g'+card(id).rank+'">'+card(id).name+'</b>'

// Keeps the figures on the cards and in the window up to date with what the solver has found out
export function advisor(insight){
 let root,run,state,id='',heading,panel,rows=new Map(),icons=new Map(),shown=''
 const written=new WeakMap()
 function write(node,html){
  if(written.get(node)===html)return
  written.set(node,html);node.innerHTML=html
 }
 // Each relic keeps its picture, wherever it comes up next
 function once(made,id,tag,html){
  if(!made.has(id))made.set(id,Object.assign(document.createElement(tag),{innerHTML:html()}))
  return made.get(id)
 }
 function row(e){
  const node=once(rows,e.id,'li',()=>prize(card(e.id).model)+'<p></p><em></em>'),[,text,number]=node.children
  node.querySelector('details')?.remove()
  node.removeAttribute('title')
  node.className=e.way
  if(root.matches('.holdings,.deck')&&e.withCard!==undefined){
   const details=document.createElement('details'),selected=id,run=state
   details.innerHTML='<summary>Why '+e.big+' chips?</summary><div></div>'
   details.ontoggle=()=>{
    if(details.open&&!details.lastElementChild.childElementCount)
     details.lastElementChild.innerHTML='<div>'+e.example+'<br>Without '+e.without+' · With '+e.withCard+'</div>'+explain(run,selected,e)
   }
   node.append(details)
   write(text,named(e.id)+'<span>'+e.example+'</span>')
  }else write(text,named(e.id)+e.effect+'<strong>'+[e.when,e.sum].filter(Boolean).join('<br>')+'</strong>')
  number.hidden=!!node.querySelector('details')
  write(number,e.big+(e.small?'<small>'+e.small+'</small>':''))
  return node
 }
 function icon({id,way}){
  const node=once(icons,id,'i',()=>prize(card(id).model))
  node.className=way;node.title=card(id).name
  return node
 }
 function note(text){
  const node=once(rows,'note','li',()=>'')
  node.className='note';write(node,text)
  return node
 }
 function paint(){
  if(!root?.isConnected)return
  for(const node of root.querySelectorAll('[data-chance]'))write(node,chances(insight(state,node.dataset.chance)))
  for(const node of root.querySelectorAll('.pocket .face'))node.classList.toggle('at',node.dataset.action==='take-'+id)
  if(!panel||!id)return
  const {rows:list,marks}=ledger(state,id,insight(state,id).ties),now=JSON.stringify([id,list,marks])
  if(shown===now)return
  shown=now
  const [title,ties,foot]=panel.children
  const comparing=root.matches('.holdings,.deck')
  for(const key of panel.querySelectorAll('[data-preview]'))key.setAttribute('aria-pressed',String(key.dataset.preview===id))
  if(root.matches('.deck'))ties.scrollTop=0
  const examples=list?.some(e=>e.withCard!==undefined)
  write(title,named(id)+'<span>'+(comparing?(examples?'How it works with your cards':'How this card interacts') :heading)+'</span>')
  if(comparing)foot.firstElementChild.textContent=root.matches('.deck')?'Current build':'Other cards'
  const plan=root.matches('.deck')?previewPlan(state,id):''
  const advice=plan?once(rows,'advice','li',()=> ''):null
  if(advice){advice.className='advice';write(advice,plan)}
  ties.replaceChildren(...(advice?[advice]:[]),...list?.length?list.map(row):[note(list?marks.length?'No strong interaction found with your other cards.':'Pick up a relic to see how it works with your playstyle.':'Working it out…')])
  foot.lastElementChild.replaceChildren(...marks.map(icon))
  foot.hidden=!marks.length
 }
 return {
  paint,
  // The cards lie in this part of the page
  open(node,s,first,words){
   if(root!==node||run!==s)rows=new Map(),icons=new Map()
   // the run may move on while its cards are still on their way out
   root=node;run=s;state={...s};id=first;heading=words;panel=node.querySelector('.synergy');shown='';paint()
  },
  point(next){id=next},
  get at(){return id}
 }
}
// An empty window. The advisor fills it
export const windowFrame='<aside class="synergy" aria-label="With your relics"><h4></h4><ol></ol><footer><span>All your relics</span><div class="strip"></div></footer></aside>'
