import assert from 'node:assert/strict'
import {after,beside,calm,chaser,clip,cue,flip,frame,isCalm,isMoving,later,leave,move,now,pose,seen,settle,shownAt,spot,through,timeline,wait} from './src/flow.js'
import {curve,shown} from './src/curve.js'
import {box,lane,near,time,turn} from './perf/flow/boxes.mjs'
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
{// a story can follow the clock of the sound
 let heard=0;const told=[],play=timeline(after(wait(.2),cue(()=>told.push(play?.at??0))),()=>heard);turn(1);assert.equal(told.length,0);heard=.21;turn(.02);assert.equal(told.length,1)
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
console.log('[flow] ok')
