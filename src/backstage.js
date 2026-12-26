import {blanks,face} from './cards.js'
import {inscription} from './lettering.js'
import {prize} from './prizes.js'
import {painted} from './ready.js'
import {card,collection,rarity} from './run.js'
import {windowFrame} from './synergy.js'
// Pictures are decoded and handed to the graphics card when they are first drawn. So a piece
// of each page is drawn once behind the lobby, too faint to see
const one=[0,1,2,3].map(rank=>collection.find(([id])=>rarity(id)===rank)[0])
const table=(...cells)=>'<div class="album">'+cells.join('')+'</div>'
const pieces=[
 ...one.map(id=>table('<div class="mount">'+face(id,{bonds:true})+'</div>')),
 table('<div class="tiles">'+one.map(id=>'<button class="tile grade g'+rarity(id)+'"><span class="medal">'+prize(card(id).model)+'</span><b>'+card(id).name+'</b></button>').join('')+'</div>',windowFrame),
 '<div class="table" style="--cards:3"><div class="hand">'+blanks(3)+'</div></div>',
 '<button class="close"></button><h2 class="heading">Relics</h2><button class="action">'+inscription('Back')+'</button><button class="sub">Back</button>'
]
export function* rehearsePages(host,covered){
 for(const [i,html] of pieces.entries())yield async()=>{
  if(!covered())return
  const css=i===5?'wide deck':'wide shelf',node=document.createElement('div')
  node.className='backstage';node.inert=true;node.ariaHidden='true'
  // it takes the styles of the real dialog, which comes first in the page and is the one found
  node.innerHTML='<section id="sheet" class="glass '+css+'"><div class="leaf '+css+'">'+html+'</div></section>'
  host.append(node)
  await painted();await painted();await painted()
  node.remove()
 }
}
