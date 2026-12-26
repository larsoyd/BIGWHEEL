// A small wheel that shows where a card pays: every wedge with what the card changes about it
import {glyph} from './glyphs.js'
import {suit} from './suits.js'
import {brief,signed,wayOf} from './worth.js'
const fmt=new Intl.NumberFormat('en-US').format
export const suits=['Hearts','Diamonds','Spades'],SIZE=960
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
// Where things lie on the wheel, in parts of its rim
export const places={hub:.3,suit:.51,face:.735,edge:.92,tag:1}
const at=(r,i)=>[r*Math.sin(i*Math.PI/8),-r*Math.cos(i*Math.PI/8)].map(n=>n.toFixed(1))
const slice=(near,far,i,wide)=>'M'+at(far,i-wide)+'A'+far+' '+far+' 0 0 1 '+at(far,i+wide)+'L'+at(near,i+wide)+'A'+near+' '+near+' 0 0 0 '+at(near,i-wide)+'Z'
export const wedges=(chart,view)=>cellsOf(chart,view).map(c=>({skull:c.state===1,lit:!!acts(c)}))
// Tags on the rim say what a card adds to a landing there
export function wheel(chart,view,wedge){
 const cells=cellsOf(chart,view),paid=cells.some(shift),later=!paid&&cells.some(c=>c.lasts)
 const pin=(css,r,i,html)=>{const [x,y]=at(50*r,i).map(n=>50+ +n);return '<i class="'+css+'" style="left:'+x+'%;top:'+y+'%">'+html+'</i>'}
 const pins=cells.map((c,i)=>{
  const d=shift(c)
  return (c.state===1?pin('bones',.66,i,glyph('Skull')):'')+
   (d?pin('tag '+wayOf(d)+(i===wedge?' on':''),places.tag,i,brief(d)):'')
 }).join('')
 const mean=10*Math.round(average(chart,view)/10)
 return '<div class="disc"><canvas class="replica" width="'+SIZE+'" height="'+SIZE+'"></canvas><svg viewBox="-100 -100 200 200" aria-hidden="true">'+
  cells.map((c,i)=>'<path data-wedge="'+i+'"'+(i===wedge?' class="on"':'')+' d="'+slice(100*places.hub,100*places.edge,i,.49)+'"/>').join('')+'</svg>'+pins+
  '<div class="hub">'+(later?'<span>Changes<br>later spins</span>':'<b class="'+wayOf(mean)+'">'+(mean?signed(mean):'0')+'</b>per spin')+'</div></div>'
}
// Many spins stand in two rows of the same length
const across=n=>n>5?Math.ceil(n/2):n
export const controls=chart=>'<div class="suits" role="group" aria-label="Suit you pick">'+suits.map((name,i)=>
  '<button class="suitKey" data-suit="'+i+'" data-lens="pick-'+i+'" aria-label="Pick '+name+'">'+suit(i)+'<b></b></button>').join('')+'</div>'+
 '<div class="turns" role="group" aria-label="Spin of the floor" style="--across:'+across(chart.turns.length)+'"><small>Spin</small>'+chart.turns.map(({turn})=>'<button data-lens="turn-'+turn+'">'+(turn+1)+'</button>').join('')+'</div>'+
 '<button class="nudgedKey" data-lens="nudged" aria-label="After a nudge" title="After a nudge">'+glyph('Nudge')+'Nudged</button>'
const pictures={match:'Match',grow:'Rise',rust:'Fall',charge:'Bolt',cannon:'Twin',cache:'Chest',saber:'Times'}
const more=(n,word)=>n?' <span class="'+wayOf(n)+'"><b>'+signed(n)+'</b> '+word+(Math.abs(n)>1?'s':'')+'</span>':''
// How a landing pays, step by step. A long chain keeps the largest steps that fit
const ROOM=32,DIGIT=.46
const span=(kept,rest,face,pay)=>2*DIGIT*(fmt(face).length+fmt(pay).length+2)+kept.reduce((sum,e)=>sum+DIGIT*e.sign.length+1.6,0)+(rest?3.2:0)
export function receipt({view,face,steps,pay,was,name,mine,lasts,nudge,spin}){
 const moved=steps.map((e,i)=>e.id===mine?Infinity:Math.abs(e.total-(steps[i-1]?.total??face)))
 const ranked=[...moved.keys()].sort((a,b)=>moved[b]-moved[a]||a-b)
 let kept=steps
 while(kept.length>1&&span(kept,kept.length<steps.length,face,pay)>ROOM){ranked.pop();kept=steps.filter((e,i)=>ranked.includes(i))}
 const rest=steps.length-kept.length
 const row=kept.map(e=>'<li class="step '+(e.id===mine?'mine ':'')+(/^[−÷≤]/.test(e.sign)?'cost':'gain')+'" title="'+name(e.id)+'">'+
  (pictures[e.id]?glyph(pictures[e.id]):'<span class="pic" data-pic="'+e.id+'"></span>')+'<b>'+e.sign.replace('≤','max ')+'</b></li>').join('')+(rest?'<li class="rest">'+rest+' more</li>':'')
 return '<span class="caption">'+suits[view.pick]+' on spin '+(view.turn+1)+(view.nudged?', nudged':'')+'</span>'+
  '<ol style="--steps:'+kept.length+'"><li class="from"><b>'+fmt(face)+'</b></li>'+row+'<li class="total '+wayOf(pay-was)+'"><b>= '+fmt(pay)+'</b></li></ol>'+
  '<p>'+(pay===was?lasts?'Pays the same now, changes later spins':'The same without it':'Without it <b>'+fmt(was)+'</b>'+(lasts?'<span>Later spins change too</span>':''))+more(spin,'spin')+more(nudge,'nudge')+'</p>'
}
