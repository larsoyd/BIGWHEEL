// Plays a scene of the game on a hand-turned clock, with a trace and a picture of its frames
import {cp,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {inject,launch} from '../transport.mjs'
import {faults} from './detect.mjs'
import {above,aids,scenes,sheets,tracked} from './scenes.mjs'
import {against,gaps} from './rates.mjs'
const [site,out,...rest]=process.argv.slice(2),value=(name,other)=>rest.find(a=>a.startsWith(name+'='))?.slice(name.length+1)??other
if(!out)throw Error('Usage: node perf/flow/lab.mjs SITE_FOLDER OUT_FOLDER [only=SCENE,SCENE] [hz=60|any|dropped|hidden,..] [size=1920x1080] [every=4] [columns=6]')
const [width,height]=value('size','1920x1080').split('x').map(Number),rates=value('hz','60').split(','),every=+value('every',4),columns=+value('columns',6)
const names=value('only')?.split(',')??Object.keys(scenes),temporary=await mkdtemp(join(tmpdir(),'bws-flow-')),content=join(temporary,'content')
const pause=ms=>new Promise(done=>setTimeout(done,ms))
let browser,failed=0
await mkdir(out,{recursive:true})
try{
 await cp(site,content,{recursive:true})
 await inject(content,"if(sessionStorage.staged)localStorage.setItem('BigWheel.Neon.3',sessionStorage.staged);"+await readFile('perf/flow/clock.js','utf8'))
 browser=await launch('chromium',temporary,content,{width,height,software:false})
 const {evaluate,page,events}=browser
 await page('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false})
 const said=[]
 events.set('Runtime.exceptionThrown',p=>said.push('error '+(p.exceptionDetails.exception?.description??p.exceptionDetails.text)))
 events.set('Runtime.consoleAPICalled',p=>{if(['error','warning'].includes(p.type))said.push(p.type+' '+p.args.map(a=>a.value??a.description).join(' '))})
 await page('Runtime.enable')
 const traces={}
 for(const [name,hz] of names.flatMap(name=>rates.map(hz=>[name,hz]))){
  const {state,soft=false,fast=false,play,cuts=[],wanted=[],waits=0}=scenes[name],frames=[],shots=[]
  let drawn=0,zero=0,count=0
  const gap=gaps(hz)
  said.length=0
  const save=state&&JSON.stringify({started:true,state:state(),choir:false,fast,soft,config:{enabled:true,music:false}})
  try{
   await evaluate(save?`sessionStorage.staged=${JSON.stringify(save)}`:'delete sessionStorage.staged;localStorage.clear()')
   await evaluate('delete window.lab;location.reload()');await pause(300)
   for(let i=0;!await evaluate("performance.getEntriesByName('ready').length&&!!window.lab").catch(()=>0);i++){if(i>600)throw Error('never ready');await pause(50)}
   await evaluate('lab.hold()')
   // how things stood just before the first key or click belongs to the trace
   const lead=[]
   const frame=async(keep=true,ms=gap())=>{
    if(keep)zero||=(await evaluate('lab.look([])')).t
    if(keep&&hz==='hidden'&&++count%17===0)await evaluate('lab.away(5000)')
    await evaluate('lab.step('+ms+')')
    const look=await evaluate('lab.look('+JSON.stringify(tracked)+')')
    if(!keep){lead.push(look);return}
    if(!frames.length)frames.push(...lead.slice(-3))
    if(shots.length*every<=drawn++){
     await evaluate('lab.drawn()')
     shots.push([look.t,Buffer.from((await page('Page.captureScreenshot',{format:'jpeg',quality:84})).data,'base64')])
    }
    frames.push(look)
   }
   const table={evaluate,hz,
    // whatever the rate, the next key or click comes at the same time
    async run(seconds,keep=true){for(let left=1000*seconds,ms;left>1e-6;left-=ms)await frame(keep,ms=Math.min(left,gap()))},
    async until(test,seconds=9,keep=false){for(let left=1000*seconds,ms;left>0;left-=ms){if(await evaluate('!!('+test+')'))return;await frame(keep,ms=gap());await pause(4)}throw Error('never came: '+test)},
    click:where=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(where)});if(!e)throw Error('nothing at '+${JSON.stringify(where)});if(e.disabled)throw Error('shut: '+${JSON.stringify(where)});e.click()})()`),
    key:k=>evaluate(`dispatchEvent(new KeyboardEvent('keydown',{key:${JSON.stringify(k)},bubbles:true}))`),
    // the page hears of these with a frame of the browser, so that one comes first
    async size(w,h){await page('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:1,mobile:false});await evaluate('lab.drawn()')},
    async calm(on){await page('Emulation.setEmulatedMedia',{features:on?[{name:'prefers-reduced-motion',value:'reduce'}]:[]});await evaluate('lab.drawn()')}
   }
   for(let i=0;i<3;i++)await frame(false);await play(table)
   await table.size(width,height)
  }catch(e){failed++;console.log('[lab] scene='+name+' FAILED '+e.message.slice(0,400));const {data}=await page('Page.captureScreenshot',{format:'jpeg'});shots.push([0,Buffer.from(data,'base64')])}
  const from=frames[0]?.t??0,cues=await evaluate('lab.cues')
  await writeFile(join(out,name+'-'+hz+'.json'),JSON.stringify({name,hz,zero,frames,cues}))
  const wide=480,tall=Math.round(wide*height/width),rows=Math.ceil(shots.length/columns),sheet=createCanvas(columns*wide,rows*(tall+18)),c=sheet.getContext('2d')
  c.fillStyle='#000';c.fillRect(0,0,sheet.width,sheet.height);c.font='14px sans-serif'
  for(const [i,[t,data]] of shots.entries()){
   const x=i%columns*wide,y=Math.floor(i/columns)*(tall+18)
   c.drawImage(await loadImage(data),x,y+18,wide,tall);c.fillStyle='#fff';c.fillText(((t-from)/1000).toFixed(3)+' s',x+4,y+14)
   if(rest.includes('full'))await writeFile(join(out,name+'-'+hz+'-'+String(i).padStart(3,'0')+'.jpg'),data)
  }
  await writeFile(join(out,name+'-'+hz+'.jpg'),sheet.toBuffer('image/jpeg',86))
  console.log('[lab] scene='+name+' hz='+hz+' frames='+frames.length+' pictures='+shots.length+' said='+said.length)
  for(const line of said.slice(0,6))console.log('  '+line.slice(0,400))
  // the first rate is the finest and judged by itself. The others have to follow it
  let broken=[]
  try{broken=traces[name]?against(traces[name],{zero,frames},waits,sheets).filter(f=>hz!=='hidden'||!sheets.includes(f.name.split(':')[0])):faults({frames},cuts,wanted,aids,above)}catch(e){broken=[{kind:e.message}]}
  traces[name]??={zero,frames}
  for(const {name:what='',kind,at,by} of broken)console.log('  [detect] kind='+kind+' name='+what+' at='+at+' by='+by)
  failed+=broken.length>0||said.some(line=>line.startsWith('error'))
 }
}finally{await browser?.close();await rm(temporary,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
console.log('[lab] scenes='+names.length+' rates='+rates.join()+' failed='+failed)
process.exitCode=failed?1:0
