import {role} from './role.js'
import {crossing} from './blacktide.js'
import {blanks,pocket} from './cards.js'
import {card,isDealt,styles} from './run.js'
import {inscription} from './lettering.js'

const fmt=new Intl.NumberFormat('en-US').format
const primary=(text,action)=>'<button class="launch" data-door="'+action+'">'+inscription(text)+'</button>'
const link=(text,action)=>'<button class="ticket" data-door="'+action+'">'+text+'</button>'
const ornament='<i class="filigree" aria-hidden="true"></i>'
const frame='<div class="trim" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'
const pip='<svg class="pip" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z" fill="currentColor"/></svg>'
const desktop=location.protocol==='game:'
export function front(state,active,icon,note=''){
 return frame+'<section class="billboard" aria-label="Big Wheel main menu">'+
  (active?'<p class="carry">'+(crossing(state)&&['draft','passage','route'].includes(state.phase)?'Set sail for Blacktide':'Stage '+state.stage+' · Floor '+(state.floor+1)+' / 6')+' &nbsp; ◆ &nbsp; '+fmt(state.total+state.bank)+' chips &nbsp; ◆ &nbsp; '+(isDealt(state)?card(state.style):styles[state.style]).name+'</p>':'')+
  (note?'<p class="carry" role="status">'+note+'</p>':'')+
  primary(active?'Continue':'New run',active?'resume':'choose')+
  '<nav>'+(active?link('New run','choose'):'')+link('How to play','help')+link('Settings','settings')+'</nav>'+
  '</section><footer class="marqueeFoot"><span>Best run <b>'+fmt(state.best)+'</b></span>'+pip+'<span>Wins <b>'+fmt(state.wins)+'</b></span></footer>'+
  '<div class="houseKeys"><button data-door="sound" class="houseKey" aria-label="Sound" title="Sound (M)">'+icon+'</button>'+
  (desktop?'<button data-door="quit" class="houseKey" aria-label="Quit game" title="Quit game"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 2v10M6 5a9 9 0 1 0 12 0"/></svg></button>':'')+'</div>'
}
// The playstyles that a new run deals, face down until the pack opens. None while they are being dealt
export function picker(choices,active){
 return frame+'<section class="audition" aria-label="New run">'+
  '<div class="edition">'+ornament+'New run'+ornament+'</div><h1>Choose your playstyle</h1>'+
  '<div class="hand" role="group" aria-label="Playstyles">'+(choices.length?choices.map((id,i)=>pocket(id,{key:i+1,action:'pick',badge:String(i+1),purpose:role(id),goal:'Clear floor 3'})).join(''):blanks(3))+'</div>'+
  '<p>You keep it for the whole run. The odds are for floor 3 without any relics.'+(active?' Starting replaces your current run.':'')+'</p>'+
  primary('Start run','start').replace('<button','<button disabled')+link('Back','back')+link('Skip reveal','skip')+'</section>'
}
