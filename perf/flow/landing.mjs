// Reads from pictures of the page which wedge is on top, and compares it with the saved run.
// With clicks it looks whenever a pin is heard, and tells how long that pin has been past
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {recover,sheet,skulls} from '../../src/run.js'
import {floorTempo,motion,push} from '../../src/motion.js'
import {dice} from '../../verified/flow/tapes.mjs'
import {aboard,dealtRelic} from '../staged.mjs'
import {inject,launch} from '../transport.mjs'
import {LIVE,PLATES,ring as cut,sight,turned} from './ring.mjs'
const [site,out,...rest]=process.argv.slice(2),flat=rest.includes('flat'),value=(name,other)=>rest.find(a=>a.startsWith(name+'='))?.slice(name.length+1)??other
if(!out)throw Error('Usage: node perf/flow/landing.mjs SITE_FOLDER OUT_FOLDER [flat] [clicks] [only=DIAL,DIAL] [turns=16]')
const dials={printed:[2,3],odds:[3,14],suits:[3,24],treasures:[3,81],cay:[7,3],reef:[8,3],reach:[9,3],maelstrom:[10,3],maw:[11,3]}
const ring=image=>cut(image,flat?PLATES:LIVE),names=value('only')?.split(',')??Object.keys(dials),turns=+value('turns',16),RATES=[24,30,60,90,144,240,0]
const width=1920,height=1080
const temporary=await mkdtemp(join(tmpdir(),'bws-landing-')),content=join(temporary,'content'),roll=dice(7),pause=ms=>new Promise(done=>setTimeout(done,ms))
const pins=Object.entries(JSON.parse(await readFile('art/cues.json','utf8'))).filter(([name])=>/^pin\d$/.test(name)).map(([,part])=>part.join()),LATE=20
let browser,wrong=0,read=0,worst=0
await mkdir(out,{recursive:true})
try{
 await cp(site,content,{recursive:true})
 // flat takes the graphics card away, so that the plates stand in for the live wheel
 const plain=flat?"HTMLCanvasElement.prototype.getContext=(get=>function(name,...more){return name==='webgl2'?null:get.call(this,name,...more)})(HTMLCanvasElement.prototype.getContext);":''
 await inject(content,plain+"if(sessionStorage.staged){localStorage.setItem('BigWheel.Neon.3',sessionStorage.staged);delete sessionStorage.staged}"+await readFile('perf/flow/clock.js','utf8'))
 browser=await launch('chromium',temporary,content,{width,height,software:false})
 const {evaluate,page}=browser
 await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
 const saved=async()=>recover(JSON.parse(await evaluate("localStorage.getItem('BigWheel.Neon.3')")))
 const run=async(seconds,hz)=>{for(let t=0;t<seconds;){const dt=hz?1/hz:.004+roll(90)/1000;await evaluate('lab.step('+1000*dt+')');t+=dt}}
 const picture=async()=>{
  await evaluate('lab.drawn()')
  const {x,y,w}=await evaluate("(()=>{const b=document.querySelector('#wheel').getBoundingClientRect();return {x:b.x,y:b.y,w:b.width}})()")
  return loadImage(Buffer.from((await page('Page.captureScreenshot',{format:'png',clip:{x,y,width:w,height:w,scale:1}})).data,'base64'))
 }
 const keep=(image,file)=>{const c=createCanvas(image.width,image.height);c.getContext('2d').drawImage(image,0,0);return writeFile(join(out,file+(flat?'-flat':'')+'.png'),c.toBuffer('image/png'))}
 const enter=async s=>{
  await evaluate('sessionStorage.staged='+JSON.stringify(JSON.stringify({started:true,state:s,choir:false,fast:false,soft:false,config:{enabled:true,music:false}})))
  await evaluate('delete window.lab;location.reload()');await pause(300)
  for(let i=0;!await evaluate("performance.getEntriesByName('ready').length&&!!window.lab").catch(()=>0);i++){if(i>600)throw Error('never ready');await pause(50)}
  await evaluate('lab.hold()');await run(.05,60)
  await evaluate("document.querySelector('[data-door=resume]').click()")
  for(let i=0;!await evaluate("!document.querySelector('#game').dataset.lobby&&!document.querySelector('#spin').disabled");i++){if(i>400)throw Error('never at the wheel');await run(.016,60);await pause(4)}
  await run(1.2,60)
 }
 const key=k=>evaluate(`dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(k)},bubbles:true}))`)
 const size=(w,h)=>page('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false})
 const seen=on=>evaluate('Object.defineProperty(document,"hidden",{value:'+!on+',configurable:true});document.dispatchEvent(new Event("visibilitychange"))')
 // what may come between while the wheel turns
 const upsets={none(){},async hidden(){await seen(false);await evaluate('lab.sleep(7000)');await seen(true)},frozen:()=>evaluate('lab.sleep(5000)'),resized:()=>size(1280,800),
  async keys(){for(const k of [' ','ArrowLeft','ArrowRight',' ','1','2','3','Enter'])await key(k)}}
 for(const name of names){
  const [site,k]=dials[name],fresh=()=>aboard(14,site,[dealtRelic(14,k)]),shots=[]
  let state=fresh(),order=Array.from({length:16},(_,i)=>i).sort(()=>roll(2)-.5)
  await enter(state)
  const told=await evaluate("document.querySelector('#wheel').dataset.renderer")
  if(told!==(flat?'blender':'three'))throw Error('The wheel is drawn by '+told)
  await evaluate('lab.step(4)')
  const veiled=skulls(state),begun=await picture(),still=ring(begun),first=sight(still,sheet(state).faces,veiled)
  await keep(begun,name+'-first')
  if(state.idx||first.at!==0)throw Error('dial '+name+': the first picture reads '+first.at+' and the run '+state.idx)
  // read in the first frame of rest, and once more when nothing covers the numbers
  async function check(turn,hz,settled){
   if(settled)await run(4.5,60)
   await evaluate('lab.step(4)')
   const image=await picture(),now=ring(image),want=state.idx,{far,sure}=turned(still,now,[...veiled,...skulls(state)]),slip=((far-want)%16+24)%16-8,told=settled&&sight(now,sheet(state).faces,skulls(state))
   const bad=!(Math.abs(slip)<.1&&sure>.05)||settled&&!(told.at===want&&told.lead>.02)
   if(bad)await keep(image,name+'-wrong-'+read)
   read++;wrong+=bad;worst=Math.max(worst,Math.abs(slip))
   if(settled)shots.push([image,(turn.startsWith('spin')?'':turn.slice(5).split(' ')[0]+' ')+want+' · '+sheet(state).faces[want]])
   console.log('[landing] dial='+name+' hz='+(hz||'any')+' turn='+turn+(settled?' at rest':' at once')+' saved='+want+' angle='+far.toFixed(3)+' sure='+sure.toFixed(2)+(settled?' numbers='+told.at+' by='+told.lead.toFixed(3):'')+(bad?' WRONG':''))
  }
  async function listen(turn,was,duration,begun){
   const {idx}=was,way=turn==='ArrowLeft'?-1:1,far=turned.bind(0,still),p=turn==='spin'?motion(idx,state.idx,floorTempo(was,false,false).turns,duration):push(idx,state.idx,way,duration)
   const cues=(await evaluate('lab.cues')).filter(c=>c.told>=begun-1&&pins.includes(c.part)).map(c=>c.at).sort((a,b)=>a-b).slice(-(Math.min(12,p.ticks.length)))
   for(const at of cues){
    for(let left;(left=at-await evaluate('lab.at'))>1e-6;)await evaluate('lab.step('+Math.min(left,1000/60)+')')
    const u=(at-begun)/1000/duration,pace=(p.turned(u+1e-4)-p.turned(u-1e-4))/2e-4/duration/1000,image=await picture(),is=far(ring(image),[...veiled,...skulls(state)])
    const past=way*(is.far-.5),late=(past-Math.round(past))/pace,bad=!(Math.abs(late)<LATE&&is.sure>.05)
    read++;wrong+=bad;worst=Math.max(worst,Math.abs(late))
    console.log('[click] dial='+name+' turn='+turn+' at='+((at-begun)/1000).toFixed(3)+' angle='+is.far.toFixed(3)+' pace='+(1000*pace).toFixed(2)+' late_ms='+late.toFixed(1)+' sure='+is.sure.toFixed(2)+(bad?' WRONG':''))
   }
  }
  for(let n=0;n<turns;n++){
   if(state.phase!=='ready'){state=fresh();await enter(state)}
   const hz=RATES[roll(RATES.length)],upset=Object.keys(upsets)[(n+names.indexOf(name))%5]
   for(const turn of ['spin',n%2?'ArrowLeft':'ArrowRight']){
    const old=state,was=JSON.stringify(state),{duration}=turn==='spin'?floorTempo(state,false,false):{duration:.48}
    if(turn==='spin')await evaluate('opening.stop('+order[n%16]+')')
    const pressed=await evaluate('lab.at')
    await key(turn==='spin'?' ':turn);await run(.01,240);state=await saved()
    // the run is saved with its outcome before the wheel turns, and a nudge may be refused
    if(JSON.stringify(state)===was)continue
    if(rest.includes('clicks')){await listen(turn,old,duration,pressed);await run(duration+4.5,60);continue}
    await run(duration*.45,hz);await upsets[upset]();await run(duration*.55,hz);await run(.02,60)
    if(JSON.stringify(await saved())!==JSON.stringify(state))throw Error('the run changed while the wheel turned')
    await check(turn+' '+upset,hz,false);await size(width,height)
    if(['ready','escape','chance'].includes(state.phase))await check(turn+' '+upset,hz,true)
   }
  }
  // the topmost wedges, for the eye, each under what the saved run says
  const cell=150,sheetOf=createCanvas(cell*8,Math.ceil(shots.length/8)*(cell+18)||1),c=sheetOf.getContext('2d')
  c.fillStyle='#000';c.fillRect(0,0,sheetOf.width,sheetOf.height);c.font='14px sans-serif';c.fillStyle='#fff'
  for(const [i,[image,words]] of shots.entries()){
   const x=i%8*cell,y=Math.floor(i/8)*(cell+18),w=image.width
   c.drawImage(image,.33*w,.03*w,.34*w,.34*w,x,y+18,cell,cell);c.fillText(words,x+4,y+14)
  }
  if(shots.length)await writeFile(join(out,name+(flat?'-flat':'')+'.jpg'),sheetOf.toBuffer('image/jpeg',88))
 }
}finally{await browser?.close();await rm(temporary,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
console.log('[landing] renderer='+(flat?'plates':'card')+' read='+read+' wrong='+wrong+' worst='+worst.toFixed(3)+(rest.includes('clicks')?' ms':' of a wedge'))
process.exitCode=wrong||!read?1:0
