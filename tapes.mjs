// Plays whole runs by a fixed dice and sums up all that a player saw and all that a save holds
// usage: node tapes.mjs SOURCE_FOLDER OUT_FILE   writes the record of the rules in that folder
import {createHash} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {fields,read} from './src/wire.js'
const dice=seed=>n=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)%n}
// A run in the words of the release that dealt it, which knew nothing of gauges
const late={now:['steam','hold','quest','purse','tell'],before:['steam','hold','quest','purse','tell'],entry:['hold']}
export function dated(words){
 const r=read(words),parts={...r.play,entry:r.entry},gone=[]
 let at=2
 for(const [part,names] of [['entry',fields.entry],['now',fields.moment],['before',fields.moment]])for(const name of names){
  if(late[part].includes(name)){if(parts[part][name])throw Error(part+'.'+name+' is '+parts[part][name]);gone.push(at)}
  at++
 }
 if(r.house.length||r.age)throw Error('A floor of ruleset 3 has rules of its own')
 return words.filter((_,i)=>!gone.includes(i)&&i!==words.length-fields.tail.length-1&&i!==words.length-1)
}
export const SEEDS=Array.from({length:36},(_,i)=>1+i*104729)
export function tape(g,d,seed,rules=3){
 const roll=dice(seed),told=createHash('sha256'),kept=createHash('sha256'),began=JSON.parse(JSON.stringify(d.deal(seed,300,1)))
 let s=g.recover({state:{...began,rules}}),orders=''
 const note=()=>{
  const {run,...shown}=JSON.parse(JSON.stringify(s))
  told.update(JSON.stringify(shown)+g.targetFor(s)+JSON.stringify([...s.cards,...s.choices].map(id=>{const {name,model,rank,lines}=d.known(id);return [name,model,rank,lines]})))
  kept.update(JSON.stringify(run.length%19===3?run:dated(run)))
 }
 note()
 for(let moves=0;moves<400&&!['won','lost'].includes(s.phase);moves++){
  if(['style','draft'].includes(s.phase)){const k=roll(s.choices.length);orders+='p'+k;g.pick(s,s.choices[k])}
  else if(['clear','passage'].includes(s.phase)){const again=s.reroll&&roll(4)===0;orders+=again?'r':'o';d.offer(s,d.pack(s));if(again)d.offer(s,d.pack(s,d.sheet(s).rank))}
  else{
   const nudges=[-2,-1,1,2].filter(x=>g.preview(s,x).valid)
   if(nudges.length&&(s.phase!=='ready'||roll(3)===0)){const x=nudges[roll(nudges.length)];orders+='n'+x;s=g.shove(s,x)}
   else if(g.secured(s)&&roll(3)){orders+='c';g.cashOut(s)}
   else{
    if(d.sheet(s).veiled){orders+='l';s=g.glimpse(s,roll)}
    do s.boost=roll(3);while(!d.sheet(s).suits[s.boost].open)
    // the best of a few rolls, so that some runs see the whole sea
    const worth=t=>t.phase==='lost'?-1:t.bank+(['clear','passage','won'].includes(t.phase)?1e9:0)
    orders+='s'+s.boost;s=Array.from({length:1+seed%12},()=>g.launch(s,roll)).sort((a,b)=>worth(b)-worth(a))[0]
   }
  }
  note()
 }
 return {seed,phase:s.phase,floor:s.floor,stage:s.stage,total:s.total,best:s.best,orders,told:told.digest('hex').slice(0,24),kept:kept.digest('hex').slice(0,24)}
}
if(process.argv[1]===import.meta.filename){
 const [from,out]=process.argv.slice(2)
 if(!out)throw Error('Usage: node tapes.mjs SOURCE_FOLDER OUT_FILE')
 const [g,d]=await Promise.all(['run','dealt'].map(name=>import(pathToFileURL(from+'/src/'+name+'.js'))))
 const runs=SEEDS.map(seed=>tape(g,d,seed))
 writeFileSync(out,JSON.stringify(runs,null,0).replaceAll('},{','},\n{')+'\n')
 console.log('[tapes] runs='+runs.length+' orders='+runs.reduce((n,r)=>n+r.orders.length,0)+' won='+runs.filter(r=>r.phase==='won').length+' sea='+runs.filter(r=>r.stage===2).length)
}
