// Counts texts on the relic pages that are cut off, crowded, off centre, small or faint
import {mkdtemp,cp,readFile,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {deal,offer,pack} from '../src/dealt.js'
import {newRun,pick} from '../src/run.js'
import {faults,measure} from './measure.mjs'
import {aboard,cleared,dealtRelic,relic,rule} from './staged.mjs'
import {inject,launch} from './transport.mjs'
const [build,...rest]=process.argv.slice(2),value=name=>rest.find(a=>a.startsWith(name+'='))?.slice(name.length+1)
if(!build)throw Error('Usage: node perf/look.mjs SITE_FOLDER [size=1920x1080] [only=SCENE,SCENE] [hands=FROM-TO] [shots=FOLDER] [css=FILE] [save=FILE] [state=FILE]')
const [width,height]=(value('size')??'3440x1440').split('x').map(Number),only=value('only')?.split(','),shots=value('shots')
const deck=[3,8,12,20,30,36,40,55,60,64,70],some=(seed,n)=>deck.slice(0,n).map(k=>dealtRelic(seed,k))
const held=(seed,n)=>Array.from({length:n},(_,i)=>dealtRelic(seed,(7*i+seed)%72))
const drawn=s=>{offer(s,pack(s));pick(s,s.choices[0]);return s},over=i=>`.table .pocket:nth-child(${i}) .face`
const button=text=>`[...document.querySelectorAll('#sheet button')].find(b=>b.offsetParent&&/${text}/i.test(b.textContent))`
const older={...newRun(),floor:3,rel:['double','slide','vip']}
const packs=n=>({points:Array.from({length:n},(_,i)=>i+1)}),bags=n=>({open:'#relics',tiles:n})
const mine=value('state')?JSON.parse(await readFile(value('state'),'utf8')).state:null
const scenes={
 pack2:[cleared(aboard(83,3,[relic(4,rule(69,1))])),packs(2)],pack3:[cleared(aboard(14,2,some(14,2))),packs(3)],pack4:[cleared(aboard(63,3,[relic(4,rule(49,1)),...some(14,2)])),packs(4)],
 pack8:[cleared(aboard(14,8,some(14,8))),packs(3)],pack10:[cleared(aboard(14,10,some(14,10))),packs(3)],
 boarding:[cleared(aboard(103,5,held(103,5))),packs(3)],boarding3:[cleared(aboard(14,5,some(14,5))),packs(3)],boarding4:[cleared(aboard(63,5,[relic(4,rule(49,1)),...some(14,4)])),packs(4)],
 mine:[mine,packs(4)],bag2:[aboard(14,3,some(14,2)),bags(3)],bag5:[aboard(14,6,some(14,5)),bags(6)],bag11:[aboard(14,11,some(14,11)),bags(12)],
 album:[drawn(cleared(aboard(14,8,some(14,8)))),{open:'#relics',press:'gallery'}],artifacts:[aboard(14,6,some(14,5)),{open:'#relics',press:'artifacts'}],
 olderpack:[{...older,phase:'draft',choices:['hot','key','echo']},packs(0)],olderbag:[{...older,phase:'ready',choices:[]},{open:'#relics'}],
 settings:[aboard(14,6,some(14,5)),{open:'#settings'}],help:[aboard(14,6,some(14,5)),{open:'#help'}],stats:[aboard(14,6,some(14,5)),{open:'#stats'}],styles:[aboard(14,6,some(14,5)),{open:'#style'}]
}
// random runs, where the long texts and the rare combinations are
const [from,to]=(value('hands')??'1-0').split('-').map(Number)
for(let seed=from;seed<=to;seed++){
 const floor=1+seed%10
 try{scenes['hand'+seed]=seed%2?[cleared(aboard(seed,floor,held(seed,floor))),packs(3)]:[aboard(seed,floor,held(seed,floor)),bags(Math.min(4,floor+1))]}catch(e){console.log('[look] hand='+seed+' skipped: '+e.message)}
}
const names=Object.keys(scenes).filter(n=>only?only.includes(n):(!to||n.startsWith('hand'))&&(mine||n!=='mine')),temporary=await mkdtemp(join(tmpdir(),'bws-look-')),site=join(temporary,'content'),pause=ms=>new Promise(r=>setTimeout(r,ms))
const HIDE='*{color:#0000!important;text-shadow:none!important;-webkit-text-stroke:0!important;transition:none!important;animation-play-state:paused!important}'
const total={},pages={}
let browser,worst=0
try{
 await cp(build,site,{recursive:true})
 const save=state=>JSON.stringify({started:true,state,choir:false,fast:true,soft:false,config:{enabled:false}})
 await inject(site,`localStorage.setItem('BigWheel.Neon.3',sessionStorage.staged??${JSON.stringify(save(scenes[names[0]][0]))});bench={}`)
 browser=await launch('chromium',temporary,site,{width,height,software:false})
 const {evaluate,page}=browser,until=async(test,ms=12000)=>{for(const end=Date.now()+ms;Date.now()<end;await pause(50))if(await evaluate('!!('+test+')').catch(()=>false))return;throw Error('never came: '+test)}
 const photo=async()=>Buffer.from((await page('Page.captureScreenshot',{format:'png'})).data,'base64')
 const quiet="!document.querySelector('#sheet').getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getComputedTiming().endTime<1e5)"
 const places=`[...document.querySelectorAll('#sheet *')].map(e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width].map(Math.round)}).join()`
 async function judge(name,again=3){
  await until(quiet,4000)
  const before=await evaluate(places),told=await evaluate('('+measure+')("#sheet")')
  const taken=shots&&await photo()
  await evaluate(`document.head.append(Object.assign(document.createElement('style'),{id:'bare',textContent:${JSON.stringify(HIDE)}}));new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))`)
  const image=await loadImage(await photo()),k=image.width/told.wide,sheet=createCanvas(image.width,image.height),c=sheet.getContext('2d');c.drawImage(image,0,0)
  const moved=await evaluate(places)!==before
  await evaluate("document.querySelector('#bare').remove()")
  if(moved){if(!again)throw Error('never stood still');await pause(200);return judge(name,again-1)}
  // the brightest and the darkest colour that a text stands on, without single specks
  const ground=([l,t,r,b])=>{const x=Math.max(0,Math.floor(l*k)),y=Math.max(0,Math.floor(t*k)),w=Math.min(image.width-x,Math.ceil((r-l)*k)),h=Math.min(image.height-y,Math.ceil((b-t)*k));if(w<1||h<1)return null
   const {data}=c.getImageData(x,y,w,h),all=[];for(let i=0;i<data.length;i+=4)all.push([.2126*data[i]+.7152*data[i+1]+.0722*data[i+2],data[i]<<16|data[i+1]<<8|data[i+2]])
   all.sort((a,b)=>a[0]-b[0]);return [.06,.94].map(p=>all[Math.floor(p*(all.length-1))][1])}
  const {bad,sizes,texts,boxes}=faults(told,ground);pages[name]=told;worst=Math.max(worst,sizes.length)
  if(shots&&(bad.length||!to||only))await writeFile(join(shots,name+'-'+width+'.png'),taken)
  for(const f of bad)total[f.kind]=(total[f.kind]??0)+1
  console.log('[look] page='+name+' faults='+bad.length+' texts='+texts+' boxes='+boxes+' sizes='+sizes.length)
  if(rest.includes('sizes'))console.log('  '+sizes.map(([n,at])=>n+' '+at).join(' | '))
  const same=new Map();for(const f of bad){const key=f.kind+' | '+f.at;same.set(key,[...same.get(key)??[],f])}
  for(const [key,list] of same)console.log('  '+key+' x'+list.length+' | "'+list[0].text+'" '+list[0].more)
 }
 for(const name of names){
  const [state,{open,tiles=0,points,press}]=scenes[name]
  try{
   await evaluate(`sessionStorage.staged=${JSON.stringify(save(state))};location.reload()`);await pause(500)
   await until("document.readyState==='complete'&&document.querySelector('[data-door=resume]')?.offsetParent");await pause(300)
   await evaluate("document.querySelector('[data-door=resume]').click()");await pause(900)
   if(value('css'))await evaluate(`document.head.append(Object.assign(document.createElement('style'),{textContent:${JSON.stringify(await (await import('node:fs/promises')).readFile(value('css'),'utf8'))}}))`)
   if(open){await until(`document.querySelector('${open}')?.offsetParent`);await evaluate(`document.querySelector('${open}').click()`);await pause(700)}
   if(press){await evaluate(button(press)+'.click()');await pause(900)}
   if(points){await until("document.querySelector('#sheet .hand')");if(points.length)await until("document.querySelector('.table .hand.still')");await pause(500)}
   if(!points?.length&&!tiles)await judge(name)
   for(const i of points??[]){if(!await evaluate(`!!document.querySelector('${over(i)}')`))break;await evaluate(`document.querySelector('${over(i)}').dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}))`);await pause(450);await judge(name+'-'+i)}
   for(let i=1;i<=tiles;i++){await evaluate(`document.querySelector('#sheet .tile:nth-child(${i})').click()`);await pause(300);await judge(name+'-'+i)}
  }catch(e){total.failed=(total.failed??0)+1;console.log('[look] page='+name+' FAILED '+e.message.slice(0,300))}
 }
 if(value('save'))await writeFile(value('save'),JSON.stringify(pages))
}finally{await browser?.close();await rm(temporary,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
const sum=Object.values(total).reduce((a,b)=>a+b,0)
console.log('[look] size='+width+'x'+height+' pages='+Object.keys(pages).length+' faults='+sum+' '+Object.entries(total).map(([k,n])=>k.replace(' ','_')+'='+n).join(' ')+' sizes_at_most='+worst)
process.exitCode=sum?1:0
