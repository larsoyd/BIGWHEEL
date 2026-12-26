// How far dealt runs get. node balance.mjs [SECONDS] [FLOORS] [POLICY ...]
// Careful takes the relic that is strongest alone, window the one that helps most on the next floor
import {spawn} from 'node:child_process'
import {availableParallelism} from 'node:os'
import {fileURLToPath} from 'node:url'
import {base,deal,offer,pack,sheet} from './src/dealt.js'
import {ask} from './src/engine.js'
import {canNudge,cashOut,glimpse,launch,pick,preview,secured,shove} from './src/run.js'
import {cardWords,entryWords,guess,listWords,move,orders,read} from './src/wire.js'

const TRIES=40,FLOORS=12,ends=['clear','passage','won']
const zeros=()=>Array(FLOORS).fill(0)
const [seconds=60,floors=FLOORS,...rest]=process.argv.slice(2),part=process.env.BALANCE_PART

function dice(seed){
 return n=>{
  seed=seed+0x6d2b79f5|0
  let t=Math.imul(seed^seed>>>15,1|seed)
  t=t+Math.imul(t^t>>>7,61|t)^t
  return Math.floor(((t^t>>>14)>>>0)/2**32*n)
 }
}
// A card without an answer isn't a bad card, so the run stops there
const known=words=>{
 const [n]=ask(...words)
 if(n===undefined)throw Error('No answer to '+words.join(' '))
 return n
}
const power=(card,sea)=>known([orders.power,+sea,...cardWords(card)])-base()[+sea]
const odds=(entry,cards)=>known([orders.odds,...entryWords(entry),...listWords(cards)])
// what a card is worth between floors, where the odds of one floor can't show it
const between=(card,sea)=>card.parts.filter(({does})=>does===19||does>=47&&does<=57||does>=69&&does<=72)
 .reduce((sum,part)=>sum+power({...card,parts:[part]},sea),0)
const pays=card=>card.parts.some(({does})=>does>=20&&does<32||does>=64&&does<80)
function choose(s,policy,random){
 const run=read(s.run),sea=run.entry.site>=5
 if(policy==='random')return s.choices[random(s.choices.length)]
 const next=policy==='window'&&s.phase!=='style'&&read([run.seed,run.stage,...move('next',s.run),...s.run.slice(2+entryWords(run.entry).length)]).entry
 const lift=card=>odds({...next,held:next.held+1,scars:next.scars+pays(card)},[...run.build,card])+between(card,sea)/3
 const score=run.offers.map(card=>next?lift(card):power(card,sea))
 return s.choices[score.indexOf(Math.max(...score))]
}
function spin(s,random){
 let seen=null
 if(sheet(s).veiled){s=glimpse(s,random);seen=s.fate}
 const worth=sheet(s).suits.map((suit,i)=>!suit.open?-1:seen===null?suit.pays:guess(s.run,seen,i,false).points)
 s.boost=worth.indexOf(Math.max(...worth))
 return launch(s,random)
}
// one try at a floor, which stops as soon as the target is met and holds nudges for large gains
function attempt(s,random){
 const {goal}=sheet(s)
 let huge=false
 const next=to=>{s=to;huge||=(s.prev?.points??0)>=10*goal}
 while(['ready','chance','escape'].includes(s.phase)){
  if(secured(s)){s={...s};cashOut(s);break}
  if(s.prev&&!s.prev.nudged&&canNudge(s)){
   const best=[1,-1,2,-2].map(by=>({by,...preview(s,by)})).filter(to=>to.valid).sort((a,b)=>b.delta-a.delta)[0]
   if(best&&(s.phase!=='ready'||best.bank>=goal||best.delta>=300||s.left<s.nudges&&best.delta>0)){next(shove(s,best.by));continue}
  }
  if(s.phase!=='ready')break
  next(spin(s,random))
 }
 return {s,huge,won:ends.includes(s.phase)}
}
// Every floor is tried many times. A run counts with the share of tries that got it that far
function play(policy){
 const random=dice(part*7919+101),stop=performance.now()+seconds*1000,done={runs:0,share:zeros(),square:zeros(),huge:zeros()}
 while(performance.now()<stop){
  let s=deal(random(2**50)),share=1
  pick(s,choose(s,policy,random))
  done.runs++
  for(let floor=0;floor<floors;floor++){
   const tries=Array.from({length:TRIES},()=>attempt(s,random)),won=tries.filter(t=>t.won)
   done.huge[floor]+=share*tries.filter(t=>t.huge).length/TRIES
   share*=won.length/TRIES
   done.share[floor]+=share;done.square[floor]+=share*share
   if(!won.length||floor===FLOORS-1)break
   s={...won[random(won.length)].s,met:[]}
   offer(s,pack(s))
   while(s.phase==='draft')pick(s,choose(s,policy,random))
  }
 }
 return done
}
const run=(policy,k)=>new Promise((resolve,reject)=>{
 const child=spawn(process.execPath,[fileURLToPath(import.meta.url),seconds,floors,policy],{env:{...process.env,BALANCE_PART:k},stdio:['ignore','pipe','inherit'],timeout:seconds*1000+60000})
 let said=''
 child.stdout.on('data',text=>{said+=text})
 child.on('close',code=>code===0?resolve(JSON.parse(said)):reject(Error('policy='+policy+' part='+k+' status='+code)))
})
if(part)console.log(JSON.stringify(play(rest[0])))
else{
 const policies=rest.length?rest:['careful','window','random'],each=Math.max(1,Math.floor((availableParallelism()-1)/policies.length)),from=+(process.env.BALANCE_FROM??0)
 await Promise.all(policies.map(async policy=>{
  const parts=await Promise.all(Array.from({length:each},(_,k)=>run(policy,from+k+1)))
  const runs=parts.reduce((sum,p)=>sum+p.runs,0),mean=key=>zeros().map((_,i)=>parts.reduce((sum,p)=>sum+p[key][i],0)/runs).slice(0,floors)
  const share=mean('share'),square=mean('square'),huge=mean('huge'),show=(list,digits=1)=>list.map(x=>(100*x).toFixed(digits)).join(' ')
  // 19 of 20 simulations have every floor this close to the truth, whatever the shares look like
  const within=Math.sqrt(Math.log(2*floors/.05)/(2*runs))
  console.log('[balance] policy='+policy+' runs='+runs+' cleared='+show(share)+' within='+(100*within).toFixed(1)
   +'\n[balance] policy='+policy+' error='+show(share.map((x,i)=>Math.sqrt(Math.max(0,square[i]-x*x)/runs)),2)+' ten-times-target='+show(huge,2)+' before-floor-4='+show([huge.slice(0,3).reduce((a,b)=>a+b)],2))
 }))
}
