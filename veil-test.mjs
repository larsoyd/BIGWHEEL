// Two runs that only differ in what is still hidden look the same until the rules show it
import assert from 'node:assert/strict'
import {bundled} from './bundled.mjs'
const {ask,move,read,write,deal,offer,pack,sheet,finalFloor,g,foresight,strongest,aboard,relic,rule}=await bundled(`
 export {ask} from './src/engine.js'
 export {move,read,write} from './src/wire.js'
 export {deal,offer,pack,sheet} from './src/dealt.js'
 export {finalFloor} from './src/blacktide.js'
 export * as g from './src/run.js'
 export {foresight} from './src/foresight.js'
 export {strongest} from './src/synergy.js'
 export {aboard,relic,rule} from './perf/staged.mjs'`)

const part=+process.argv[2]||0,seeds=5
const dice=seed=>()=>{
 seed=seed+0x6d2b79f5|0
 let t=Math.imul(seed^seed>>>15,1|seed)
 t=t+Math.imul(t^t>>>7,61|t)^t
 return ((t^t>>>14)>>>0)/2**32
}
const copy=s=>JSON.parse(JSON.stringify(s))
const tally={runs:0,moves:0,looks:0,packs:0,other:0,figures:0,refused:0}
// a card's number names it in both runs, since each run makes up its own words for its cards
function plain(what,s){
 let text=JSON.stringify(what).replaceAll(new RegExp('_'+s.run[0].toString(36)+'(_4)?"','g'),'"')
 for(const {k,name} of [...s.cards,...s.choices].map(g.card))text=text.replaceAll(name,'card '+k)
 return JSON.parse(text)
}
// what the profile holds is the player's own
function seen(s){
 const {run,best,wins,...rest}=copy(s)
 return plain({...rest,run:run.slice(1)},s)
}
// the same run with another future and another profile
function twin(s,seed){
 const next=g.recover({state:copy({...s,run:[seed,...s.run.slice(1)],best:s.best+77775,wins:s.wins+3})})
 assert.equal(next.run[0],seed)
 return next
}
// Workers may answer at once, or late and in any order, and are asked until every figure is known
function mind(rng,late){
 const known=new Map(),open=[]
 return {
  seek(words){
   const key=words.join()
   if(!late&&!known.has(key))known.set(key,ask(words))
   if(!known.has(key)&&!open.some(q=>q.key===key))open.push({key,words})
   return known.get(key)
  },
  answer(){
   for(let n=1+Math.floor(rng()*3);n&&open.length;n--){
    const [{key,words}]=open.splice(Math.floor(rng()*open.length),1)
    known.set(key,ask(words))
   }
  },
  get open(){return open.length}
 }
}
function advice(s,rng,late){
 const asked=mind(rng,late),seer=foresight(asked),name=id=>g.card(id).k
 const all=()=>({
  cards:[...s.cards,...s.choices].map(id=>[name(id),seer.insight(s,id)]),
  pairs:strongest(s,id=>seer.ties(s,id)).map(p=>plain(p,s)),
  ties:s.phase==='style'?[]:s.cards.map(id=>seer.ties(s,id))
 })
 let said=all()
 while(asked.open){asked.answer();said=all()}
 return said
}
const views=s=>({...sheet(s),story:move('story',s.run),coming:move('next',s.run),
 guesses:Array.from({length:96},(_,i)=>move('guess',s.run,{a:i%16,b:+(i>=48),pick:Math.floor(i/16)%3}))})
function alike(a,b,where){
 assert.deepEqual(seen(a),seen(b),where)
 assert.deepEqual(views(a),views(b),where)
}

const began=performance.now()
for(let seed=part*seeds+1;seed<=(part+1)*seeds;seed++){
 const rng=dice(seed*6007),below=n=>Math.floor(rng()*n)
 let a=deal(1+below(2**50),0,0)
 // the playstyles of a run are shown at its start, so its twin starts from the same ones
 let b=twin(a,1+below(2**50))
 if(seed%2){const s=aboard(seed,2+seed%5,[relic(3,rule(46,1,1)),relic(9,rule(40)),relic(12,rule(6,2))]);[a,b]=[s,twin(s,2**50-seed)]}
 const both=act=>{
  const results=[a,b].map(s=>{try{return {s:act(s)}}catch({message}){return {message,s}}})
  assert.equal(results[0].message,results[1].message)
  if(results[0].message)tally.refused++
  ;[a,b]=results.map(r=>r.s)
 }
 tally.runs++
 alike(a,b,'at the start')
 for(let step=0;step<70&&!['won','lost'].includes(a.phase);step++){
  const draws=[below(31),below(31),below(256)],toss=()=>{const left=[...draws];return n=>left.shift()%n}
  if(['clear','passage'].includes(a.phase)||a.phase==='draft'&&a.reroll&&rng()<.3){
   if(finalFloor(a))break
   // here the hidden part comes out: each run has its own next pack, and one of them is played on in both
   const [mine,yours]=[pack(a),pack(b)]
   tally.packs++;tally.other+=JSON.stringify(mine)!==JSON.stringify(yours)
   both(s=>(offer(s,mine),s))
  }else if(['draft','style'].includes(a.phase)){const at=below(a.choices.length);both(s=>(g.pick(s,s.choices[at]),s))}
  else if(a.phase==='ready'&&sheet(a).veiled){both(s=>g.glimpse(s,toss()));tally.looks++}
  else if(g.secured(a)&&rng()<.7)both(s=>(g.cashOut(s),s))
  else if(a.phase==='ready'){
   const {suits}=sheet(a),picks=[0,1,2].filter(i=>suits[i].open),pick=picks[below(picks.length)]
   a.boost=b.boost=pick;both(s=>g.launch(s,toss()))
  }else{const d=[-1,1,-2,2][below(4)];both(s=>g.shove(s,d));if(g.threatened(a)&&!g.canNudge(a))break}
  tally.moves++
  // one of the two is closed and opened again now and then
  if(rng()<.3)b=g.recover({state:copy(b)})
  alike(a,b,'seed '+seed+' step '+step+' in '+a.phase)
  if(step%9===2&&!['won','lost'].includes(a.phase)){
   const [now,late]=[advice(a,rng,false),advice(b,rng,true)]
   assert.deepEqual(late,now,'advice differs before anything was shown: seed '+seed+' step '+step)
   assert(now.cards.every(([,f])=>f.now!==undefined&&f.after!==undefined));tally.figures+=now.cards.length+now.pairs.length
  }
 }
}
assert(tally.packs>3&&tally.other>tally.packs/2&&tally.looks&&tally.figures>20,JSON.stringify(tally))

// the seed comes back with every move, and a view of a run never needs it
const s=deal(12345,0,0),start=write(read(s.run))
g.pick(s,s.choices[0]);assert.equal(s.run[0],12345)
assert.deepEqual(move('sane',start),start)
for(const seed of [2**53,-1,.5])for(const name of ['sane','report','next','take'])assert.deepEqual(move(name,[seed,...start.slice(1)]),[],name+' takes a seed that no run can have')
console.log('Hidden futures stay hidden',{...tally,ms:Math.round(performance.now()-began)})
