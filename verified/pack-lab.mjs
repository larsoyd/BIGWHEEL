import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads'
import {ask} from '../src/engine.js'
import {listWords,move,orders,phases,read,readCards,readPack,write} from '../src/wire.js'
import {base} from './count.mjs'
import {check,led,odds,sure,tally,times,ways} from './packs.mjs'

// Checks every pack of many runs, by FIRST RUNS [WORKERS] [carried].
// A floor is cleared by the chance of best play, or always if runs are carried
const LAST=11,CLEAR=phases.indexOf('clear')
function sail(seed,carried){
 let state=seed*1e4%2**31
 const roll=n=>(state=(state*1103515245+12345)%2**31,Math.floor(state/2**31*n)),keen=seed%2>0
 let run=sure(ask(orders.sail,seed,base),'no run')
 run=sure(move('take',write(run),{a:roll(3)}),'no playstyle')
 for(let site=0;site<LAST;site++){
  if(!carried&&roll(1e6)>=odds(run.entry,[...run.build,...run.house]))return site
  const name='the pack of seed '+seed+' after floor '+(site+1)
  let cards=check(run,0,0,[],name)
  if(roll(5)<1)cards=check(run,0,1,cards,name+', rerolled')
  Object.assign(run.play,{phase:CLEAR,rest:0});Object.assign(run.play.now,{left:0,nudges:0,hold:0});run.play.now.bank=run.play.before.bank=9000
  run=sure(move('offer',write(run),{cards:listWords(cards)}),name+' can’t be laid out')
  for(run.picks=1;run.stage===2;){
   const worth=run.offers.map(c=>keen?odds({...run.entry,site:site+1},[...run.build,c]):0)
   run=sure(move('take',write(run),{a:keen?worth.indexOf(Math.max(...worth)):roll(run.offers.length)}),name+' can’t be taken from')
  }
  const offered=sure(move('offer',write(run),{cards:listWords(readCards(ways(seed,site+1)))}),'no way on')
  run=sure(move('take',write(offered),{a:0}),'no way is open')
 }
 return LAST
}
if(isMainThread){
 // odd seeds take the card that is best for the next floor, the others any
 const [first,runs,many=6]=process.argv.slice(2,5).map(Number),carried=process.argv.includes('carried'),all={tally:{},led:Array(9).fill(0),times:[],floors:0},faults=[]
 await Promise.all(Array.from({length:many},(_,part)=>new Promise((done,fail)=>{
  const worker=new Worker(new URL(import.meta.url),{workerData:{first,runs,many,part,carried}})
  worker.on('message',m=>{
   if(m.fault)return faults.push(m.fault)
   for(const k in m.tally)all.tally[k]=(all.tally[k]??0)+m.tally[k]
   m.led.forEach((n,i)=>all.led[i]+=n);all.times.push(...m.times);all.floors+=m.floors
  }).on('error',fail).on('exit',done)
 })))
 const sorted=all.times.sort((a,b)=>a-b),at=share=>Math.round(sorted[Math.min(sorted.length-1,Math.floor(sorted.length*share))])
 for(const f of faults.slice(0,10))console.log('[pack-lab] fault='+f)
 console.log('[pack-lab] first='+first+' runs='+runs+' carried='+carried+' faults='+faults.length+' floors='+all.floors+' '+Object.entries(all.tally).map(e=>e.join('=')).join(' ')+' aims='+all.led.join('/'))
 console.log('[pack-lab] ms middle='+at(.5)+' p90='+at(.9)+' p99='+at(.99)+' most='+at(1))
 process.exitCode=faults.length?1:0
}else{
 const {first,runs,many,part,carried}=workerData
 let floors=0
 for(let seed=first+part;seed<first+runs;seed+=many)try{floors+=sail(seed,carried)}catch(e){parentPort.postMessage({fault:'seed '+seed+' '+e.message.slice(0,300)})}
 parentPort.postMessage({tally,led,times,floors})
}
