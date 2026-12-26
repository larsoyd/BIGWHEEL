// What the painters of the wheel and of the sea show between one state and the next
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
const pen=new Proxy({},{get:(o,name)=>o[name]??(()=>({addColorStop(){}})),set:(o,name,value)=>(o[name]=value,true)})
let ms=1000
// Nodes that keep what is written to them, one for each id that the page has
const page={},heard={}
function node(){
 const kept=new Map(),marks=new Set(),kin=[],style=new Proxy({setProperty:(name,v)=>kept.set(name,String(v)),removeProperty:name=>kept.delete(name),getPropertyValue:name=>kept.get(name)??''},{get:(o,name)=>o[name]??kept.get(name)??'',set:(o,name,v)=>(kept.set(name,String(v)),true)})
 const own={style,kept,kin,dataset:{},hidden:false,inert:false,parent:null,className:'',width:9,height:9,getContext:()=>pen,setAttribute(){},getAnimations:()=>[],animate:(frames,options)=>{const run={frames,options,cancel(){run.off=true;own.faked=undefined},commitStyles(){kept.set('opacity',String(own.faked));kept.set('transform','raised')}};(own.runs??=[]).push(run);return run},
  classList:{add:(...names)=>names.forEach(name=>marks.add(name)),remove:(...names)=>names.forEach(name=>marks.delete(name)),toggle:(name,on)=>on?marks.add(name):marks.delete(name),contains:name=>marks.has(name)},
  append(...more){for(const n of more){n.parent=own;kin.push(n)}},after(n){own.parent?.append(n)},remove(){if(own.parent)own.parent.kin.splice(own.parent.kin.indexOf(own),1);own.parent=null},
  querySelector:name=>own[name]??=node(),children:[],addEventListener(name,run){(own.on??={})[name]=run}}
 own.appendChild=own.append;own.cloneNode=()=>{const copy=node();for(const [name,v] of kept)copy.kept.set(name,v);return copy}
 return own
}
const listen=(name,run)=>(heard[name]??=[]).push(run),tell=(name,event={})=>heard[name].forEach(run=>run(event))
Object.assign(globalThis,{performance:{now:()=>ms},innerWidth:1920,innerHeight:1080,devicePixelRatio:1,location:{protocol:'file:'},ResizeObserver:class{},addEventListener:listen,Image:class{},
 document:{getElementById:id=>id==='game'||id in page?page[id]??=node():null,createElement:node,createElementNS:node,activeElement:null,addEventListener:listen}})
globalThis.window=globalThis
for(const id of ['game','wheel','globe','cut','lights','suits'])page[id]=node()
page.wheel.parent=page.lights.parent=page.game
const {flow,engrave,tokens,harbor,relay,flick,Group,surprise,hushSurprise,awardDisplay,showtime,cabinet,plunger,reactions,punch}=await bundled(`
 export * as flow from './src/flow.js'
 export {engrave} from './src/skull.js'
 export {tokens} from './src/tokens.js'
 export {harbor} from './src/harbor.js'
 export {relay} from './src/dial.js'
 export {flick} from './src/motion.js'
 export {showtime} from './src/show.js'
 export {punch} from './src/surge.js'
 export {surprise,hush as hushSurprise} from './src/windfall.js'
 export {awardDisplay} from './src/award.js'
 export {cabinet} from './src/cabinet.js'
 export {plunger} from './src/plunger.js'
 export {reactions} from './src/response.js'
 export {Group} from 'three'`)
flow.frame(ms)
const near=(a,b,far=1e-6,note='')=>assert(Math.abs(a-b)<=far,note+' '+a+' is not '+b)
// Runs the clock and tells the largest step of each number from one frame to the next
function follow(seconds,look){
 let was=look(),most=was.map(()=>0)
 for(let i=0;i<Math.round(seconds*60);i++){ms+=1000/60;flow.frame(ms);const is=look();most=most.map((m,k)=>Math.max(m,Math.abs(is[k]-was[k])));was=is}
 return most
}
{// a skull grows out of its wedge and sinks back, the digits stay until it covers them
 const rotor=new Group(),told=[],danger=engrave(rotor,spots=>told.push([...spots])),up=()=>rotor.children.filter(g=>g.visible),at=g=>(Math.round(-g.rotation.z*8/Math.PI)+16)%16
 assert(danger([3]));const [first]=up();assert.equal(at(first),3);near(first.scale.x,1);assert.deepEqual(told.at(-1),[3]);assert(!danger([3]),'a wheel at rest is drawn again')
 assert(danger([3,8]));follow(.02,()=>[+danger([3,8])]);const second=up().find(g=>at(g)===8);assert(second.scale.x<.3&&second.scale.x>0);assert.deepEqual(told.at(-1),[3]);near(first.scale.x,1)
 // it grows around the middle of its wedge, so that never leaves its place
 const middle=()=>{const s=second.scale.x,r=1.89*s,z=second.rotation.z;return [second.position.x-r*Math.sin(z),second.position.y+r*Math.cos(z)]},[x,y]=middle()
 const [most]=follow(.4,()=>{danger([3,8]);const [a,b]=middle();near(a,x);near(b,y);return [second.scale.x]});assert(most<.25);near(second.scale.x,1);near(second.position.length(),0);assert.deepEqual(told.at(-1).sort(),[3,8]);assert(!danger([3,8]))
 danger([8]);assert.equal(up().length,2);assert.deepEqual(told.at(-1).sort(),[3,8]);follow(.4,()=>[+danger([8])]);assert.deepEqual(up().map(at),[8]);assert.deepEqual(told.at(-1),[8]);near(second.scale.x,1)
 // all of them move at once, and the one that comes back goes on from where it is
 danger([0,1,2,3,4,5]);follow(.1,()=>[+danger([0,1,2,3,4,5])]);const half=up().find(g=>at(g)===0).scale.x;danger([10,11,12,13,14,0]);assert(up().length>6);near(up().find(g=>at(g)===0).scale.x,half)
 follow(.5,()=>[+danger([10,11,12,13,14,0])]);assert.deepEqual(up().map(at).sort((a,b)=>a-b),[0,10,11,12,13,14]);assert(up().every(g=>g.scale.x===1))
}
{// the light on the next stop comes and goes, and it never crosses the wheel
 const rotor=new Group(),{foresee}=tokens(rotor),glow=rotor.children[1],look=i=>()=>{foresee(i,0);return [glow.visible?glow.material.opacity:0]},wedge=()=>Math.round(-glow.rotation.z*8/Math.PI)
 foresee(-1,0);assert(!glow.visible);foresee(4,0);assert(!glow.visible||glow.material.opacity<.1);let [most]=follow(.4,look(4));assert(most<.2);near(glow.material.opacity,.78);assert.equal(wedge(),4);assert(!foresee(4,0))
 let jumped=false;[most]=follow(.6,()=>{const was=wedge(),lit=look(9)();if(was!==wedge()&&lit[0]>.05)jumped=true;return lit});assert(most<.2&&!jumped);near(glow.material.opacity,.78);assert.equal(wedge(),9);follow(.4,look(-1));assert(!glow.visible)
}
{// the sea goes on from floor to floor, the monster rises where ship and fort went down
 const port=harbor();let scene;const renderer={render:s=>{scene=s}},paint=floor=>port(renderer,{width:9,height:9},0,{x:0,y:0},floor,0,0),named=name=>scene.children.find(o=>o.name===name)
 paint(0);const sky=scene.children.find(o=>o.material?.uniforms?.moon).material.uniforms,look=floor=>()=>{paint(floor);return [sky.storm.value,sky.moon.value.x,sky.moon.value.y]}
 near(sky.storm.value,0);let most=follow(1.2,look(1));near(sky.storm.value,.19);assert(most[0]>0&&most[0]<.02,'the storm jumps by '+most[0])
 const parts=['The Red Wake','Beacon Point','Kraken'].map(named);assert(parts.every(Boolean),scene.children.map(o=>o.name).join());paint(4);follow(1.2,look(4));const [ship,fort,kraken]=parts;assert(ship.visible&&fort.visible&&!kraken.visible)
 const high=ship.position.y;paint(5);follow(.02,()=>{paint(5);return [0]});assert(ship.visible&&kraken.visible&&kraken.position.y<-5);near(ship.position.y,high,.05)
 most=follow(1.8,()=>{paint(5);return [ship.position.y,fort.position.y,kraken.position.y]});assert(most.every(step=>step<.5),'a jump of '+most);assert(!ship.visible&&!fort.visible&&kraken.visible);assert(kraken.position.y>-.2)
 // a run that is opened there finds it there
 const own=harbor();own(renderer,{width:9,height:9},0,{x:0,y:0},5,0,0);assert(named('Kraken').visible&&named('Kraken').position.y>-.2&&!named('The Red Wake').visible)
}
{// one dial leaves before the next one comes. Only the last one that is asked for is made
 const made=[],show=relay(dial=>made.push(dial));assert.equal(show('a').up,1);assert.deepEqual(made,['a']);assert.equal(show('a').up,1)
 show('b');assert.deepEqual(made,['a']);follow(.08,()=>[show('b').up]);show('c');let [most]=follow(.6,()=>[show('c').up]);assert(most<.35);assert.deepEqual(made,['a','c']);assert.equal(show('c').up,1);assert(!show('c').moving)
 // the last pose is told too, and the new face comes up with its numbers
 show('h');follow(.1,()=>[show('h').up]);assert.equal(show('h').ink,1);let ends=[];follow(.5,()=>{const {up,ink,moving}=show('h');if(moving)ends=[up,ink];return [up]});assert.deepEqual(ends,[1,1]);most=follow(0,()=>[0])[0];show('c');follow(.5,()=>[show('c').up]);made.splice(2)
 show('d');follow(.05,()=>[show('d').up]);const {up}=show('d');near(show('c').up,up);follow(.5,()=>[show('c').up]);assert.deepEqual(made,['a','c']);assert.equal(show('c').up,1)
 // a wheel that turns or that nobody saw has the new one at once
 assert.equal(show('e',true).up,1);assert.equal(made.at(-1),'e');show('f');follow(.05,()=>[show('f').up]);assert.equal(show('f',true).up,1);assert.equal(made.at(-1),'f');follow(.5,()=>[show('f').up]);assert.equal(made.length,4)
 flow.calm(true);show('g');assert.equal(made.at(-1),'g');flow.calm(false)
}
{// the pin lifts the pointer until it slips, and then the pointer swings out
 near(flick(0,1),.23);near(flick(.1,1),.23*Math.exp(-1.6)*Math.cos(2.6));let was=flick(.01,.05);for(let s=0;s<=.0499;s+=.0005){const v=flick(.01+s,.05-s);assert(Math.abs(v-was)<.03,'a jump at '+s);was=v}
 near(flick(.06,0),.23);near(flick(.2,Infinity),.23*Math.exp(-3.2)*Math.cos(5.2));near(flick(.2,.0121),flick(.2,Infinity))
}
const rest='translate(0%,0%) rotate(0rad) scale(1)'
{// the camera comes to rest from where the celebration leaves it, also when the next one begins at once
 const surge=showtime(),seen=()=>{const [x,y,roll,scale]=(page.game.style.transform||rest).match(/-?[\d.]+(e-?\d+)?(?=%|rad|\))/g).map(Number);return [x,y,roll*50,scale*50,(+page.wheel.style.scale||1)*50]}
 const result={kind:'royal',icons:[],plan:{},tag:''},t=()=>flow.shownAt(),play=()=>{surge.tick(t(),{});return seen()}
 surge.show(t(),result,2.05);follow(.14,play);const [,,,push,zoom]=play();assert(push>50.4&&zoom>50.7)
 const before=seen();surge.clear();surge.tick(t(),{});seen().forEach((v,k)=>near(v,before[k],.02,'lane '+k));assert(page.cut.hidden)
 let most=follow(.1,play);assert(most.every(step=>step<.9),'the camera jumps by '+most);assert(play()[3]>50)
 surge.show(t(),result,2.05);const held=seen();surge.tick(t(),{});seen().forEach((v,k)=>near(v,held[k],.1,'lane '+k));surge.clear();follow(.5,play);assert.equal(page.game.style.transform,'');assert.equal(page.wheel.style.scale,'');assert.equal(surge.tick(t(),{}),undefined)
 // one that plays to its end leaves nothing behind
 surge.show(t(),result,2.05);most=follow(2.6,play);assert(most.every(step=>step<2.6),'a jump of '+most);assert.equal(page.game.style.transform,'')
 // stopped in the middle of the push it goes on for a moment, also for the scene behind
 surge.show(t(),result,2.05);follow(.05,play);const [,,,far]=play();follow(.009,play);const [,,,on]=play();surge.clear();follow(.009,play);const [,,,after]=play(),told=surge.tick(t(),{})
 assert(on-far>.2);near(after-on,on-far,.3*(on-far));near(told.scale*50,after,.01);assert(told.zoom>1)
}
{// the lit wedges of a suit go out from the strength that they show
 const cab=cabinet(()=>false);page.suits.children=[node()];cab.suit(0,Array(16).fill(2),0,[]);const [pulse]=page.wheel.kin;assert(pulse);pulse.faked=.83;cab.stop();assert.equal(page.wheel.kin.length,1);near(+pulse.style.opacity,.83)
 const [most]=follow(.05,()=>[+pulse.style.opacity]);assert(most<.45&&most>0);follow(.1,()=>[0]);assert.equal(page.wheel.kin.length,0);cab.stop()
}
{// the plates of a bonus and a cleared floor go out as they stand, a new one stays
 const [plate,medal]=[page.secret,page.award]=[node(),node()];page.track=node();medal.lastElementChild=node();const audio={start(){}},show=()=>surprise('spin',audio,{hit(){}},false)
 hushSurprise();show();plate.faked=.7;hushSurprise();assert(!plate.hidden);near(+plate.style.opacity,.7);assert.equal(plate.style.transform,'raised');const [most]=follow(.06,()=>[+plate.style.opacity]);assert(most<.3&&+plate.style.opacity>0);follow(.1,()=>[0]);assert(plate.hidden);assert.equal(plate.style.transform,'')
 show();plate.faked=.5;hushSurprise();follow(.05,()=>[0]);show();follow(.3,()=>[0]);assert(!plate.hidden);assert(!plate.runs.at(-1).off);assert.equal(plate.style.opacity,'')
 // it stays gone at the end of its way, however late the page hears of that
 const way=plate.runs.at(-1);assert.equal(way.options.fill,'forwards');assert.equal(way.frames.at(-1).opacity,0)
 way.onfinish();assert(plate.hidden&&way.off);show();assert(!plate.hidden&&!plate.runs.at(-1).off)
 const award=awardDisplay(()=>{}),cue={kind:'clear',span:1};medal.querySelector('.headline').getComputedTextLength=()=>100;medal.querySelector('.headline').removeAttribute=()=>{};award.clear();award.show(cue,0,3,false);medal.faked=.6;const parts=['.medal','.wings','.raysGold','.shine'].map(name=>medal.querySelector(name).runs.at(-1))
 award.clear();near(+medal.style.opacity,.6);assert(!medal.hidden&&parts.every(run=>!run.off),'its parts jump back while it can be seen');follow(.2,()=>[0]);assert(medal.hidden&&parts.every(run=>run.off))
 award.show(cue,0,3,false);medal.faked=.6;award.clear();follow(.05,()=>[0]);award.show(cue,0,4,false);follow(.3,()=>[0]);assert(!medal.hidden&&!medal.runs.at(-1).off);assert.equal(medal.querySelector('.wings').runs.filter(run=>!run.off).length,1)
 medal.runs.at(-1).onfinish();assert(medal.hidden);award.clear();assert(medal.hidden)
}
{// the key that is held down comes up when the window loses the focus, on the clock of the game
 const button=node(),heardAt=[],audio={config:{},start:()=>({switchDown(){heardAt.push('down')},switchUp(){heardAt.push('up')}})};plunger(button,page.wheel,audio,{hit(){}},()=>false,()=>true)
 button.on.pointerdown({button:0,isPrimary:true,pointerId:1});assert(button.classList.contains('pressed'));tell('blur');assert(button.classList.contains('pressed'),'it is let go before it was down');follow(.12,()=>[0]);assert(!button.classList.contains('pressed'));assert.deepEqual(heardAt,['down','up'])
 button.on.pointerdown({button:0,isPrimary:true,pointerId:2});follow(.2,()=>[0]);assert(button.classList.contains('pressed'));tell('pointerup',{pointerId:2});follow(.02,()=>[0]);assert(!button.classList.contains('pressed'));assert.equal(heardAt.length,4)
}
{// the light of one tier goes over into the light of the next, and tiers that come fast wait for it
 const react=reactions({ui(){},level(){}},()=>false),lamps=()=>page.game.kin.filter(n=>n!==page.lights),t=()=>flow.shownAt(),tick=()=>{react.tick(t(),0,0);return [+page.lights.style.opacity,...lamps().map(n=>+n.style.opacity)]}
 react.level(0);tick();assert.equal(lamps().length,0);const first=page.game.style['--energy'];follow(1,tick);const [full]=tick()
 react.level(1);const [on,off]=tick();near(on,0,.002);near(off,full,.002);assert.equal(lamps()[0].style['--energy'],first);assert.notEqual(page.game.style['--energy'],first)
 follow(.15,tick);const [a,b]=tick();assert(a>0&&b>0);near(a+b,full,.02);react.level(2);const [c]=tick();near(c,a,.004);const second=page.game.style['--energy'];follow(.3,tick);assert.notEqual(page.game.style['--energy'],second);follow(1,tick);assert.equal(lamps().length,0);assert.equal(page.game.dataset.energy,2)
}
{// a hit shakes the wheel from its own moment on, not from the frame that met it
 const shake=late=>{const react=reactions({ui(){},level(){}},()=>false);react.hit(1,'#fff',late);react.tick(flow.shownAt(),0,0);const first=page.wheel.style.translate;follow(4/60-late,()=>[0]);react.tick(flow.shownAt(),0,0);return [first,page.wheel.style.translate]}
 const [still,own]=shake(0),[met,late]=shake(2/60);assert.equal(still,'');assert.notEqual(met,'','the frame that meets it shows where it is by then');assert.notEqual(own,'');assert.equal(late,own)
}
{// a key that the game gives the focus to wears no ring, unless the player goes from key to key
 for(const name of ['focusin','keydown','pointerdown'])heard[name]=[]
 const sounds=[],react=reactions({ui:cue=>sounds.push(cue),level(){}},()=>false),at=()=>document.activeElement
 const enter=key=>{at()?.on?.blur?.();document.activeElement=key;tell('focusin',{target:key})},key=()=>{const own=Object.assign(node(),{closest:()=>null,matches:()=>true});own.focus=()=>enter(own);return own}
 const [spin,sound]=[key(),key()],quiet=()=>at().classList.contains('quiet'),press=name=>tell('keydown',{key:name})
 react.focus(spin);assert(quiet());assert.deepEqual(sounds,[]);press('f');assert(quiet())
 press('Tab');assert(!quiet(),'the ring shows where the way begins');enter(sound);assert(!quiet());assert.deepEqual(sounds,['hover'])
 react.focus(spin);assert(!quiet(),'who goes by tab still sees where he is');tell('pointerdown',{target:spin,button:0});react.focus(sound);assert(quiet());enter(spin);assert(!quiet()&&!sound.classList.contains('quiet'))
}
console.log('[stage] ok')
