// Saves on a disk that refuses, tears, forgets or stops at any point, and those of older versions
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as d from './src/dealt.js'
import * as g from './src/run.js'
import {practiceRun} from './src/session.js'
import {KEPT,MAIN,SPARE,look,sealed,store} from './src/store.js'
import {aboard,cleared,lost,relic,rule} from './perf/staged.mjs'
import {dated,tape} from './tapes.mjs'
const {offer,pack}=d,{earn,launch,newRun,pick,recover,restore}=g
const copy=x=>JSON.parse(JSON.stringify(x))
const dice=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/2**32}
// A disk that goes wrong at the write with the number at, in one of these ways
function drive(map=new Map(),at=-1,how=''){
 let writes=0,dead=false
 const stop=()=>{dead=true;throw Error('the page is gone')}
 return {
  map,get writes(){return writes},
  getItem(key){if(dead)stop();return map.get(key)??null},
  setItem(key,text){
   if(dead)stop()
   if(writes++!==at)return void map.set(key,text)
   if(how==='refused')throw Error('no room')
   if(how==='forgotten')return
   if(how==='stopped before')stop()
   map.set(key,how.startsWith('torn')?text.slice(0,Math.floor(text.length*.6)):text)
   if(how==='torn and stopped'||how==='stopped after')stop()
  }
 }
}
const ways=['refused','forgotten','torn','torn and stopped','stopped before','stopped after']
const record=state=>({started:true,state:copy(state),choir:true,fast:false,soft:false,next:{seed:77,seen:true},config:{enabled:true,music:true}})
// The same on the disk, where a run of ruleset 3 stands in the words of the release that dealt it
const wrote=state=>({...record(state),state:state.rules===3&&state.run.length%19!==3?{...copy(state),run:dated(state.run)}:copy(state)})
const open=(map,...fault)=>{const disk=drive(map,...fault),s=store(()=>disk);return {disk,s,data:s.load()}}
const back=map=>open(new Map(map)).data

// positions of real runs of every kind, each with the one that follows
const run=aboard(5,3,[relic(3,rule(6)),relic(12,rule(6))]),spun=launch(run,n=>n===256?255:3%n),table=cleared(aboard(6,4,[relic(3,rule(6))]))
offer(table,pack(table))
const taken=copy(table);const next=recover({state:taken});pick(next,next.choices[0])
const older=newRun(400,2),olderSpun=launch(older,n=>n===256?255:5%n)
const pairs=[[run,spun],[table,next],[older,olderSpun],[lost(aboard(9,5,[relic(4,rule(6))])),newRun(900,1)],[newRun(),run]]
// and one step of each kind from whole dealt runs, up to a win at sea, under both of their rulesets
const rulesets=process.argv[2]?[+process.argv[2]]:[3,4]
for(const rules of rulesets){
 const steps=new Map()
 for(const seed of [1675665,2408768]){
  let last=null
  // the tape looks up the goal of each position
  tape({...g,targetFor(s){const now=copy(s);if(last)steps.set(last.stage+last.phase+now.stage+now.phase,[last,now]);last=now;return g.targetFor(s)}},d,seed,rules)
 }
 for(const step of ['1style1ready','1ready1ready','1ready1clear','1clear1draft','1draft1ready','1ready1escape','1escape1ready','1ready1lost','1ready1passage','1passage1draft','1draft2ready','2ready2ready','2ready2won'])assert(steps.has(step),rules+' never '+step)
 pairs.push(...steps.values())
}
for(const rules of rulesets)assert(pairs.filter(([a])=>a.rules===rules).length>12)
for(const [a,b] of pairs)for(const s of [a,b])assert(restore({state:copy(s)}),'a position of the test is refused')

// records of older versions, each with the same position as it is written now
const {rules,style,stage,...first}=newRun()
const early={...first,spins:1,left:4,idx:1,bank:100,prev:{points:100,hit:true,before:{bank:0,left:5,boost:0,last:-1,hit:false}}}
const won={...newRun(0,3),floor:5,rel:['echo','hunt','key','extra','scarab'],left:6,nudges:2,total:12130}
delete won.stage;earn(won,0);won.phase='won'
const kinds={'before styles':early,'practice at sea':practiceRun(3),classic:olderSpun,dealt:spun,'six floors won':won}
// what a release saved, whose lists of words were shorter
const released=rulesets.includes(3)?JSON.parse(readFileSync(new URL('fixtures/dealt3.json',import.meta.url))).saves.map(({state})=>state):[]
for(const [i,state] of released.entries())kinds['released '+i+' '+state.phase]=state
const moved=Object.values(kinds).map(state=>{
 const now=recover({state:copy(state)})
 // a run of the release is written back as it was, so another suit is chosen first
 if(released.includes(state)){assert.deepEqual(wrote(now).state,state);now.boost=(now.boost+1)%3;return [state,now]}
 return [state,JSON.stringify(now)===JSON.stringify(state)?run:now]
})
assert(moved.filter(([,b])=>b!==run).length>=released.length+2)

// every way to go wrong at every write, from the record of an older version and from two copies
const tally={cases:0,old:0,new:0}
for(const [list,starts] of [[pairs,['older','both']],[moved,['older']]])for(const [a,b] of list)for(const start of starts)for(const how of ways)for(let at=0;at<3;at++){
 const map=new Map([[MAIN,JSON.stringify(wrote(a))]])
 if(start==='both'){const {s}=open(map);assert(s.save(record(a)));assert(s.save({...record(a),fast:true}));assert(s.save(record(a)))}
 const {disk,s}=open(map,at,how),before=copy(back(map))
 assert.deepEqual(before,wrote(a))
 const said=s.save(record(b)),kept=s.safe
 assert.equal(said,true)
 const got=back(map),isNew=JSON.stringify(got)===JSON.stringify(wrote(b))
 if(!isNew)assert.deepEqual(got,before,how+' at '+at+' gave neither the old nor the new position')
 if(kept)assert(isNew,'said to be kept, but it is gone')
 if(!how.includes('stopped'))assert.equal(kept,isNew,'the page does not know what is on the disk')
 tally.cases++;tally[isNew?'new':'old']++
 // the page plays on, and the next write that works brings it all back in order
 if(!how.includes('stopped')){
  for(const choir of [false,true])assert(s.save({...record(b),soft:true,choir}))
  assert(s.safe,how+' at '+at)
  assert.deepEqual(back(map),{...wrote(b),soft:true})
  assert.equal(map.get(MAIN),map.get(SPARE))
 }
 // and so does a new page
 const again=open(map);assert(again.s.save(record(newRun(5,5))));assert(again.s.safe)
 assert.deepEqual(back(map),record(newRun(5,5)))
}
assert(tally.old>40&&tally.new>40,JSON.stringify(tally))

// a position that comes back from the disk is the same run: nothing is won twice and it plays on alike
const onward=s=>{const {veiled,suits}=g.sheet(s);s.boost=suits.findIndex(suit=>suit.open);return copy((veiled?g.glimpse:launch)(s,n=>5%n))}
for(const s of pairs.flat().filter(g.isDealt)){
 const map=new Map(),{s:own}=open(map);assert(own.save(record(s)));const again=recover(back(map))
 assert.deepEqual(copy(again),copy(s));assert.deepEqual(copy(recover({state:copy(again)})),copy(s))
 if(s.phase==='ready')assert.deepEqual(onward(again),onward(recover({state:copy(s)})))
}

// a text that was cut or changed anywhere is found out
{
 const text=sealed(JSON.stringify(record(spun)),7,123456),rng=dice(4)
 assert.equal(look(text).kind,2);assert.deepEqual(look(text).data,record(spun))
 for(let n=0;n<text.length;n++)assert.notEqual(look(text.slice(0,n)).kind,2,'cut at '+n)
 for(let n=0;n<text.length;n++){
  const c=String.fromCharCode(32+Math.floor(rng()*94));if(c===text[n])continue
  assert.notEqual(look(text.slice(0,n)+c+text.slice(n+1)).kind,2,'changed at '+n)
 }
 const plain=JSON.stringify(record(spun))
 for(let n=0;n<plain.length;n++)assert.notEqual(look(plain.slice(0,n)).kind,2)
 assert.notEqual(look('{"seal":[2,'+text.slice(11)).kind,2,'a later format')
}

// older versions read the main place and write it without a seal, and that counts
{
 const map=new Map(),{s}=open(map)
 s.save(record(run));s.save(record(spun))
 assert.deepEqual(copy(recover(JSON.parse(map.get(MAIN)))),copy(recover(record(spun))))
 map.set(MAIN,JSON.stringify(record(table)));assert.deepEqual(back(map),record(table))
 const {s:now}=open(map);assert(now.save(record(next)));assert.deepEqual(back(map),record(next))
}

// an older record is read as it stands. Written back it is the same position and wins nothing again
for(const [name,state] of Object.entries(kinds)){
 const text=JSON.stringify(record(state)),map=new Map([[MAIN,text]]),{s,data}=open(map)
 assert.deepEqual(data,JSON.parse(text),name);assert(restore(data),name+' is refused')
 const now=recover(data)
 assert.deepEqual([now.wins,now.best],[state.wins,state.best],name)
 if(name==='six floors won')assert.equal(now.phase,'passage')
 assert(s.save(record(now)));const again=recover(back(map))
 assert.deepEqual(copy(again),copy(now),name);assert.equal(JSON.stringify(record(again)),JSON.stringify(record(now)),name)
 assert.deepEqual(back(map),wrote(now),name)
 assert.equal([...map.keys()].filter(k=>k.startsWith(KEPT)).length,0,name)
 if(released.includes(state)){
  assert.deepEqual(back(map).state,state,name+' is not as the release wrote it');assert.notEqual(again.run.length,state.run.length)
  if(state.phase==='ready')assert.deepEqual(onward(again),onward(recover({state:copy(state)})),name)
  // a page of that release may still be open and write after this one
  const late={...record(state),fast:true};map.set(MAIN,JSON.stringify(late));assert.deepEqual(back(map),late,name)
 }
}
// a list that lost its end may be as long as one of the other kind, and is still no run
for(const state of released.slice(0,6))for(const run of [state.run,recover({state:copy(state)}).run])for(let n=0;n<run.length;n++)assert(!restore({state:{...copy(state),run:run.slice(0,n)}}),state.phase+' cut to '+n+' of '+run.length)

// what these rules can't read stays, letter for letter, before anything takes its place
const half=released.find(s=>s.phase==='draft'),short=(state,n)=>JSON.stringify(record({...copy(state),run:state.run.slice(0,-n)}))
const halves=half?{'a release cut short':JSON.stringify(record(half)).slice(0,700),'as long as a new list':short(half,6),'as long as an old list':short(recover({state:copy(half)}),13)}:{}
for(const [name,text] of Object.entries({
 'later rules':JSON.stringify(record({...copy(spun),rules:99,best:812})),damaged:JSON.stringify(record(spun)).replace('"run":[','"run":[9,'),
 'no record':'hello','no state':'{"started":true}','null state':'{"state":null}',cut:sealed(JSON.stringify(record(spun)),3,4).slice(0,300),...halves
})){
 const kept=map=>[...map].filter(([k])=>k.startsWith(KEPT)).map(([,v])=>v)
 for(const how of ['',...ways])for(let at=0;at<3;at++){
  const map=new Map([[MAIN,text]]),{s,data}=open(map,how?at:-1,how)
  if(name==='later rules')assert.equal(recover(data).best,812)
  assert.equal(s.note,'Your saved run can’t be read. A copy of it is kept.')
  recover(data);s.save(record(run))
  if(map.get(MAIN)!==text)assert.deepEqual(kept(map),[text],name+' lost by '+how+' at '+at)
  if(!how){assert(s.safe);assert.deepEqual(back(map),record(run))}
  const again=open(map);again.s.save(record(next));assert.deepEqual(back(map),record(next));assert(kept(map).includes(text),name)
 }
}

// two pages with the same run: the one that missed a write changes nothing and is told so
{
 const map=new Map(),one=open(map),two=open(map)
 assert(one.s.save(record(run)));assert.equal(two.s.save(record(older)),false)
 assert.deepEqual(back(map),record(run))
 const three=open(map),four=open(map),before=new Map(map)
 assert(four.s.save(record(spun)));const after=new Map(map)
 for(let i=0;i<3;i++)assert.equal(three.s.save(record(table)),false)
 assert.deepEqual(map,after);assert.notDeepEqual(before,after)
 // the other page writes just after this one did, before it could look
 const map2=new Map(),race=drive(map2),late=store(()=>race),other=()=>{const {s}=open(map2);assert(s.save(record(older)))}
 late.load();assert(late.save(record(run)))
 const own=race.setItem;race.setItem=(k,v)=>{own(k,v);race.setItem=own;other()}
 assert(late.save(record(spun)));assert.equal(late.safe,false);assert.equal(late.save(record(spun)),false);assert.deepEqual(back(map2),record(older))
 // the same from an older version, which only knows the main place
 const map3=new Map(),shared=drive(map3),page=store(()=>shared),plain=JSON.stringify(record(older)),put=shared.setItem
 page.load();assert(page.save(record(run)))
 shared.setItem=(k,v)=>{put(k,v);if(k===MAIN)map3.set(MAIN,plain)}
 page.save(record(spun));shared.setItem=put
 assert.equal(page.save(record(table)),false);assert.deepEqual(back(map3),record(older))
 // a page that has nothing new to say may stay
 assert(three.s.save(three.data))
}

// a save that was cut short is finished by the next page, also when it goes back a position.
// The disk is told to write things down once for every position that is new
{
 const map=new Map(),{s}=open(map);let told=0
 assert(s.save(record(run)));open(map,1,'stopped before').s.save(record(spun))
 assert.deepEqual(back(map),record(spun));assert.deepEqual(JSON.parse(map.get(MAIN)).state,copy(run))
 const next=store(()=>drive(map),()=>{told++});next.load()
 assert(next.save(record(run)));assert.deepEqual(back(map),record(run));next.save(record(run));next.save(record(spun));assert.equal(told,2)
}

// one case can't be told from a save cut short: an older version writes the very text that the last
// save took the place of. Only a setting that is turned back can do that
{
 const map=new Map([[MAIN,JSON.stringify(record(run))]]),{s}=open(map)
 assert(s.save({...record(run),soft:true}));map.set(MAIN,JSON.stringify(record(run)))
 assert.deepEqual(back(map),{...record(run),soft:true})
}

// any mix of pages, failing writes and older versions gives the position before or the wanted one
{
 const rng=dice(11),any=list=>list[Math.floor(rng()*list.length)],told=JSON.stringify,seen={kept:0,not:0,stale:0,older:0,same:0}
 for(let round=0;round<60;round++){
  const states=Array.from({length:10},()=>any(pairs.flat())),map=new Map();let pages=[],at=told(null)
  for(let i=0;i<25;i++){
   const luck=rng(),now=()=>told(back(map))
   if(luck<.08){const text=told({...record(any(states)),next:{seed:round*25+i+1,seen:false}});map.set(MAIN,text);seen.older++;assert.equal(now(),text);at=text;continue}
   if(!pages.length||luck<.25){pages=[...pages.slice(-2),open(map,Math.floor(rng()*4),any([...ways,'fine']))];pages.at(-1).last=told(pages.at(-1).data);assert.equal(pages.at(-1).last,at);continue}
   const page=any(pages),state=any(states),soft=rng()<.5,want=told({...wrote(state),soft}),before=new Map(map),good=page.s.save({...record(state),soft}),after=now()
   if(!good){seen.stale++;assert.deepEqual(map,before);pages.splice(pages.indexOf(page),1)}
   // a page that says what it said last may stay, and changes no position
   else if(want===page.last){seen.same++;assert.equal(after,at)}
   else if(page.s.safe){seen.kept++;page.last=want;assert.equal(after,want)}
   else{seen.not++;assert(after===at||after===want,'neither the old nor the new position')}
   at=after
  }
 }
 assert(Object.values(seen).every(n=>n>15),told(seen))
}

// storage that is switched off, or has no room from the start: play goes on and the page knows
{
 const off=store(()=>{throw Error('SecurityError')})
 assert.equal(off.load(),null);assert.equal(off.safe,false);assert(off.save(record(run)));assert.equal(off.safe,false)
 const full={getItem:()=>null,setItem(){throw Error('QuotaExceededError')}},s=store(()=>full)
 assert.equal(s.load(),null);assert(s.safe);assert(s.save(record(run)));assert.equal(s.safe,false);assert(s.save(record(spun)))
 assert.match(s.note,/can’t be saved here/);assert.equal(open(new Map()).s.note,'')
}

// a run that is cut off at any write and goes on from the disk ends with the same chips, never more
{
 const play=(crash,how)=>{
  const map=new Map();let writes=0,pages=0,s=null,state=null
  const turn=()=>{
   if(!s){
    pages++
    s=store(()=>({getItem:k=>map.get(k)??null,setItem(k,v){
     if(writes++===crash){if(how==='after')map.set(k,v);s=null;throw Error('gone')}
     map.set(k,v)
    }}))
    const data=s.load();state=data?recover(data):aboard(8,2,[relic(3,rule(6))])
   }
   return s
  }
  for(let guard=0;guard<60;guard++){
   turn()
   if(state.phase!=='ready'&&state.phase!=='chance'||!state.left&&state.phase==='ready')break
   if(state.phase!=='ready')break
   const to=launch(state,n=>n===256?255:(state.spins*5+3)%n),own=s
   own.save(record(to));if(s!==own){s=null;continue}
   state=to
  }
  turn()
  return {bank:state.bank,total:state.total,spins:state.spins,phase:state.phase,pages,writes}
 }
 const plain=play(-1,'');assert(plain.spins>3&&plain.writes>=8)
 for(let at=0;at<plain.writes;at++)for(const how of ['before','after']){
  const got=play(at,how);assert.equal(got.pages,2)
  assert.deepEqual([got.bank,got.total,got.spins,got.phase],[plain.bank,plain.total,plain.spins,plain.phase],how+' write '+at)
 }
}
console.log('Saves come back whole',tally)
