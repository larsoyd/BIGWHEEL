// Whatever the frames were, the wheel lands on the wedge that was drawn and clicks with its pins
import assert from 'node:assert/strict'
import {desk,dice} from './verified/flow/tapes.mjs'
import {frame,isMoving,move} from './src/flow.js'
import {bearing} from './src/bearing.js'
import {ease,motion,push,step} from './src/motion.js'
let ms=1000
performance.now=()=>ms
frame(ms)
const rule=desk(),parts=wedges=>Math.round(wedges*1e6),under=wedges=>rule([10,parts(wedges+64)])[0],pins=(a,b)=>rule([11,parts(a+64),parts(b+64)])[0]
const roll=dice(16),RATES=[24,30,60,75,90,120,144,165,180,240]
// Frames of a screen, with some that never come, up to the first one after the end
function frames(hz,span){
 const list=[]
 for(let i=1,t=0;t<span;i++){t=hz?i/hz:t+roll(90000)/1e6;if(t>=span||roll(5))list.push(t)}
 return list
}
let turns=0,seen=0,most=0
for(let from=0;from<16;from++)for(let to=0;to<16;to++)for(const [kind,p] of [['spin',motion(from,to,2,2.56)],['fast',motion(from,to,1,1.19/1.15)],['calm',motion(from,to,0,.61)],['right',push(from,to,1,.48)],['left',push(from,to,-1,.48)],['soft',push(from,to,-1,.24)]]){
 const {span,ticks,duration,turned}=p,way=Math.sign(span)||1,far=Math.abs(span),shove=['right','left','soft'].includes(kind),note=kind+' '+from+' to '+to
 turns++
 assert.equal(under(from+span),to,note);assert.equal(turned(1),far,note);assert.equal(turned(0),0)
 assert.equal(ticks.length,far);assert(shove?far>0&&far<=16:far<=47)
 for(const [j,t] of ticks.entries()){assert(t>(ticks[j-1]??0)&&t<duration);assert(Math.abs(turned(t/duration)-j-.5)<1e-3*far,note+' pin '+j)}
 for(const hz of [...RATES,0]){
  let last=0
  for(const t of frames(hz,duration)){
   const at=turned(Math.min(1,t/duration)),early=ticks.filter(k=>k<=t-2e-5).length,late=ticks.filter(k=>k<=t+2e-5).length
   // a pin that has passed is past the pointer for good, also in the swing back
   const passed=way>0?pins(from,from+at):pins(from-at,from)
   assert(passed>=early&&passed<=late,note+' at '+t+' s: '+passed+' pins passed and '+early+' were heard');most=Math.max(most,at-far);last=at;seen++
  }
  assert.equal(last,far);assert.equal(under(from+way*last),to,note+' at '+hz+' Hz')
 }
}
assert(most>.04&&most<3/8,'a shove swings '+most+' wedges over')
// up to three wedges the shove is the one that it always was
for(const far of [1,2,3])for(let i=0;i<=200;i++){const u=i/200;assert.equal(push(0,far,1,.48).turned(u),far*(1-(1-u)**3*Math.cos(4*u)))}
assert.equal(motion(3,3,0,1).span,0);assert.equal(push(3,3,1,1).span,16);assert.equal(push(3,3,-1,1).span,-16);assert.equal(ease(1),1)
{// it rolls when it crosses the page, yet it stands on its wedge once a shove is over
 const wheel={offsetWidth:400,style:{setProperty(){},removeProperty(){}},isConnected:true},off=(a,b)=>{const turns=(a-b)/2/Math.PI;return Math.abs(turns-Math.round(turns))*16}
 for(const wait of [0,3,9,20,40,60]){
  let ang=0,on=0
  const dial=bearing(wheel,()=>[ang,on]),turn=n=>{let far=0;for(let i=0;i<n;i++){const was=dial.shown();ms+=1000/60;frame(ms);far=Math.max(far,Math.abs(dial.shown()-was))}return far/step}
  on=0;ang=1.3;move(wheel,{x:0},{from:{x:900},span:.9});const before=dial.shown();dial.face(()=>{ang=5*step})
  assert(off(dial.shown(),before)<1e-9,'the wheel jumps')
  turn(Math.max(0,wait-1));const pace=wait?turn(1):0,shown=dial.shown();dial.grip(.48);assert(off(dial.shown(),shown)<1e-9,'a shove turns the wheel at once')
  const next=turn(1),far=turn(28);assert(!wait||Math.abs(next-pace)<.12,'its speed breaks from '+pace+' to '+next);assert(far<2,'the wheel jumps by '+far+' wedges');assert.equal(isMoving(wheel),wait+29<54,'the wheel still crosses the page')
  assert(off(dial.shown(),ang)<1e-9,'off its wedge by '+off(dial.shown(),ang)+' after '+wait+' frames')
  const later=turn(60);assert(later<1e-9,'the wheel turns on by '+later+' after it has landed')
  // the next way over the page rolls it again
  dial.face(()=>{});move(wheel,{x:500},{span:.5});assert(turn(10)>.01);move(wheel,{x:0},{span:0});turn(60)
 }
}
console.log('[turn] turns='+turns+' frames='+seen+' over='+most.toFixed(3)+' ok')
