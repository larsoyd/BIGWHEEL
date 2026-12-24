import {prize} from './prizes.js'
import {card,tiers} from './run.js'
import {percent} from './words.js'
const signs={1:'+',0:'±',[-1]:'−'},ways={1:'gain',0:'twist',[-1]:'cost'}
export const effect=({sign,text})=>'<span class="effect '+ways[sign]+'"><i>'+signs[sign]+'</i> <span>'+text+'</span></span>'
export const kind=id=>tiers[card(id).rank]+(card(id).k>=100?' playstyle':' relic')
// Dots stand for a figure that is being worked out, a question mark for one that nobody can tell
const figure=n=>n===undefined?'…':n===null?'?':percent(n)
export function chances({now,after}={}){
 const shift=[now,after].every(Number.isFinite)?after-now:0
 return figure(now)+' <i>→</i> <b class="'+(Math.abs(shift)<500?'even':shift>0?'gain':'cost')+'">'+figure(after)+'</b>'
}
// Name, rarity and a line for each effect, in the order in which a player reads them
export function face(id,{tag='div',attrs='',badge='',purpose='',more=[],goal='',odds,foot=''}={}){
 const {name,model,rank,lines}=card(id)
 return '<'+tag+' class="face grade g'+rank+'"'+attrs+'>'+
  '<span class="crest"><small class="badge">'+badge+'</small>'+prize(model)+'<b class="name" style="--n:'+name.length+'">'+name+'</b></span>'+
  '<span class="print">'+(purpose?'<span class="purpose">'+purpose+'</span>':'')+'<span class="kind">'+kind(id)+'</span>'+[...lines,...more].map(effect).join('')+
  (goal?'<span class="chance"><span>'+goal+'</span> <span class="figures" data-chance="'+id+'">'+chances(odds)+'</span></span>':'')+'</span>'+foot+'</'+tag+'>'
}
// A card with a back, which can't be picked before it has turned over
export const pocket=(id,{key,action='take',...rest})=>'<div class="pocket"><div class="turn"><div class="reverse" aria-hidden="true"></div>'+
 face(id,{tag:'button',attrs:' data-action="'+action+'-'+id+'" aria-keyshortcuts="'+key+'" disabled aria-hidden="true"',...rest})+'</div></div>'
export const blanks=n=>'<div class="pocket blank"><div class="turn"><div class="reverse" aria-hidden="true"></div></div></div>'.repeat(n)
