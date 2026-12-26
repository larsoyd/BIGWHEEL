import {prize} from './prizes.js'
import {card,tiers} from './run.js'
import {named,percent} from './words.js'
import {glyph} from './glyphs.js'
import {signed,wayOf} from './worth.js'
const signs={1:'+',0:'±',[-1]:'−'},ways={1:'gain',0:'twist',[-1]:'cost'}
// The part of a line that says how much
const strong=text=>text.replace(/(?<=\b(?:adds?|pays?|gives?|costs?|loses?|moves?|by|at|least|most|next|are|with|Targets) )(?:×\d+|[\d,]*½|[\d,]+[%×]?)(?= |$)/g,'<b>$&</b>')
// Suits stand in the colours of the wheel
const suited=text=>text.replace(/\b(heart|diamond|spade|gold)s?\b[,.]?/gi,(word,suit)=>'<i class="'+suit.toLowerCase()+'">'+word+'</i>')
// A summary and the sentence that explains it. Older cards have a sentence only
export const effect=({sign,icon,text,head,say},prior,style)=>'<span class="effect '+ways[sign]+'">'+(icon?'<span class="sign">'+glyph(icon)+'<i>'+signs[sign]+'</i></span>':'<i>'+signs[sign]+'</i>')+
 ' <span class="say">'+(head?'<span class="act">'+named(head,prior,style)+'</span> <small>'+say.map(part=>'<span>'+suited(named(part,prior,style))+'</span>').join(' ')+'</small>':strong(text))+'</span></span>'
const styled=id=>card(id).k>=100
export const kind=id=>tiers[card(id).rank]+(styled(id)?' playstyle':'')
// In a list of relics the rarity says enough
export const brand=id=>styled(id)?'Playstyle':tiers[card(id).rank]
// Dots stand for a figure that is being worked out, a question mark for one that nobody can tell
const figure=n=>n===undefined?'…':n===null?'?':percent(n)
export function chances({now,after,only}={}){
 if(only)return '<b class="even">'+figure(after)+'</b>'
 const shift=[now,after].every(Number.isFinite)?after-now:0
 return figure(now)+' <i>→</i> <b class="'+(Math.abs(shift)<500?'even':shift>0?'gain':'cost')+'">'+figure(after)+'</b>'
}
// How a card fits a build: what it adds to a floor, and a ribbon that says why
export const ribbon=({way,text})=>'<span class="ribbon '+way+'"><b>'+text+'</b></span>'
export function payout(bond){
 if(!bond)return '<span class="sum"><b>'+(bond===null?'?':'…')+'</b><small>chips a floor on average</small></span><span class="ribbon"><b>'+(bond===null?'Nobody can tell':'Checking relics')+'</b></span>'
 const {brings}=bond
 return '<span class="sum '+wayOf(brings)+'"><b>'+signed(brings)+'</b><small>chips a floor on average</small></span>'+ribbon(bond)
}
// Its two parts, each above what it comes from: the rules of the card and the relics beside it
const share=(name,n)=>'<span class="caption">'+name+(n===undefined?'':' <b class="'+wayOf(n)+'">'+signed(n)+'</b>')+'</span>'
export const own=bond=>share('On its own',bond?.alone)
// The relics that matter most to it. The others are one sum, so that all adds up
const SHOWN=3
// A digit and the edges of a tag, in parts of the text, and the room that a card has for a row
const DIGIT=.46,EDGES=.95,ROOM=12
const mate=({value,about,picture})=>'<span class="mate '+wayOf(value)+'" title="'+about+'">'+picture+'<b>'+signed(value)+'</b></span>'
export function row(mates,shown=mates.length===SHOWN+1?SHOWN+1:SHOWN){
 const rest=mates.slice(shown),cells=mates.slice(0,shown).map(({id,value})=>({value,about:'With '+card(id).name,picture:prize(card(id).model)}))
 if(rest.length)cells.push({value:rest.reduce((sum,m)=>sum+m.value,0),about:rest.map(m=>card(m.id).name+' '+signed(m.value)).join(', '),picture:'<small>'+rest.length+' more</small>'})
 const wide=cells.reduce((sum,c)=>sum+DIGIT*signed(c.value).length+EDGES,0)
 // numbers that would run into each other leave the place of one relic to the sum
 return wide>ROOM&&shown>1?row(mates,Math.min(shown,mates.length)-1):{cells,wide}
}
export function rail(bond){
 if(!bond)return bond===null?'':'<span class="pending">'+share('With your relics')+'<span class="mates">'+mate({value:0,about:'',picture:'<span class="art"></span>'})+'</span></span>'
 if(!bond.mates.length)return ''
 return share('With your relics',bond.combos)+'<span class="mates">'+row(bond.mates).cells.map(mate).join('')+'</span>'
}
// Name, rarity and a line for each effect, in the order in which a player reads them
export function face(id,{tag='div',attrs='',badge='',note='',purpose='',more=[],goal='',odds,bonds=false,foot='',prior}={}){
 const {name,model,rank,lines}=card(id)
 return '<'+tag+' class="face grade g'+rank+(bonds?' told':'')+'"'+attrs+'>'+
  '<span class="crest">'+(badge?'<small class="badge">'+badge+'</small>':'')+'<small class="kind">'+(note||(badge?tiers[rank]:kind(id)))+'</small><span class="medal">'+prize(model)+'</span><b class="name" style="--n:'+name.length+'">'+name+'</b></span>'+
  (bonds?'<span class="payout" data-bond="'+id+'">'+payout()+'</span>':'')+
  '<span class="print">'+(purpose?'<span class="purpose">'+purpose+'</span>':'')+(bonds?'<span data-own="'+id+'">'+own()+'</span>':'')+'<span class="rules">'+[...lines,...more].map(l=>effect(l,prior,styled(id))).join('')+'</span></span>'+
  (bonds?'<span class="rail" data-rail="'+id+'">'+rail()+'</span>':'')+
  (goal?'<span class="chance"><span>'+goal+'</span> <span class="figures" data-chance="'+id+'">'+chances(odds)+'</span></span>':'')+foot+'</'+tag+'>'
}
// A card with a back, which can't be picked before it has turned over
export const pocket=(id,{key,action='take',...rest})=>'<div class="pocket"><div class="turn"><div class="reverse" aria-hidden="true"></div>'+
 face(id,{tag:'button',attrs:' data-action="'+action+'-'+id+'" aria-keyshortcuts="'+key+'" disabled aria-hidden="true"',...rest})+'</div></div>'
export const blanks=n=>'<div class="pocket blank"><div class="turn"><div class="reverse" aria-hidden="true"></div></div></div>'.repeat(n)
