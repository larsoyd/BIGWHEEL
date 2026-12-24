import {prize} from './prizes.js'
import {card} from './run.js'
import {known} from './dealt.js'
import {chances} from './cards.js'
import {change,grip,reason} from './words.js'
const fmt=new Intl.NumberFormat('en-US').format
// Nobody notices a smaller difference
const LEAST=500,STRONG=5000
const chips=n=>(n<0?'−':'+')+fmt(Math.abs(n))+' chips'
const way=gain=>gain===null||gain===undefined||Math.abs(gain)<LEAST?'even':gain>0?'gain':'cost'
// What a card does with everything else in the run, the best match first
export function ledger(s,id,ties){
 const others=s.cards.filter(c=>c!==id)
 if(!ties)return {rows:others.map(id=>({id,gain:undefined,change:'…',way:'even',text:'',sum:'',chips:''})),apart:[]}
 const all=[...s.cards,id],at=all.indexOf(id)
 const told=ties.map(tie=>{
  const other=all[tie.i],a=known(other),b=known(id),{text,sum,more}=reason(tie,a,b,grip(tie.i,at,a,b))
  return {id:other,gain:tie.gain,change:tie.gain===null?'?':change(tie.gain),way:way(tie.gain),text,sum,chips:more?chips(more):''}
 })
 return {rows:told.filter(e=>e.text).sort((a,b)=>(b.gain??-Infinity)-(a.gain??-Infinity)),apart:told.filter(e=>!e.text).map(e=>e.id)}
}
export const medals=['Supernova','Black Hole','Aurora','Arc Flash','Showtime','Skeleton Crew']
// The pairs of a run that bring the most together, each with a model of its own
export function strongest(s,tiesOf){
 const pairs=s.cards.flatMap((b,at)=>(tiesOf(b)??[]).filter(tie=>tie.i<at&&tie.gain>=STRONG).map(({i,gain})=>({a:s.cards[i],b,gain})))
 return pairs.sort((x,y)=>y.gain-x.gain).slice(0,medals.length).map((pair,i)=>({...pair,name:medals[i]}))
}
const named=id=>'<b class="grade g'+card(id).rank+'">'+card(id).name+'</b>'
const listed=ids=>ids.map(named).join(', ').replace(/, (?=[^,]*$)/,ids.length>2?', and ':' and ')

// Keeps the figures on the cards and in the window up to date with what the solver has found out
export function advisor(insight){
 let root,run,state,id='',heading,panel,rows=new Map()
 const written=new WeakMap()
 function write(node,html){
  if(written.get(node)===html)return
  written.set(node,html);node.innerHTML=html
 }
 function row(id){
  if(!rows.has(id)){
   const node=document.createElement('li')
   node.innerHTML=prize(card(id).model)+'<p>'+named(id)+' <span></span></p><em></em>'
   rows.set(id,node)
  }
  return rows.get(id)
 }
 function paint(){
  if(!root?.isConnected)return
  for(const node of root.querySelectorAll('[data-chance]'))write(node,chances(insight(state,node.dataset.chance)))
  for(const node of root.querySelectorAll('.pocket .face'))node.classList.toggle('at',node.dataset.action==='take-'+id)
  if(!panel||!id)return
  const {rows:list,apart}=ledger(state,id,insight(state,id).ties),[title,ties,rest]=panel.children
  write(title,named(id)+' <span>'+heading+'</span>')
  for(const e of list){
   const node=row(e.id),[,text,share]=node.children
   node.className=e.way
   write(text.lastElementChild,e.text+(e.sum?': <span>'+e.sum+'</span>':''))
   write(share,e.change.replace(/^[+−]/,'<i>$&</i>')+(e.chips?'<small>'+e.chips+'</small>':''))
  }
  ties.replaceChildren(...list.map(e=>row(e.id)))
  ties.classList.toggle('dense',list.length>7)
  write(rest,apart.length?'Nothing in common with '+listed(apart)+'.':list.length?'':'Every relic you pick shows up here with what the two do for each other.')
 }
 return {
  paint,
  // The cards lie in this part of the page
  open(node,s,first,words){
   if(root!==node||run!==s)rows=new Map()
   // the run may move on while its cards are still on their way out
   root=node;run=s;state={...s};id=first;heading=words;panel=node.querySelector('.synergy');paint()
  },
  point(next){id=next},
  get at(){return id}
 }
}
// An empty window. The advisor fills it
export const windowFrame='<aside class="synergy" aria-label="Synergies"><h4></h4><ol></ol><p></p></aside>'
