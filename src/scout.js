import {solver} from './solver.js'
import {foresight} from './foresight.js'
import {advisor,strongest} from './synergy.js'
import {isDealt} from './run.js'
const LAST=3
// Looking ahead costs the page a ms or two, so it waits for a frame with that much to spare
const spare=run=>{
 if(!globalThis.requestIdleCallback){setTimeout(run,90);return}
 const look=left=>left.didTimeout||left.timeRemaining()>2.5?run():requestIdleCallback(look,{timeout:300})
 setTimeout(()=>requestIdleCallback(look,{timeout:300}),70)
}
// Works out what the player will want to know next, and keeps the figures on an open page up to date
export function scout({hire=solver,later=spare}={}){
 let runs=[],news=false,due=false
 const mind=hire({told(){news=true;plan()}}),seer=foresight(mind),panel=advisor(seer)
 function plan(){
  if(due||!runs.length)return
  due=true
  later(()=>{due=false;for(const s of runs)seer.prepare(s)})
 }
 return {
  pack:seer.pack,figures:seer.figures,deal:seer.run,ahead:seer.ahead,roads:seer.roads,open:panel.open,turn:panel.turn,
  // The window follows with the next frame, whose models are drawn after it
  point(id){if(id&&id!==panel.at){panel.point(id);news=true}},
  get at(){return panel.at},
  // The runs that the player may look at. Those that are over have no questions left
  watch(...list){
   runs=list.filter(s=>s&&isDealt(s)&&!['won','lost'].includes(s.phase))
   plan()
  },
  // The floor is over, and so are the questions about it
  leave(){mind.clear()},
  pairs:s=>strongest(s,id=>seer.ties(s,id,LAST)),
  // Once a frame
  tick(){if(news){news=false;panel.paint()}}
 }
}
