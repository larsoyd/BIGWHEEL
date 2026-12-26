// What the panels beside the wheel say of a run, whichever kind it is
import {read,write} from './wire.js'
import {coin} from './dealt.js'
import {card,cost,isDealt,preview,secured,sheet,skulls,styleStatus,suits,threatened,tiers,turnCount} from './run.js'
import {suit} from './suits.js'
import {signed,way} from './signs.js'
const fmt=new Intl.NumberFormat('en-US').format
const short=new Intl.NumberFormat('en-US',{notation:'compact',maximumSignificantDigits:3}).format
const has=(s,test)=>s.cards.some(id=>card(id).parts.some(test))
const LEGENDS=70,SUITS=2**36,MATCHES=[2,13]

// Lamps: the spins that are left, those that the floor had, and how many the next turn takes
export function pips(s){
 const {left}=s
 if(!isDealt(s))return {left,all:turnCount(s),next:Math.min(cost(s),left)}
 const {pace}=sheet(s),last=s.turn?Math.min(pace,s.prev?.before.left??pace):0
 return {left,all:left+Math.max(0,s.turn-1)*pace+last,next:Math.min(pace,left)}
}
const steps=(s,bank=s.bank)=>[sheet(s).rare,sheet(s).epic].filter(n=>bank>=n).length
// Whether the pack got better on the way from one balance to another
export const rises=(s,from,to)=>steps(s,to)>steps(s,from)
export function perk(s){
 const {rank,rare,epic}=sheet(s),next=[rare,epic][steps(s)]
 const top=isDealt(s)&&!has(s,p=>p.does===LEGENDS)?3:2
 if(!next||rank>=top)return tiers[rank]+(rank===3?'':' or better')
 return (rank?tiers[rank]+' · ':'')+tiers[rank+1]+(rank?' ':' at ')+fmt(isDealt(s)?coin*Math.ceil(next/coin):next)
}
// Every nudge that the wheel could take, from the far left to the far right
export const moves=s=>(sheet(s).reach>1?[-2,-1,1,2]:[-1,1]).map(d=>({d,...preview(s,d)}))

export const bets=suits.map((name,i)=>'<button data-id="'+i+'" class="bet" aria-keyshortcuts="'+(i+1)+'">'+suit(i)+'<b>'+name+'</b><span class="odds"></span></button>').join('')
const SIDES={'-2':'Shift+A Shift+ArrowLeft','-1':'A ArrowLeft',1:'D ArrowRight',2:'Shift+D Shift+ArrowRight'}
// The buttons of a nudge, each with what it does to the chips
export const steering=(ways,left)=>'<div class="nudgeRow'+(ways.length>2?' wide':'')+'">'+ways.map(({d,valid,skull,n,points,delta})=>{
 const color=skull?'':way(delta)
 return '<button class="nudge '+(valid?'good':'')+'" data-nudge="'+d+'" aria-keyshortcuts="'+SIDES[d]+'" title="'+(skull?'A skull is there, or wakes there with the target':'Move to '+fmt(n)+' for '+fmt(points)+' chips')+'"'+(valid?'':' disabled')+'><span>'+(d<0?'Left':'Right')+(ways.length>2?' '+Math.abs(d):'')+'</span><b'+(color&&' class="'+color+'"')+'>'+(skull?'Skull':signed(delta))+'</b></button>'
}).join('')+'</div><p>'+left+' nudge'+(left===1?'':'s')+' left this floor</p>'

// The skulls to draw. Those that wake with the target stay off the wheel until a spin risks them,
// and a floor that is over keeps the ones it ended with
export const isOver=s=>['clear','passage','draft','route','won'].includes(s.phase)
const asleep=s=>{
 if(!isDealt(s))return skulls({...s,bank:0})
 const r=read(s.run)
 return skulls({...s,run:write({...r,play:{...r.play,now:{...r.play.now,bank:0}}})})
}
export const onWheel=(s,shown,spinning)=>spinning||!isOver(s)&&!secured(s)?skulls(s):shown??asleep(s)
// What stands between the next skull and the end of the run
export function danger(s){
 const spared=isDealt(s)&&read(s.run).play.now.ward>0
 return {exposed:!s.nudges&&!spared&&!s.lives,text:threatened(s)?'Nudge now':spared?'Relic saves':s.nudges?'Nudge saves':s.lives?'One more try':'Sudden death'}
}
// What a spin brings on average with each suit, and with the valve as it is
export function outlooks(s){
 const {suits,valves,parts}=sheet(s)
 return (s.valve?valves:suits).map(({open,pays})=>({open:!!open,pays:pays/parts}))
}
export const about=n=>'≈'+(n<9999.5?fmt(Math.floor(n+.5)):short(n))
// What goes on in a floor that a player has to know before the next spin
export function status(s){
 if(!isDealt(s))return styleStatus(s)
 const m=read(s.run).play.now,shift=coin*(m.grow-m.rust),out=[]
 if(shift)out.push((shift>0?'+':'−')+fmt(Math.abs(shift))+' on all numbers')
 if(m.charge)out.push('Next match ×'+(1+m.charge))
 if(m.lull)out.push('Skulls asleep')
 if(m.alert)out.push(m.alert+' more skull'+(m.alert===1?'':'s'))
 if(m.ward)out.push('A skull is spared')
 if(has(s,p=>Math.floor(p.needs/SUITS)%2))out.push(['♥','♦','♠'].map((sign,i)=>m.lamps>>i&1?sign:'○').join(' '))
 if(m.heat&&has(s,p=>MATCHES.includes(p.counts)))out.push(m.heat+' match'+(m.heat===1?'':'es'))
 return out.slice(0,2).join(' · ')||tiers[card(s.style).rank]
}
