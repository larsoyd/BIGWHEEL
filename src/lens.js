// A small wheel that shows where a card pays: every wedge with what the card changes about it
import {glyph} from './glyphs.js'
import {brief,signed,wayOf} from './worth.js'
const fmt=new Intl.NumberFormat('en-US').format
export const suits=[['hearts','♥','#ff7da6','#c40a45'],['diamonds','♦','#6fdcff','#0a63b8'],['spades','♠','#c899ff','#6a1fc4'],['gold','★','#ffe96b','#d98200']]
const spin=(chart,turn)=>chart.turns.find(t=>t.turn===turn)
const cellsOf=(chart,{turn,pick,nudged})=>spin(chart,turn).cells.slice((nudged*3+pick)*16,(nudged*3+pick+1)*16)
const shift=c=>c.state===2&&c.old===2||c.state!==c.old?c.pay-c.was:0
const acts=c=>c.state!==c.old||c.pay!==c.was||c.nudge||c.spin||c.lasts
// The average change of a spin, where all wedges count as often as they come up
export function average(chart,view){
 const odds=chart.after.odds,all=odds.reduce((a,b)=>a+b)
 return cellsOf(chart,view).reduce((sum,c,i)=>sum+shift(c)*odds[i],0)/all
}
const views=chart=>chart.turns.flatMap(({turn,nudges})=>[0,1].flatMap(nudged=>nudged&&!nudges?[]:[0,1,2].map(pick=>({turn,pick,nudged}))))
const weight=(chart,view)=>cellsOf(chart,view).reduce((sum,c,i)=>sum+(Math.abs(shift(c))+(acts(c)?30:0))*chart.after.odds[i],0)*(view.nudged?.05:1)
// Where the card does the most. Nothing if it never touches the wheel
export function bestView(chart){
 let best=null,most=0
 for(const view of views(chart)){
  const n=weight(chart,view)
  if(n>most*1.02){best=view;most=n}
 }
 return best
}
export const busy=(chart,view)=>cellsOf(chart,view).some(acts)
export const topWedge=(chart,view)=>cellsOf(chart,view).reduce((best,c,i,all)=>Math.abs(shift(c))>Math.abs(shift(all[best]))?i:best,0)
export const payAt=(chart,view,wedge)=>cellsOf(chart,view)[wedge]
const at=(r,i)=>[r*Math.sin(i*Math.PI/8),-r*Math.cos(i*Math.PI/8)].map(n=>n.toFixed(1))
const ring=(near,far,i,wide)=>'M'+at(far,i-wide)+'A'+far+' '+far+' 0 0 1 '+at(far,i+wide)+'L'+at(near,i+wide)+'A'+near+' '+near+' 0 0 0 '+at(near,i-wide)+'Z'
const label=(css,r,i,text,size)=>{const [x,y]=at(r,i);return '<text class="'+css+'" x="'+x+'" y="'+y+'"'+(size?' font-size="'+size+'"':'')+'>'+text+'</text>'}
const EDGE=121
// How wide the letters of the display face are, in shares of its size
const advance={1:.331,'+':.355,'−':.311,'.':.229,',':.236}
const span=text=>[...String(text)].reduce((n,c)=>n+(advance[c]??.494),0)
// As large as the look asks for and as small as the room demands
export const sized=(text,room,most)=>Math.min(most,room/span(text)).toFixed(1)
// The rim outside of the wedges that a card changes says by how much
export function wheel(chart,view,wedge){
 const cells=cellsOf(chart,view),{faces,kinds,odds}=chart.after,paid=cells.some(shift),later=!paid&&cells.some(c=>c.lasts)
 // what every wedge does alike is said once, beside the wheel
 const live=cells.filter(c=>c.state===2),apart=what=>live.some(c=>c[what]!==live[0][what]),[nudges,spins]=['nudge','spin'].map(apart)
 const slices=cells.map((c,i)=>{
  const d=shift(c),kind=[1,2,3,0].findIndex(k=>kinds[i]>>k&1),[,sign,,paint]=suits[kind<0?3:kind],soon=later&&c.lasts
  return '<g data-wedge="'+i+'" class="'+(soon?'later':wayOf(d))+(acts(c)?' lit':'')+(i===wedge?' on':'')+(odds[i]?'':' never')+'"><path class="slice" fill="'+(c.state===1?'#1c1522':paint)+'" d="'+ring(32,86,i,.485)+'"/>'+
   (c.state===1?'':label('face',70,i,faces[i],sized(faces[i],23,16))+(nudges&&c.nudge||spins&&c.spin?'':label('suit',47,i,sign)))+
   (d?'<path class="rim" d="'+ring(89,EDGE-3,i,.47)+'"/>'+label('shift',103.5,i,brief(d),sized(brief(d),23,14)):soon?'<path class="rim" d="'+ring(89,95,i,.47)+'"/>':'')+'</g>'
 }).join('')
 const marks=cells.flatMap((c,i)=>[c.state===1&&['Skull',64],nudges&&c.nudge&&['Nudge',47,c.nudge],spins&&c.spin&&['Spin',47,c.spin]].filter(Boolean).slice(0,1).map(([name,r,n])=>{
  const [x,y]=at(r,i).map(n=>(50+50*n/EDGE).toFixed(1))
  return '<i class="mark '+wayOf(n??0)+'" style="left:'+x+'%;top:'+y+'%">'+glyph(name)+(n?'<b>'+(n>0?'+':'−')+'</b>':'')+'</i>'
 })).join('')
 const mean=10*Math.round(average(chart,view)/10)
 return '<div class="disc"><svg viewBox="'+[-EDGE,-EDGE,2*EDGE,2*EDGE].join(' ')+'" aria-hidden="true"><circle class="rail" r="'+(EDGE-1)+'"/>'+slices+'</svg>'+marks+'<div class="hub">'+(later?glyph('Clock')+'Pays later':'<b class="'+wayOf(mean)+'">'+(mean?signed(mean):'0')+'</b>a spin')+'</div></div>'
}
export const controls=chart=>'<div class="suits" role="group" aria-label="Suit you pick">'+suits.slice(0,3).map(([name,sign,ink,deep],i)=>
  '<button data-lens="pick-'+i+'" aria-label="Pick '+name+'" style="--ink:'+ink+';--deep:'+deep+'"><b>'+sign+'</b><span></span></button>').join('')+'</div>'+
 '<div class="turns" role="group" aria-label="Spin of the floor"><small>Spin</small>'+chart.turns.map(({turn})=>'<button data-lens="turn-'+turn+'">'+(turn+1)+'</button>').join('')+'</div>'+
 '<button class="nudgedKey" data-lens="nudged" aria-label="After a nudge" title="After a nudge">'+glyph('Nudge')+'Nudged</button>'
const pictures={match:'Match',grow:'Rise',rust:'Fall',charge:'Bolt',cannon:'Twin',cache:'Chest',saber:'Times'}
// How a landing pays, and what it would pay without the card
const extra=(icon,n,word)=>n?'<p class="later '+wayOf(n)+'">'+glyph(icon)+' <span><b>'+signed(n)+'</b> '+word+(Math.abs(n)>1?'s':'')+'</span></p>':''
export function receipt({face,steps,pay,was,name,mine,lasts,nudge,spin}){
 const total=n=>'<b>'+fmt(Math.round(n))+'</b>'
 const rows=steps.map(e=>'<li class="'+(e.id===mine?'mine ':'')+(/^[−÷≤]/.test(e.sign)?'cost':'gain')+'" title="'+name(e.id)+'">'+
  (pictures[e.id]?glyph(pictures[e.id]):'<span class="pic" data-pic="'+e.id+'"></span>')+'<i>'+e.sign+'</i>'+total(e.total)+'</li>').join('')
 return '<ol><li><span>Wheel</span>'+total(face)+'</li>'+rows+'</ol>'+
  '<p class="without">'+(pay===was?'The same without it':'Without it <b class="'+wayOf(was-pay)+'">'+fmt(was)+'</b>')+'</p>'+extra('Spin',spin,'spin')+extra('Nudge',nudge,'nudge')+(lasts?'<p class="later">'+glyph('Clock')+(pay===was?' Later spins change':' Later spins too')+'</p>':'')
}
