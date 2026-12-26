import bytes from './timing.js'
import {voice} from './engine.js'
import {curve,follow,shown} from './curve.js'
// One clock, one list of timelines and one owner for each thing that moves. The compiled
// rules say what the time is, which cues have come and who may move a thing
let say,clock=[0,0],step=0,quiet=false,moment=-1
const ask=(...words)=>(say??=voice(new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(bytes.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))))))(words)
const PASS=1,LAY=2,BEGIN=3,ORDER=4,CLAIM=6,HOLDS=7,RELEASE=8,TRAVEL=9,DUE=12,HEARD=13,TAKEN=14,THINGS=256
const TICK=0,SKIP=1,DROP=2,TURN=3,HOLD=4,GO=5
const micro=seconds=>Math.max(0,Math.round(seconds*1e6))
// Seconds of play at the last frame, and by now. Time that nobody sees doesn't count.
// While something comes due both are that very moment, whenever the next frame came
export const shownAt=()=>(moment<0?clock[1]:moment)/1e6
export const now=()=>moment<0?ask(PASS,micro(performance.now()/1000),1,...clock)[1]/1e6:moment/1e6
export const seen=on=>{clock=ask(PASS,micro(performance.now()/1000),+!on,...clock)}
// How many wedges the wheel turns from one to another, after so many whole turns
export const travel=(start,goal,turns=0)=>ask(TRAVEL,start,goal,turns)[0]
// The act that a key stands for where the player is, and whether an act is taken there
export const heard=(sight,key)=>ask(HEARD,...sight,key)[0]
export const taken=(sight,act)=>!!ask(TAKEN,...sight,act)[0]
const plays=new Set,moving=new Set
// Cues and arrivals come one by one in the order of their times, then everything is shown
export function frame(ms){
 const before=clock[1]
 clock=ask(PASS,micro(ms/1000),1,...clock);step=(clock[1]-before)/1e6
 for(;;){
  let first=null,at=clock[1]
  for(const set of [plays,moving])for(const one of set){
   const {due}=one
   if(due<at||due===at&&!first){first=one;at=due}
  }
  if(!first)break
  moment=at
  try{first.come()}finally{moment=-1}
 }
 for(const play of plays)play.tick()
 for(const mover of moving)mover.draw()
}
// Without motion a thing is in its place at once, and only fades in or out there
export const isCalm=()=>quiet
export function calm(on){
 if(on===quiet)return
 quiet=on
 if(on)for(const mover of [...moving])mover.settle()
}
// How far a sound is, by the clock of the frames. The clock of a sound goes on in steps of its
// buffer and is late but never early, so the furthest that it was heard counts
export function playhead(sound){
 let ahead=-shownAt(),along=false
 return ()=>{
  const t=shownAt(),at=sound?.()??null
  if(at!==null)ahead=along?Math.max(ahead,at-t):at-t
  along=at!==null
  return t+ahead
 }
}
// A number that follows another one by the time that went by
export function chaser(rate,value=0){
 return goal=>value=quiet?goal:follow(value,goal,rate,step)
}

// A plan is made of waits, clips that draw their share, and cues. One that must come
// does so as well when the rest is skipped, dropped or turned back
export const wait=span=>({span})
export const clip=(span,draw)=>({span,draw})
export const cue=(run,must=true)=>({span:0,run,must})
const join=(kind,parts)=>parts.reduceRight((rest,part)=>({kind,parts:[part,rest]}))
export const after=(...parts)=>join(1,parts)
export const beside=(...parts)=>join(2,parts)
export function timeline(plan){
 const leaves=[],words=[]
 const write=({kind,parts,...leaf})=>{
  if(kind){words.push(kind);parts.forEach(write);return}
  words.push(0,micro(leaf.span));leaves.push(leaf)
 }
 write(plan)
 const [end,...starts]=ask(LAY,...words)
 if(end===undefined)throw Error('[flow] refused: a plan of '+leaves.length+' parts, '+words.join(' ').slice(0,80))
 const line=leaves.map((leaf,i)=>({...leaf,at:starts[i],long:micro(leaf.span),last:-1})).filter(leaf=>leaf.run||leaf.draw).sort((a,b)=>a.at-b.at)
 const cues=line.filter(leaf=>leaf.run),told=cues.flatMap(({at,must})=>[at,+must])
 let state=ask(BEGIN,end,micro(shownAt()),...told),next=0
 // cues in between two frames show nothing by themselves
 function order(what,show=true){
  if(state[6])return
  const answer=ask(ORDER,what,micro(shownAt()),...state,...told),came=new Set(answer.slice(7).map(i=>cues[i]))
  state=answer.slice(0,7);[next=Infinity]=ask(DUE,...state,...told)
  if(state[6])plays.delete(play)
  for(const part of line){
   if(came.has(part))part.run()
   if(!part.draw||!show&&!state[6]||state[0]<part.at&&part.last<0)continue
   const u=part.long?Math.min(1,Math.max(0,(state[0]-part.at)/part.long)):1
   if(u!==part.last)part.draw(part.last=u)
  }
 }
 const play={
  get due(){return next},come:()=>order(TICK,false),tick:()=>order(TICK),skip:()=>order(SKIP),drop:()=>order(DROP),turn:()=>order(TURN),hold:()=>order(HOLD),go:()=>order(GO),
  get over(){return !!state[6]},get at(){return state[0]/1e6}}
 plays.add(play);order(TICK)
 return play
}
export function later(span,run){
 const play=timeline(after(wait(span),cue(run,false)))
 return play.drop
}

// Each lane of a thing is a number on the way to its goal
const rest={x:0,y:0,size:1,sx:1,sy:1,turn:0,seen:1}
const px=n=>+n.toFixed(3)+'px'
const styles=[
 ['translate',['x','y'],({x=0,y=0})=>px(x)+' '+px(y)],
 ['scale',['size','sx','sy'],({size=1,sx=1,sy=1})=>[...new Set([size*sx,size*sy])].map(v=>+v.toFixed(5)).join(' ')],
 ['rotate',['turn'],({turn})=>+turn.toFixed(4)+'deg'],
 ['opacity',['seen'],({seen})=>+Math.min(1,Math.max(0,seen)).toFixed(4)],
 ['width',['w'],({w})=>px(w)],['height',['h'],({h})=>px(h)],['--corner',['corner'],({corner})=>px(corner)],['font-size',['type'],({type})=>px(type)]]
const writers=new WeakMap
// A thing whose styles have other owners too is written by its own function
export const through=(node,write)=>{write?writers.set(node,write):writers.delete(node)}
function dress(node,values,home){
 if(writers.has(node)){writers.get(node)(values,home);return}
 const {style}=node
 const layers=[]
 for(const [name,lanes,text] of styles){
  if(!lanes.some(lane=>lane in values))continue
  if(home&&lanes.every(lane=>!(lane in rest)||(values[lane]??rest[lane])===rest[lane]))style.removeProperty(name)
  else style.setProperty(name,String(text(values)))
  if(lanes[0] in rest)layers.push(name)
 }
 if(home)style.removeProperty('will-change')
 else if(layers.length)style.setProperty('will-change',layers.join())
}
const movers=new WeakMap,free=[]
let things=0
function mover(node){
 if(movers.has(node))return movers.get(node)
 const lanes={}
 let thing=-1,waiting=[]
 const pose=()=>Object.fromEntries(Object.entries(lanes).map(([lane,way])=>[lane,way.span?shown(way,shownAt()):[way.goal,0,0]]))
 function draw(){
  const home=own.due<=micro(shownAt())
  if(home)for(const lane in lanes)lanes[lane]={goal:lanes[lane].goal}
  dress(node,Object.fromEntries(Object.entries(pose()).map(([lane,[place]])=>[lane,place])),home)
  if(!home)return
  moving.delete(own)
  const last=waiting.filter(({ticket})=>thing<0||ask(HOLDS,thing,ticket)[0])
  waiting=[]
  if(thing>=0){ask(RELEASE,thing,last[0].ticket);free.push(thing);thing=-1}
  for(const {done} of last)done?.()
 }
 // Who asks last moves the thing. It leaves from where it is shown, as fast as it goes
 function go(to,{from={},pose:held={},span=.3,delay=0,slow=false,done,gently=!quiet}={}){
  const was={...pose(),...held},going=moving.has(own),at=shownAt()
  if(thing<0)thing=free.pop()??(things<THINGS?things++:-1)
  waiting.push({ticket:thing<0?0:ask(CLAIM,thing)[0],done})
  for(const lane in to){
   if(!gently&&lane!=='seen'&&lane in rest&&to[lane]!==rest[lane])continue
   const first=held[lane]??(going&&was[lane]||(lane in from?[from[lane],0,0]:was[lane]??[rest[lane]??to[lane],0,0]))
   const [place,speed,force]=first,still=!speed&&!force,long=thing<0||!gently&&lane!=='seen'?0:quiet?Math.min(span,.12):span
   lanes[lane]=!long||still&&place===to[lane]?{goal:to[lane]}:curve(to[lane],first,long,at+(still&&!quiet?delay:0),still&&!slow)
  }
  moving.add(own);draw()
 }
 const own={get due(){return Math.max(...Object.values(lanes).map(way=>way.span?micro(way.since+way.span):0))},come:draw,draw,go,pose,settle(){go(Object.fromEntries(Object.entries(lanes).map(([lane,way])=>[lane,way.goal])),{done:waiting.at(-1).done,gently:true})}}
 movers.set(node,own)
 return own
}
export const move=(node,to,how)=>mover(node).go(to,how)
export const isMoving=node=>moving.has(movers.get(node))
// Place, speed and force of each lane, as it is shown
export const pose=node=>movers.get(node)?.pose()??{}
export function leave(node,to,how){
 node.inert=true
 move(node,to,{...how,done:()=>node.remove()})
}
// What an animation of the browser moves goes out from the place and strength that it shows
export function quench(node,animation,span,done){
 animation.onfinish=null;animation.commitStyles();animation.cancel()
 move(node,{seen:0},{pose:{seen:[+node.style.opacity,0,0]},span,done(){node.style.removeProperty('transform');done()}})
}
// Where a thing is shown: its middle, width and height, how far it leans, and how far its middle is
// from the point that it grows and turns around
function stand(node){
 const {left,top,width,height}=node.getBoundingClientRect(),{transform,transformOrigin,scale,rotate}=getComputedStyle(node)
 const {a,b,c,d,e,f}=new DOMMatrix(transform),[ox,oy]=transformOrigin.split(' ').map(parseFloat)
 const x=node.offsetWidth/2-ox,y=node.offsetHeight/2-oy,[sx=1,sy=sx]=scale==='none'?[]:scale.split(' ').map(Number)
 return {at:[left+width/2,top+height/2],wide:node.offsetWidth*Math.hypot(a,b)*sx,high:node.offsetHeight*Math.hypot(c,d)*sy,
  lean:Math.atan2(b,a)*180/Math.PI+(parseFloat(rotate)||0),arm:writers.has(node)?[0,0]:[a*x+c*y+e,b*x+d*y+f]}
}
// Place, speed and force that the middle gets from growing and turning around that point
function swing([size,grows,pulls],turn,[x,y]){
 const [angle,spins,twists]=turn.map(v=>v*Math.PI/180),cos=Math.cos(angle),sin=Math.sin(angle),across=x*cos-y*sin,down=x*sin+y*cos
 return [[size,0],[grows,size*spins],[pulls-size*spins*spins,2*grows*spins+size*twists]].map(([p,q])=>[p*across-q*down,p*down+q*across])
}
export const spot=node=>({...stand(node),x:[0,0,0],y:[0,0,0],size:[1,0,0],sx:[1,0,0],sy:[1,0,0],turn:[0,0,0],...pose(node)})
// Brings a thing to its place from the spot where it, or another one in its stead, was shown.
// A picture grows evenly and a box in both directions. Words keep their size
export function settle(node,was,{as='picture',...how}={}){
 const is=spot(node),grown=(name,side)=>was[name].map(v=>v*was[side]/is[side]*is[name][0]/was[name][0])
 if(!was.wide||!is.wide)return
 if(as!=='picture'){
  const lane=(name,k)=>was[name].map((v,j)=>j?v:was.at[k]-is.at[k]+is[name][0]),box=as==='box'
  mover(node).go({x:0,y:0,sx:1,sy:1},{...how,pose:{x:lane('x',0),y:lane('y',1),...box&&{sx:grown('sx','wide'),sy:grown('sy','high')}}})
  return
 }
 const size=grown('size','wide'),turn=[is.turn[0]+was.lean-is.lean,was.turn[1],was.turn[2]]
 const old=swing(was.size,was.turn,was.arm),held=swing(is.size,is.turn,is.arm),next=swing(size,turn,is.arm)
 const lane=(name,k)=>was[name].map((v,j)=>(j?v+old[j][k]:was.at[k]-is.at[k]+is[name][0]+held[0][k])-next[j][k])
 mover(node).go({x:0,y:0,size:1,...turn.some(v=>v)&&{turn:0}},{...how,pose:{size,turn,x:lane('x',0),y:lane('y',1)}})
}
// Changes the page and brings each thing from where it was shown to where it belongs now
export function flip(nodes,change,{delay=()=>0,...how}={}){
 const before=nodes.map(spot)
 change()
 nodes.forEach((node,i)=>settle(node,before[i],{...how,delay:delay(i)}))
}
