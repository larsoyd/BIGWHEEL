import {atSea,crossing} from './blacktide.js'
import {styles} from './run.js'
import {prize} from './prizes.js'
import {inscription} from './lettering.js'

const fmt=new Intl.NumberFormat('en-US').format
const short=[
 'Each match raises the next match by 1×, up to 5×.',
 'Collect three suits for 22% of the goal. Gold fills a gap.',
 'Spend two spins for 2×. A lone spin pays 1.25×.',
 'Switch suits and match for 100 plus the opposite wedge.'
]
const labels=['Heat','Collect','Power','Switch']
const stock=[3,1,0,2]
const primary=(text,action)=>'<button class="launch" data-door="'+action+'">'+inscription(text)+'</button>'
const link=(text,action)=>'<button class="ticket" data-door="'+action+'">'+text+'</button>'
const ornament='<i class="filigree" aria-hidden="true"></i>'
const frame='<div class="trim" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'
const pip='<svg class="pip" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0 15 9 24 12 15 15 12 24 9 15 0 12 9 9Z" fill="currentColor"/></svg>'
const desktop=location.protocol==='game:'
export function front(state,active,icon){
 return frame+'<section class="billboard" aria-label="Big Wheel main menu">'+
  '<div class="edition">'+ornament+(active&&atSea(state)?'Blacktide':'Neon Royale &amp; Blacktide')+ornament+'</div>'+
  (active?'<p class="carry">'+(crossing(state)&&['draft','passage'].includes(state.phase)?'Set sail for Blacktide':'Stage '+state.stage+' · Floor '+(state.floor+1)+' / 6')+' &nbsp; ◆ &nbsp; '+fmt(state.total+state.bank)+' chips &nbsp; ◆ &nbsp; '+styles[state.style].name+'</p>':'')+
  primary(active?'Continue':'New run',active?'resume':'choose')+
  '<nav>'+(active?link('New run','choose'):'')+link('How to play','help')+link('Settings','settings')+'</nav>'+
  '</section><footer class="marqueeFoot"><span>Best run <b>'+fmt(state.best)+'</b></span>'+pip+'<span>Wins <b>'+fmt(state.wins)+'</b></span></footer>'+
  '<button class="ticket seaDebug" data-door="blacktide" title="Practice without changing your saved run">Debug · Blacktide</button>'+
  '<div class="houseKeys"><button data-door="sound" class="houseKey" aria-label="Sound" title="Sound (M)">'+icon+'</button>'+
  (desktop?'<button data-door="quit" class="houseKey" aria-label="Quit game" title="Quit game"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 2v10M6 5a9 9 0 1 0 12 0"/></svg></button>':'')+'</div>'
}
export function picker(selected,active){
 return frame+'<section class="audition" aria-label="New run">'+
  '<div class="edition">'+ornament+'New run'+ornament+'</div><h1>Choose your playstyle</h1>'+
  '<div class="deckStyles" role="group" aria-label="Playstyles">'+styles.map((m,i)=>
   '<button class="styleCard g'+stock[i]+'" data-door="select" data-pick="'+i+'" aria-pressed="'+(selected===i)+'" aria-keyshortcuts="'+(i+1)+'" style="--shine:'+m.tone+';--slot:'+i+'">'+
   '<small>'+(i+1)+' &nbsp; '+labels[i]+'</small>'+prize(m.art)+'<b>'+m.name+'</b><span>'+short[i]+'</span><i aria-hidden="true">✓</i></button>').join('')+
  '</div><p>'+(active?'Starting a new run replaces your current run. Your best score stays.':'You can change style before the first spin of each floor.')+'</p>'+
  primary('Start run','start')+link('Back','back')+'</section>'
}
