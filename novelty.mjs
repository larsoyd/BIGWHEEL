// How new the relics of many runs are, in names, shapes, colours and rules
// FIRST RUNS [--fixed] with the old fixed names and models, AGE=0 takes the first dealt runs
import {availableParallelism} from 'node:os'
import {isMainThread,parentPort,Worker,workerData} from 'node:worker_threads'
import {ask} from './src/engine.js'
import {nameWords,orders,readCards,seenWords,shapeWords} from './src/wire.js'
import {title} from './src/words.js'
import {readings} from './names.mjs'
const numbers=[...Array.from({length:72},(_,k)=>k),100,101,102],letters=name=>name.toLowerCase().replace(/[^a-z]/g,'')
const add=(map,key,n=1)=>map.set(key,(map.get(key)??0)+n)
const kept=()=>({cards:0,none:0,twins:0,refused:0,names:new Map,pairs:new Map,classes:new Map})
function sample(first,runs,fixed){
 const out=kept(),base=ask(orders.base),make=process.env.AGE==='0'?orders.card:orders.cast
 for(let seed=first;seed<first+runs;seed++){
  const seen=new Set
  for(const k of numbers){
   const dealt=ask(make,...base,seed,k)
   if(!dealt.length){out.none++;continue}
   const [card]=readCards([1,...dealt]),effect=card.parts[0].does
   let name,body,colours
   if(fixed)[name,body,colours]=[title(card),card.face,card.face]
   else{
    const recipe=ask(shapeWords(seed,card)),end=recipe.length-8*recipe[8]-4*recipe[7]
    const inks=[...new Set(Array.from({length:recipe[7]},(_,i)=>recipe[end+4*i+1]))]
    const [low,high]=ask(seenWords(seed,card))
    name=String.fromCharCode(...ask(nameWords(seed,card)));body=low+'/'+high;colours=inks.slice(0,2).join()
    out.refused+=!name||recipe.length===23
   }
   out.cards++
   out.twins+=seen.has(letters(name));seen.add(letters(name))
   add(out.names,name)
   add(out.pairs,[effect,readings(name)[0]?.noun.word??name.split(' ').at(-1),body,colours].join('|'))
   // the same rules with other numbers are the same rules
   add(out.classes,card.parts.map(p=>[p.needs,p.counts,p.does].join(':')).sort().join(' '))
  }
 }
 return out
}
const entropy=counts=>{const all=[...counts.values()].reduce((a,b)=>a+b,0);return [...counts.values()].reduce((h,n)=>h-n/all*Math.log(n/all),0)}
// What two things tell about each other beyond chance, as a share of the smaller entropy
export function tie(pairs,a,b){
 const [x,y,xy]=[new Map,new Map,new Map]
 let all=0
 for(const [key,n] of pairs){const row=key.split('|');add(x,row[a],n);add(y,row[b],n);add(xy,row[a]+'|'+row[b],n);all+=n}
 const chance=(xy.size-x.size-y.size+1)/(2*all)
 return (entropy(x)+entropy(y)-entropy(xy)-chance)/Math.min(entropy(x),entropy(y))
}
// The largest share that one of them has among the cards with one effect
export function lean(pairs,b){
 const effects=new Map
 for(const [key,n] of pairs){const row=key.split('|');if(!effects.has(row[0]))effects.set(row[0],new Map);add(effects.get(row[0]),row[b],n)}
 let worst=[0]
 for(const [effect,counts] of effects){
  const all=[...counts.values()].reduce((a,b)=>a+b,0),[what,n]=[...counts].sort((a,b)=>b[1]-a[1])[0]
  if(all>=100&&n/all>worst[0])worst=[n/all,what,'effect '+effect,all]
 }
 return worst
}
if(workerData?.trial)parentPort.postMessage(sample(...workerData.trial))
else if(isMainThread&&process.argv[1]===new URL(import.meta.url).pathname){
 const [first,runs]=process.argv.slice(2,4).map(Number),fixed=process.argv.includes('--fixed'),began=performance.now()
 if(!(first>0&&runs>0))throw Error('usage: node novelty.mjs FIRST RUNS [--fixed]')
 const hands=Math.min(availableParallelism()>>1,runs),step=Math.ceil(runs/hands),all=kept()
 await Promise.all(Array.from({length:hands},(_,i)=>new Promise((good,bad)=>{
  const from=first+i*step,n=Math.min(step,first+runs-from)
  if(n<1)return good()
  new Worker(new URL(import.meta.url),{workerData:{trial:[from,n,fixed]}}).on('error',bad).on('message',part=>{
   for(const key of ['cards','none','twins','refused'])all[key]+=part[key]
   for(const key of ['names','pairs','classes'])for(const [what,n] of part[key])add(all[key],what,n)
   good()
  })
 })))
 const often=[...all.names].filter(([,n])=>n>runs/1000).sort((a,b)=>b[1]-a[1]),given=often.reduce((sum,[,n])=>sum+n,0)
 const [top]=[...all.classes].sort((a,b)=>b[1]-a[1])
 const checks=[
  ['two cards of a run with one name',all.twins,0],['cards without a name or a model of their own',all.refused,0],
  ['share of names that come back in more than 1 run in 1,000',given/all.cards,.01],
  ...[['noun',1],['body',2],['colours',3]].map(([what,at])=>['one '+what+' for one effect',lean(all.pairs,at)[0],.35]),
  ['effect tells noun',tie(all.pairs,0,1),.35],['effect tells body',tie(all.pairs,0,2),.35],['noun tells body',tie(all.pairs,1,2),.35],
  ['largest class of rules',top[1]/all.cards,.01],
 ]
 console.log('[novelty] first='+first+' runs='+runs+' cards='+all.cards+' no_card='+all.none+' names='+all.names.size+' classes='+all.classes.size+' fixed='+fixed+' seconds='+Math.round((performance.now()-began)/1000))
 for(const [what,n,limit] of checks)console.log('[novelty] '+(n<=limit?'ok  ':'FAIL')+' '+what+'='+(Number.isInteger(n)?n:n.toFixed(4))+' limit='+limit)
 console.log('[novelty] '+(all.classes.size>=1000?'ok  ':'FAIL')+' classes of rules='+all.classes.size+' limit=1000')
 for(const [what,at] of [['noun',1],['body',2],['colours',3]])console.log('[novelty] most '+what+' '+lean(all.pairs,at).map(x=>x.toFixed?.(3)??x).join(' '))
 console.log('[novelty] often '+often.slice(0,12).map(([name,n])=>name+'='+n).join(', ')+' top_class='+top)
 process.exitCode=+(checks.some(([,n,limit])=>n>limit)||all.classes.size<1000)
}
