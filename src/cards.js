import {prize} from './prizes.js'
import {card,tiers} from './run.js'
import {percent} from './words.js'
import {glyph} from './glyphs.js'
import {signed,wayOf} from './worth.js'
const signs={1:'+',0:'±',[-1]:'−'},ways={1:'gain',0:'twist',[-1]:'cost'}
// The part of a line that says how much
const strong=text=>text.replace(/(?<=\b(?:adds?|pays?|gives?|costs?|loses?|moves?|by|at|least|most|next|are|with) )(?:×\d+|[\d,]*½|[\d,]+[%×]?)(?= |$)/g,'<b>$&</b>')
export const effect=({sign,icon,text})=>'<span class="effect '+ways[sign]+'">'+(icon?'<span class="sign">'+glyph(icon)+'<i>'+signs[sign]+'</i></span>':'<i>'+signs[sign]+'</i>')+' <span>'+strong(text)+'</span></span>'
const styled=id=>card(id).k>=100
export const kind=id=>tiers[card(id).rank]+(styled(id)?' playstyle':' relic')
// In a list of relics the rarity says enough
export const brand=id=>styled(id)?'Playstyle':tiers[card(id).rank]
// Dots stand for a figure that is being worked out, a question mark for one that nobody can tell
const figure=n=>n===undefined?'…':n===null?'?':percent(n)
export function chances({now,after}={}){
 const shift=[now,after].every(Number.isFinite)?after-now:0
 return figure(now)+' <i>→</i> <b class="'+(Math.abs(shift)<500?'even':shift>0?'gain':'cost')+'">'+figure(after)+'</b>'
}
// What a card does together with a run, short enough to take in at a glance
const SHOWN=3
export const verdict=({way,links,text})=>'<span class="verdict '+way+'">'+text+(links?' <span class="links">'+glyph('Link').repeat(links)+'</span>':'')+'</span>'
export function tray(bond){
 if(!bond)return '<span class="verdict">'+(bond===null?'Nobody can tell':'Checking your relics…')+'</span>'
 const {brings,mates}=bond
 return verdict(bond)+
  '<span class="brings '+wayOf(brings)+'"><b>'+signed(brings)+'</b> chips a floor</span>'+
  (mates.length?'<span class="mates">'+mates.slice(0,SHOWN).map(m=>'<span class="mate '+wayOf(m.value)+'" title="With '+card(m.id).name+'">'+prize(card(m.id).model)+'<b>'+signed(m.value)+'</b></span>').join('')+'</span>':'')
}
// Name, rarity and a line for each effect, in the order in which a player reads them
export function face(id,{tag='div',attrs='',badge='',purpose='',more=[],goal='',odds,bonds=false,foot=''}={}){
 const {name,model,rank,lines}=card(id)
 return '<'+tag+' class="face grade g'+rank+'"'+attrs+'>'+
  '<span class="crest"><small class="badge">'+badge+'</small>'+prize(model)+'<b class="name" style="--n:'+name.length+'">'+name+'</b></span>'+
  '<span class="print">'+(purpose?'<span class="purpose">'+purpose+'</span>':'')+'<span class="kind">'+kind(id)+'</span>'+[...lines,...more].map(effect).join('')+
  (bonds?'<span class="tray" data-bond="'+id+'">'+tray()+'</span>':'')+
  (goal?'<span class="chance"><span>'+goal+'</span> <span class="figures" data-chance="'+id+'">'+chances(odds)+'</span></span>':'')+'</span>'+foot+'</'+tag+'>'
}
// A card with a back, which can't be picked before it has turned over
export const pocket=(id,{key,action='take',...rest})=>'<div class="pocket"><div class="turn"><div class="reverse" aria-hidden="true"></div>'+
 face(id,{tag:'button',attrs:' data-action="'+action+'-'+id+'" aria-keyshortcuts="'+key+'" disabled aria-hidden="true"',...rest})+'</div></div>'
export const blanks=n=>'<div class="pocket blank"><div class="turn"><div class="reverse" aria-hidden="true"></div></div></div>'.repeat(n)
