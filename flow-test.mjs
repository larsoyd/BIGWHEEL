import assert from 'node:assert/strict'
import {after,beside,calm,chaser,clip,cue,flip,frame,isCalm,isMoving,later,leave,move,now,playhead,pose,seen,settle,shownAt,spot,through,timeline,wait} from './src/flow.js'
import {curve,shown} from './src/curve.js'
import {veil} from './src/glide.js'
import {box,lane,near,time,turn} from './perf/flow/boxes.mjs'
import {dice} from './verified/flow/tapes.mjs'
frame(time.ms)

// Time that nobody saw doesn't count, a long gap counts as one second, and nothing runs back
let before=shownAt()
time.ms+=16;near(now()-before,.016,1e-6);assert.equal(shownAt(),before,'a look at the clock moves nothing')
frame(time.ms);near(shownAt()-before,.016,1e-6)
before=shownAt();seen(false);time.ms+=60000;seen(true);time.ms+=10;frame(time.ms);near(shownAt()-before,.01,1e-6)
before=shownAt();time.ms+=60000;frame(time.ms);near(shownAt()-before,1,1e-6)
before=shownAt();frame(time.ms-500);assert.equal(shownAt(),before)

// Parts follow one another or run side by side, each cue comes once, at any rate of frames
const story=(told,drawn=[])=>after(clip(.1,u=>drawn.push(u)),cue(()=>told.push('hit')),beside(wait(.2),after(wait(.05),cue(()=>told.push('ring'),false))),cue(()=>told.push('end')))
for(const hz of [7,24,60,180,240]){
 const told=[],drawn=[],play=timeline(story(told,drawn))
 assert.equal(drawn[0],0);turn(.4,hz)
 assert.deepEqual(told,['hit','ring','end'],hz+' Hz');assert.equal(drawn.at(-1),1);assert(play.over)
 assert.deepEqual(drawn,[...drawn].sort((a,b)=>a-b))
}
{// what is skipped ends in its last picture, and only what must come does
 const told=[],drawn=[],play=timeline(story(told,drawn));turn(.05);play.skip()
 assert.deepEqual(told,['hit','end']);assert.equal(drawn.at(-1),1);turn(1);assert.equal(told.length,2)
}
{// what is dropped draws no more, and what is held waits
 const told=[],drawn=[],play=timeline(story(told,drawn));turn(.05);play.hold();turn(1);near(play.at,.05,1e-3)
 play.go();turn(.02);near(play.at,.07,1e-3);const last=drawn.at(-1);play.drop();turn(1)
 assert.equal(drawn.at(-1),last);assert.deepEqual(told,['hit','end'])
}
{// what is turned back runs to its first picture
 const drawn=[],play=timeline(after(clip(.1,u=>drawn.push(u)),wait(.1)));turn(.15);play.turn();turn(.4);assert.equal(drawn.at(-1),0);assert(play.over)
}
{const told=[];const stop=later(.1,()=>told.push('late'));later(.1,()=>told.push('on time'));turn(.05);stop();turn(.2);assert.deepEqual(told,['on time'])}

// A thing leaves from where it is shown, as fast as it goes, and is itself again when it rests
{
 const node=box(),ends=[]
 move(node,{x:200},{span:.4,done:()=>ends.push('first')})
 turn(.15);const own=curve(200,[0,0,0],.4,0,true),mid=shown(own,.15)
 near(node.at[0],mid[0]);const [place,speed,force]=pose(node).x
 move(node,{x:-50},{from:{x:999},span:.3,done:()=>ends.push('second')})
 assert.deepEqual(pose(node).x,[place,speed,force],'a new goal breaks nothing');near(node.at[0],place)
 time.ms+=1;frame(time.ms);near(node.at[0],place+speed*.001+force*5e-7,1e-2)
 assert.match(node.style.kept.get('will-change'),/translate/)
 turn(.4);assert.equal(node.at[0],-50);assert.deepEqual(ends,['second'],'who lost the thing is not told that it arrived')
 move(node,{x:0},{span:.2});turn(.3);assert.equal(node.style.kept.size,0,'nothing is left on a thing at rest');assert(!isMoving(node))
}
{// it waits where it starts, and one that stands there already ends without a move
 const node=box(),ends=[];move(node,{y:0,seen:1},{from:{y:30,seen:0},span:.2,delay:.1,done:()=>ends.push(1)})
 near(node.at[1],30);assert.equal(node.style.kept.get('opacity'),'0');turn(.09);near(node.at[1],30);turn(.05);assert(node.at[1]<30);turn(.2);assert.equal(node.style.kept.size,0);assert.deepEqual(ends,[1])
 move(node,{y:0},{done:()=>ends.push(2)});assert.deepEqual(ends,[1,2])
}
{const node=box();leave(node,{y:40,seen:0},{span:.2});assert(node.inert&&!node.gone);turn(.1);assert(!node.gone);turn(.15);assert(node.gone)}

// The page changes and each thing goes from its old place to its new one, also on the way
for(const shift of [[0,0],[-50,0],[-50,-50]])for(const lean of [0,-5]){
 const node=box({x:300,y:80,shift,lean}),middle=()=>{const b=node.getBoundingClientRect();return [b.left+b.width/2,b.top+b.height/2,b.width,b.height]}
 let old=middle();flip([node],()=>{node.x=20;node.w=50;node.lean=0},{span:.4});middle().forEach((v,i)=>near(v,old[i],1e-2,'first picture '+shift))
 turn(.2,240);const a=middle();time.ms+=2;frame(time.ms);const b=middle(),speed=b.map((v,i)=>(v-a[i])/2)
 flip([node],()=>{node.x=500;node.w=140;node.lean=lean},{span:.4});middle().forEach((v,i)=>near(v,b[i],1e-2,'turned on the way '+shift))
 time.ms+=1;frame(time.ms);middle().forEach((v,i)=>near(v-b[i],speed[i],.03,'speed '+shift))
 turn(.5);const [x]=middle();near(x,500+shift[0]);assert.equal(node.style.kept.size,0)
}
{// another node can take over a thing on its way, with its speed
 const card=box({x:200,y:50,w:80}),slot=box({x:900,y:400,w:20});move(card,{x:300,size:.5},{span:.4});turn(.2,240)
 const [x,speed]=pose(card).x,place=spot(card);settle(slot,place,{span:.4});near(slot.x+slot.at[0],200+x,1e-2);near(slot.w*lane(slot,'scale'),80*pose(card).size[0],1e-2)
 near(pose(slot).x[1],speed,1e-6);turn(.5);assert.equal(slot.style.kept.size,0)
}
{// a gentle start gathers speed, a push has most of its force at once
 const a=box(),b=box();move(a,{x:100},{span:.4});move(b,{x:100},{span:.4,slow:true});turn(.05);assert(a.at[0]>4*b.at[0]);turn(.15);near(b.at[0],50,1);turn(.3)
}
{// a size that arrived is left to the style sheet again
 const node=box();move(node,{w:300,h:200,corner:20},{from:{w:100,h:100,corner:9},span:.2});assert.equal(node.style.kept.get('width'),'100px');assert.equal(node.style.kept.get('--corner'),'9px')
 assert(!node.style.kept.has('will-change'));turn(.3);assert.equal(node.style.kept.size,0)
}
{const node=box({w:0});flip([node],()=>{node.w=90});assert(!isMoving(node),'what was not there does not fly in')}

{// a thing with a writer of its own is centred by it, whatever its size
 // its own transform puts the middle where it belongs, so that is no arm to swing around
 const node=box({x:10}),told=[],{getBoundingClientRect:bounds}=node;node.shift=[-50,-25];node.getBoundingClientRect=()=>{const {shift}=node;node.shift=[0,0];const own=bounds();node.shift=shift;return own}
 through(node,(values,home)=>{told.push(home);node.style.setProperty('translate',values.x+'px '+values.y+'px');node.style.setProperty('scale',values.size)})
 flip([node],()=>{node.x=60;node.w=200},{span:.2});near(node.at[0],-50);near(lane(node,'scale'),.5);turn(.3);assert.deepEqual([told[0],told.at(-1)],[false,true])
}
{// a number that has no place yet is at its goal at once
 const knob={},told=[];through(knob,({up})=>told.push(up));move(knob,{up:3},{span:.2});turn(.1);assert.deepEqual(told,[3]);move(knob,{up:5},{span:.2});assert.equal(told.at(-1),3);turn(.3);assert.equal(told.at(-1),5)
}
{// a clip is drawn once a frame, however many cues come in it, and its end is always drawn
 const drawn=[],told=[];timeline(beside(clip(.5,u=>drawn.push(u)),...[.21,.22,.23].map(s=>after(wait(s),cue(()=>told.push(drawn.length))))));turn(.4,10);assert.equal(drawn.length,5);assert.deepEqual(told,[3,3,3]);turn(.2,10);assert.equal(drawn.at(-1),1);assert.equal(drawn.length,6)
}
// Follows by the time that went by, whatever the rate
{const ends=[24,60,180,240].map(hz=>{const go=chaser(15);let v=0;const end=time.ms+500;while(time.ms<end-1e-6){time.ms+=1000/hz;frame(time.ms);v=go(1)}return [v,(time.ms-end+500)/1000]});for(const [v,t] of ends)near(v,1-Math.exp(-15*t),1e-4)}

// A box grows in both directions on its own, and words only change their place
{
 const at=node=>{const {left,top,width,height}=node.getBoundingClientRect();return [left+width/2,top+height/2,width,height]},same=(node,want)=>at(node).forEach((v,i)=>near(v,want[i]))
 const panel=box({w:100,h:50}),words=box({w:100,h:20}),change=()=>Object.assign(panel,{x:200,y:40,w:150,h:60})
 flip([panel],change,{span:.4,as:'box'});same(panel,[0,0,100,50]);turn(.2);const half=at(panel);assert(half[2]>101&&half[2]<149&&half[3]>50.5&&half[3]<59.5)
 // on its way it turns to another shape from the one that is shown, as fast as it goes
 const [,speed]=pose(panel).sx;flip([panel],()=>{panel.w=300},{span:.4,as:'box'});same(panel,half);near(pose(panel).sx[1]*300,speed*150);turn(.5);same(panel,[200,40,300,60]);assert.equal(panel.style.kept.size,0)
 flip([words],()=>Object.assign(words,{x:80,w:160}),{span:.4,as:'text'});same(words,[0,0,160,20]);turn(.2)
 const [x]=at(words),pace=pose(words).x;assert(pace[1]>50);flip([words],()=>{words.x=30},{span:.4,as:'text'});near(at(words)[0],x);near(pose(words).x[1],pace[1]);near(pose(words).x[2],pace[2]);turn(.5);same(words,[30,0,160,20])
 move(panel,{size:.5,seen:1},{span:0});near(spot(panel).wide,150);near(spot(panel).high,30);move(panel,{sx:2,sy:3},{span:0});near(spot(panel).wide,300);near(spot(panel).high,90)
}

// Who arrives is exactly there and keeps no style, at any moment that it began
for(let i=0;i<200;i++){turn(.0137+i/7e4);const node=box();move(node,{y:0,turn:0},{from:{y:300,turn:9},span:.52,delay:i*.0035});turn(1.3);assert.equal(node.style.kept.size,0,'start '+i)}

// Without motion things are in place at once and only fade, and what was on its way settles
{
 const node=box(),late=box(),ends=[];move(node,{x:0},{from:{x:90},span:2,done:()=>ends.push(1)});turn(.2)
 const at=node.at[0];calm(true);assert(isCalm());near(node.at[0],at);turn(.2);assert.equal(node.style.kept.size,0);assert.deepEqual(ends,[1])
 move(late,{y:0,seen:1},{from:{y:50,seen:0},span:1});assert.equal(late.at[1],0);assert.equal(late.style.kept.get('opacity'),'0');turn(.13);assert.equal(late.style.kept.size,0)
 leave(late,{y:50,seen:0},{span:1});turn(.06);assert.equal(late.at[1],0);turn(.1);assert(late.gone)
 calm(false)
}
// More things than there are tickets for are still put in their place
{const many=Array.from({length:300},()=>box()),ends=[];for(const node of many)move(node,{x:7},{span:.1,done:()=>ends.push(node)});turn(.2);assert.equal(ends.length,300);assert(many.every(node=>node.at[0]===7))
 const node=box();move(node,{x:9},{span:.1});turn(.05);assert(isMoving(node));turn(.1)}
assert.throws(()=>timeline(wait(2e6)),/refused/)
{// what begins with a cue or an arrival begins at that time and not at the next frame
 const shape=hz=>{
  const node=box(),lamp=box(),knob={},told=[],begun=shownAt(),since=()=>+(shownAt()-begun).toFixed(4)
  through(knob,({up})=>{knob.up=up})
  timeline(after(wait(.113),cue(()=>{told.push(since(),+(now()-begun).toFixed(4));move(node,{x:200},{span:.2,done(){told.push(since());move(node,{x:50},{span:.3});later(.017,()=>{told.push(since());move(lamp,{y:90},{span:.4});move(knob,{up:3},{from:{up:1},span:.3})})}})})))
  const seen=[];for(let i=0;i<3;i++){turn(1/6,hz);seen.push([node.at[0],pose(node).x[1],lamp.at[1],knob.up])}
  turn(1);return [told,seen]
 }
 const [told,fine]=shape(240)
 assert.deepEqual(told,[.113,.113,.313,.33])
 for(const hz of [12,24,30,60,90,144,180]){const [own,seen]=shape(hz);assert.deepEqual(own,told,hz+' Hz');for(const [i,all] of seen.entries())for(const [k,v] of all.entries())near(v??0,fine[i][k]??0,.02,hz+' Hz, part '+k+' at '+i)}
}
// Plays in which each cue and arrival decides by lot what comes next, so one out of its turn
// would change all that follows
{
 const story=(seed,hz)=>{
  const roll=dice(seed+77),begun=shownAt(),log=[],things=Array.from({length:4},()=>box()),drops=[],shut=begun+1.5
  const act=name=>{
   log.push(name+' '+Math.round((shownAt()-begun)*1e6))
   for(let k=1+roll(2);k--&&shownAt()<shut;){
    const i=roll(4),span=roll(6)?.02+roll(400)/1000:0,to=roll(200)-100
    if(roll(3))move(things[i],{[['x','y','turn'][roll(3)]]:to},{span,...!roll(4)&&{from:{x:roll(50)}},...!roll(4)&&{delay:roll(90)/1000},...roll(4)&&{done:()=>act('there '+i)}})
    else if(roll(5))drops.push(later(roll(5)?roll(250)/1000:0,()=>act('cue')))
    else drops[roll(drops.length||1)]?.()
   }
  }
  for(let i=0;i<3;i++)later(.02*i,()=>act('start'))
  const seen=[]
  for(let i=0;i<9;i++){turn(1/3,hz);seen.push(things.map(node=>['x','y','turn'].map(lane=>pose(node)[lane]?.map(v=>+v.toFixed(4))??0)))}
  return {log,seen}
 }
 let events=0
 for(let seed=0;seed<60;seed++){
  const fine=story(seed,240);events+=fine.log.length
  for(const hz of [7,24,30,60,75,90,120,144,165,180])assert.deepEqual(story(seed,hz),fine,'seed '+seed+' at '+hz+' Hz')
 }
 assert(events>900,'the plays hold '+events+' events')
}
{// a cue that fails stops nothing
 const node=box(),at=shownAt();later(.05,()=>{throw Error('planted')});move(node,{x:40},{span:.5})
 assert.throws(()=>turn(.1,10),/planted/);turn(.1,10);near(shownAt()-at,.2,1e-6);turn(.4,10);assert.equal(node.at[0],40)
}
{// a page and its veil come and go together, and one that is turned round keeps its speed
 const curtain=box(),page=box(),cover=veil(curtain,page),look=()=>[+(curtain.style.kept.get('opacity')??1),+(page.style.kept.get('scale')??1)],pace=()=>{const a=look();time.ms+=1;frame(time.ms);return look().map((v,i)=>v-a[i])}
 curtain.hidden=true;cover.up();assert.equal(curtain.hidden,false);assert.deepEqual(look(),[0,.94]);assert(!cover.gone)
 turn(.06);let was=look(),speed=pace();assert(was[0]>.1&&was[0]<.95&&speed[0]>0)
 cover.down();assert(curtain.hidden,'who asks is told at once that it is closed');assert(curtain.classList.contains('leaving'));assert(!cover.gone,'it is still to be seen')
 near(look()[0],was[0]+speed[0],3e-3);pace().forEach((v,i)=>near(v,speed[i],[2e-3,2e-4][i],'the speed at the turn '+i))
 turn(.05);was=look();speed=pace();cover.up();assert(!curtain.hidden&&!curtain.classList.contains('leaving'));pace().forEach((v,i)=>near(v,speed[i],[2e-3,2e-4][i],'the speed back up '+i))
 turn(.6);assert.deepEqual(look(),[1,1]);assert.equal(curtain.style.kept.size+page.style.kept.size,0)
 cover.down();turn(.6);assert(curtain.hidden&&cover.gone&&!curtain.classList.contains('leaving'));assert.equal(curtain.style.kept.size+page.style.kept.size,0)
 // behind the tide it is there at once, and a long page takes its time
 cover.up({span:0});assert.deepEqual(look(),[1,1]);cover.down();turn(.6);cover.up({span:.42,slow:true});turn(.05);assert(look()[0]<.05);turn(.5);assert.deepEqual(look(),[1,1])
}
{// what goes with a sound moves evenly, though the clock of the sound goes on in steps
 const buffer=2048/48000
 for(const hz of [24,60,180]){
  const from=time.ms/1000+.019,sound=()=>Math.floor((time.ms/1000-from)/buffer)*buffer,at=playhead(sound),steps=[]
  let last=at(),raw=sound(),uneven=0
  for(let i=0;i<hz;i++){
   time.ms+=1000/hz;frame(time.ms);const here=at(),heard=sound()
   assert(here>=heard-1e-6,'behind the sound');assert(here<=time.ms/1000-from+1e-5,'ahead of the sound')
   steps.push(here-last-1/hz);uneven=Math.max(uneven,Math.abs(heard-raw-1/hz))
   last=here;raw=heard
  }
  assert(uneven>.004,hz+' Hz, the sound itself goes evenly here');assert(Math.min(...steps)>-3e-6,hz+' Hz, it waits')
  // it catches up by one buffer in all, and after a fifth of a second by next to nothing at a time
  assert(steps.reduce((sum,v)=>sum+v,0)<buffer);assert(Math.max(...steps.slice(hz/5))<buffer/20,hz+' Hz, it jumps by '+Math.max(...steps.slice(hz/5)))
 }
 // it goes on by itself while nothing is heard, and is with the sound again once that is back
 let on=true,lost=0;const from=shownAt(),at=playhead(()=>on?shownAt()-from-lost:null);turn(.1);near(at(),.1,1e-5);on=false;turn(.1);near(at(),.2,1e-5);on=true;lost=.05;near(at(),.15,1e-5)
 const silent=playhead();turn(.1);near(silent(),.1,1e-5);const none=playhead(()=>null);turn(.1);near(none(),.1,1e-5)
}
console.log('[flow] ok')
