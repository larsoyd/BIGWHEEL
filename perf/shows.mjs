// fails if a shader, picture, model or figure is still missing when a screen or prize shows
import {mkdtemp,cp,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {newRun} from '../src/run.js'
import {aboard,cleared,dealtRelic,lost,relic,rule} from './staged.mjs'
import {inject,launch} from './transport.mjs'
const [build,...flags]=process.argv.slice(2),software=flags.includes('--software'),alone=flags.includes('--alone')
if(!build)throw Error('Usage: node perf/shows.mjs SITE_FOLDER [SCENE...] [--alone] [--software] [--size=1920x1080]')
const [width,height]=(flags.find(f=>f.startsWith('--size='))?.slice(7)??'3440x1440').split('x').map(Number)
const run=state=>({...newRun(),rules:2,...state})
const resume=['[data-door=resume]',900],rest='#spin:enabled',begin={begin:true}
const spin=(wedge,die)=>[{stop:[wedge,die]},['#spin',400],{until:rest},{wait:300}]
// Points at each card of an open pack, which moves the synergy window along
const regard=n=>Array.from({length:n},(_,i)=>({point:'.table .pocket:nth-child('+(i+1)+') .face:enabled',wait:250}))
const thrice=(...steps)=>[...steps,...steps,...steps],shut=['[data-action=close]',250]
const tiles=n=>Array.from({length:n},(_,i)=>['#sheet .tile:nth-child('+(i+1)+')',120])
// The seed decides about the relics. All of these places in its deck are filled
const some=(...ks)=>ks.map(k=>dealtRelic(14,k))
const treasure=[relic(4,rule(43,1,2**4)),relic(5,rule(43,2,2**5)),relic(6,rule(43,3,2**6)),relic(7,rule(44,1,2**7),rule(41,8,2**6))]
const scenes={
 hurry:[null,{early:true},begin,{entered:true},{ready:true},{entered:false},...spin(1)],
 cards:[null,['[data-door=choose]',0],{until:'.audition .face:enabled'},{wait:1500},['.audition .pocket:nth-child(3) .face:enabled',500],['[data-door=start]:enabled',900],...spin(1)],
 floor:[aboard(14,2,some(3,8)),resume,...spin(1),['[data-nudge]:enabled',400],{until:rest},{wait:300},['#stats',400],['[data-action=close]',300],['#style',500]],
 wheel:[aboard(14,3,treasure),resume,...spin(1),...spin(2),...spin(3),...spin(0)],
 hand:[cleared(aboard(14,2,some(3,8))),resume,{until:'.table .face:enabled'},...regard(3),['.table .face:enabled',900],...spin(2)],
 build:[aboard(14,11,some(3,8,12,20,30,36,40,55,60,64,70)),resume,['#relics',400],...tiles(12),['[data-action=gallery]',500],['[data-action=relics]',300],
  ['[data-action=artifacts]',500],['#sheet [data-action^=artifact-]:nth-child(4)',400],['[data-action=close]',300],...spin(0),...spin(3)],
 // each screen three times in a row
 reveals:[cleared(aboard(14,8,some(3,8,12,20,30,36,40,55),{rerolls:3})),resume,{until:'.table .hand.still'},...thrice(['[data-action=reroll]:enabled',500],{until:'.table .hand.still'},...regard(3))],
 picker:[null,...thrice(['[data-door=choose]',300],{until:'.audition .hand.still'},['.audition .pocket:nth-child(2) .face:enabled',200],['[data-door=back]',400])],
 sheets:[aboard(14,9,some(3,8,12,20,30,36,40,55)),resume,...thrice(['#relics',350],shut),...thrice(['#relics',350],['[data-action=gallery]',350],shut),...thrice(['#relics',350],['[data-action=artifacts]',350],shut),
  ...thrice(['#stats',350],shut),...thrice(['#style',350],shut),...thrice(['#help',350],shut),...thrice(['#settings',350],shut)],
 sail:[cleared(aboard(14,5,some(3,8,12,20,30))),resume,{until:'.table .face:enabled'},{wait:900},...regard(3),['#sheet .dealer .action',2600],...spin(0),...spin(1)],
 pack:[run({floor:2,total:1400,bank:2400,rel:['slide','cherry'],left:2,turn:3,phase:'draft',choices:['key','moon','twin']}),
  resume,{until:'#sheet .hand.dealt'},['#sheet .face:enabled',1500],['#relics',500]],
 pair:[run({floor:2,total:1000,rel:['slide','key'],nudges:2}),resume,...spin(1),['[data-nudge]:enabled',400],{until:rest},{wait:300}],
 gold:[run({floor:5,total:4000,rel:['key','extra','clover','cherry','blue'],left:6,nudges:2}),resume,...spin(0)],
 lives:[lost(aboard(14,3,[...some(3),relic(4,rule(54,1))])),resume,['[data-action=revive]',600],...spin(2)],
 loss:[run({left:1,turn:4,nudges:0}),resume,{stop:[1]},['#spin',400],{until:'#sheet [data-action=restart]'},['#sheet [data-action=restart]',900],begin,{wait:700}],
 windfall:[run({floor:1,total:600,rel:['cherry']}),resume,...spin(1,0)],
 gallery:[run({floor:1,total:600,rel:['cherry']}),resume,['#relics',400],['[data-action=gallery]',700],...tiles(45),
  ['[data-action=relics]',300],['[data-action=artifacts]',500],['#sheet [data-action^=artifact-]',400]],
 sea:[run({floor:5,total:9000,bank:3300,rel:['key','extra','clover','cherry','blue'],left:3,turn:3,nudges:2}),
  resume,['#cash',2600],['#sheet .face:enabled',1700],...spin(0)]
}
const probe=save=>`(()=>{
 const save=${JSON.stringify(save)}
 if(save&&!sessionStorage.staged){sessionStorage.staged=1;localStorage.setItem('BigWheel.Neon.3',JSON.stringify({started:true,state:save,choir:true,fast:false,soft:false}))}
 const lab={open:false,links:0,pictures:0,blank:[],unknown:[],errors:[],frames:[],entered:false,locked:0},seen=new Set()
 addEventListener('error',e=>lab.errors.push(e.message))
 const link=WebGL2RenderingContext.prototype.linkProgram
 WebGL2RenderingContext.prototype.linkProgram=function(p){if(lab.open)lab.links++;return link.call(this,p)}
 const src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,'src')
 Object.defineProperty(HTMLImageElement.prototype,'src',{...src,set(v){if(lab.open)lab.pictures++;src.set.call(this,v)}})
 // comes after every animation callback and before anything reaches the screen
 const drawn=new ResizeObserver(()=>{
  if(!lab.open)return
  const missing=(nodes,test,list,name)=>{for(const n of nodes)if(!seen.has(n)&&test(n)){seen.add(n);list.push(name(n))}}
  missing(document.querySelectorAll('canvas[data-model]'),c=>c.lastPaint===undefined&&!c.closest('[hidden]')&&c.checkVisibility({opacityProperty:true,visibilityProperty:true}),
   lab.blank,c=>c.dataset.model+(c.closest('[id]')?.id??''))
  // a card that has turned over knows its chances, and so does the window beside it
  if(document.querySelector('.hand .face:not([aria-hidden])'))
   missing(document.querySelectorAll('.hand .face:not([aria-hidden]) .figures,.synergy .note'),n=>n.textContent.includes('…'),lab.unknown,n=>n.className||'window')
 })
 addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{if(lab.entered&&document.querySelector('#spin').disabled)lab.locked++})
  .observe(document.querySelector('#spin'),{attributeFilter:['disabled']}))
 requestAnimationFrame(function frame(t){lab.frames.push(t);drawn.disconnect();drawn.observe(document.documentElement);requestAnimationFrame(frame)})
 window.bench=lab
})()`
const pause=ms=>new Promise(done=>setTimeout(done,ms))
async function show(name){
 const [save,...steps]=scenes[name],tmp=await mkdtemp(join(tmpdir(),'bw-show-')),site=join(tmp,'content')
 let b
 try{
  await cp(build,site,{recursive:true})
  await inject(site,probe(save))
  b=await launch('chromium',tmp,site,{width,height,software})
  const until=(test,ms)=>b.evaluate(`(async()=>{const end=performance.now()+${ms};while(performance.now()<end){if(${test})return true;await new Promise(r=>setTimeout(r,16))}return false})()`)
  const early=steps[0].early,prepared=()=>until("performance.getEntriesByName('ready').length",software?60000:9000)
  let ready=early||await prepared()
  if(save&&!await b.evaluate("!!document.querySelector('[data-door=resume]')"))throw Error('the game refused the staged run')
  await b.evaluate('bench.open=true;bench.from=bench.frames.length')
  for(const step of steps){
   if(!Array.isArray(step)){
    if(step.begin)await b.evaluate('opening.begin()')
    else if(step.stop)await b.evaluate('opening.stop('+step.stop.filter(n=>n!==undefined)+')')
    else if(step.point){
     const at=`document.querySelector(${JSON.stringify(step.point)})`
     if(!await until(at,15000))throw Error('never came: '+step.point)
     await b.evaluate(at+'.dispatchEvent(new PointerEvent("pointerover",{bubbles:true,pointerType:"mouse"}))')
     await pause(step.wait)
    }else if(step.wait)await pause(step.wait)
    else if(step.ready)ready=await prepared()
    else if(step.until){if(!await until(`document.querySelector(${JSON.stringify(step.until)})`,30000))throw Error('never came: '+step.until)}
    else await b.evaluate('Object.assign(bench,'+JSON.stringify(step)+')')
    continue
   }
   const [target,wait]=step,node=`document.querySelector(${JSON.stringify(target)})`
   if(!await until(node,15000))throw Error('never came: '+target)
   await b.evaluate(node+'.click()')
   await pause(wait)
  }
  const lab=await b.evaluate('bench'),counted=early?0:lab.links+lab.pictures+lab.blank.length+lab.unknown.length,gaps=lab.frames.slice(lab.from).map((t,i,a)=>i?t-a[i-1]:0)
  const ok=ready&&!counted&&!lab.locked&&!lab.errors.length
  console.log('[show] scene='+name+' ok='+ok+' ready='+ready+' late_shaders='+lab.links+' late_pictures='+lab.pictures+
   ' blank_models='+(lab.blank.join()||0)+' unknown_figures='+(lab.unknown.join()||0)+' locked='+lab.locked+' errors='+lab.errors.length+' frames='+gaps.length+' worst_ms='+Math.max(...gaps).toFixed(0))
  return ok
 }catch(e){console.log('[show] scene='+name+' ok=false reason="'+e.message.slice(0,200)+'"');return false}
 finally{await b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
}
// counts do not depend on speed, so scenes may share the machine unless its card is small
const named=flags.filter(f=>!f.startsWith('--')),queue=named.length?named:Object.keys(scenes),total=queue.length,failed=[]
await Promise.all((alone?[0]:[0,1,2]).map(async()=>{for(let name;name=queue.shift();)if(!await show(name))failed.push(name)}))
console.log('[shows] scenes='+total+' failed='+failed.length+(failed.length?' names='+failed.join():''))
process.exit(failed.length?1:0)
