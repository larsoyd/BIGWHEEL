// The ways between two floors and the dealer who bars one, as the pages and the panels show them
import {effect} from './cards.js'
import {known} from './dealt.js'
import {dealerOf,isDealer,movesOf,purseOf,restOf} from './house.js'
import {prize} from './prizes.js'
const fmt=new Intl.NumberFormat('en-US').format
const kinds=['Steady way','Bold way','The dealer']
export const kindOf=id=>kinds[known(id).lane]
const gate=id=>'<span class="portal" data-portal="'+id+'">'+prize(known(id).model)+'</span>'
export const coins=(n,of=n)=>'<span class="purse" role="img" aria-label="'+n+' coin'+(n===1?'':'s')+'">'+Array.from({length:of},(_,i)=>'<i'+(i<n?'':' class="gone"')+'></i>').join('')+'</span>'
// The moves of a dealer, each beside the coins that it costs. The one that was announced stands out
export const table=(id,told=0)=>'<span class="moves">'+movesOf(id).map(({n,cost,lines})=>'<span class="move'+(n===told?' told':'')+'"><small>'+(n===told?'Next':'Move '+n)+'</small>'+coins(cost)+'<span>'+lines.map(l=>effect(l)).join('')+'</span></span>').join('')+'</span>'
const heading=text=>'<span class="caption">'+text+'</span>'
const rules=lines=>'<span class="rules">'+lines.map(l=>effect(l)).join('')+'</span>'
export function terms(id,told){
 if(!isDealer(id))return '<span class="print">'+rules(known(id).lines)+'</span>'
 const rest=restOf(id),helps=rest.filter(l=>l.sign>0)
 return '<span class="print">'+heading('Moves')+table(id,told)+rules(rest.filter(l=>l.sign<=0))+'</span><span class="print">'+heading('How to beat them')+rules(helps)+'</span>'
}
const plate=(id,told)=>{
 const {name}=known(id)
 return '<span class="crest"><small class="kind">'+kindOf(id)+'</small>'+gate(id)+'<b class="name" style="--n:'+name.length+'">'+name+'</b>'+(isDealer(id)?'<span class="stake">Starts with '+coins(purseOf(id))+'</span>':'')+'</span>'+terms(id,told)
}
const css=id=>'face way lane'+known(id).lane+(isDealer(id)?' foe':'')
// A way as a card that can be chosen
export const road=(id,{key,goal,usual,odds=''})=>'<div class="pocket"><div class="turn"><div class="reverse" aria-hidden="true"></div>'+
 '<button class="'+css(id)+'" data-action="take-'+id+'" aria-keyshortcuts="'+key+'" disabled aria-hidden="true"><small class="badge">'+key+'</small>'+plate(id)+
 '<span class="foot"><span class="toll"><small>Chips to clear</small><small>Clear odds</small>'+
 '<span class="figures"><b class="'+(goal>usual?'cost':goal<usual?'gain':'')+'">'+fmt(goal)+'</b></span><span class="figures" data-chance="'+id+'">'+odds+'</span></span><em class="claim">'+(isDealer(id)?'Take a seat':'Go this way')+'</em></span></button></div></div>'
// The same, while its floor is played
export const posted=(id,told)=>'<div class="'+css(id)+' posted">'+plate(id,told)+'</div>'
// What a dealer is about to do
export function threat(s){
 const it=dealerOf(s)
 if(!it)return ''
 const own=it.moves[it.told-1]
 return own?'Next: '+own.lines.map(l=>l.head).join(', '):it.coins<Math.min(...it.moves.map(m=>m.cost))?'Out of coins':'Bides their time'
}
// The plate beside the wheel: whose rules the floor has
export function sill(s){
 const {name,model,lines}=known(s.house),it=dealerOf(s)
 return prize(model)+'<span>'+(it?'':'<small>'+kindOf(s.house)+'</small>')+'<b style="--n:'+name.length+'">'+name+'</b>'+
  (it?coins(it.coins,Math.max(it.coins,purseOf(s.house)))+'<i>'+threat(s)+'</i>':'<i>'+lines[0].head+'</i>')+'</span>'
}
// What the rules make the player keep count of
const meter=(name,{n,all})=>'<span class="count"><small>'+name+'</small><span class="notches" role="img" aria-label="'+n+' of '+all+'">'+Array.from({length:all},(_,i)=>'<i'+(i<n?' class="full"':'')+'></i>').join('')+'</span></span>'
export const tallies=({contract,crates})=>(contract?meter('Contract',contract):'')+(crates?meter('Crates',crates):'')
