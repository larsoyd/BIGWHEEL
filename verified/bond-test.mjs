import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {entryWords,guess,listWords,move,orders,read,readCards,readTies,report,story,tiesWords,write} from '../src/wire.js'
import {goals as casino} from '../src/run.js'
import {charts} from '../src/blacktide.js'

// What a card brings to a payout because of an owned one, against a search of real spins
const part=+process.argv[2]||0
const goals=[...casino,...charts.map(c=>c.goal)].with(2,1500)
const base=ask(orders.base),fresh=read(ask(orders.deal,1,base)),blank={k:0,rank:0,face:0,parts:[]}
const deal=(seed,k)=>{const words=ask(orders.card,base,seed,k);return words.length?readCards([1,...words])[0]:null}
const has=(card,...acts)=>card.parts.some(p=>acts.includes(p.does))
const wins={pairs:0,up:0,down:0,none:0,landings:0,nudges:0,late:0,odds:0,crowds:0}

// A floor that starts with these cards and this entry, as the rules open it
function opened(entry,build){
 const run={...fresh,stage:1,entry,build,offers:[],lives:1,play:{...fresh.play,phase:6}}
 const words=move('rise',write(run))
 assert(words.length)
 return {run:read(words),seen:report(words)}
}
// One of the builds at a moment of the floor, with all that a screen would show of it
function poised(side,now){
 const play={...side.run.play,now,before:now,rest:0,phase:0,fate:0},words=write({...side.run,play})
 return {now,words,seen:report(words),spent:write({...side.run,play:{...play,now:{...now,nudges:Math.max(0,now.nudges-1)}}})}
}
function land({words,seen},pick,wedge){
 const roll=seen.odds.slice(0,wedge).reduce((a,b)=>a+b,0)
 return move('spin',seen.veiled?move('look',words,{a:roll}):words,{a:roll,b:roll,pick})
}
// The bank after a landing, through a real spin, or nothing if this build can't come to it
function spin(at,pick,wedge,nudged,sample){
 if(!at.now.left||at.seen.skulls>>wedge&1||!at.seen.suits[pick].open||!(nudged?at.now.nudges:at.seen.odds[wedge]))return null
 if(!nudged){
  const {play}=read(land(at,pick,wedge))
  assert.equal(play.rest,1)
  return play.now
 }
 const t=guess(at.spent,wedge,pick,true),sum=does=>Math.min(10,t.parts.reduce((n,p)=>n+(p.does===does?p.amount:0),0))
 const {bank}=at.now,fine=t.parts.reduce((n,p)=>n+(p.does===22?p.amount:0),0)
 const after=Math.max(0,bank+t.points/25+Math.floor(bank*sum(13)/10)-fine-Math.floor(bank*sum(23)/10))
 // a real nudge ends the same, where the floor goes on long enough for one
 if(sample)for(const right of [1,0]){
  const from=wedge+(right?15:1)&15
  if(!at.seen.odds[from]||at.seen.skulls>>from&1)continue
  const next=land(at,pick,from),on=(read(next).play.wedge+(right?1:15)&15)===wedge?move('nudge',next,{a:right,b:1}):[]
  if(on.length){assert.equal(read(on).play.now.bank,after);wins.nudges++}
 }
 return {bank:after}
}
// The pair alone picks its landing, among those where the whole run agrees with it
function search(entry,build,i,j){
 const sides=[0,1,2,3,4,5].map(k=>opened(entry,build.map((c,n)=>n===j&&k%2||n===i&&(k===2||k===3)||k<4&&n!==i&&n!==j?blank:c)))
 // what shows on a floor's spins as they are, and with one landing before them as well
 const best=[0,0],plain=[0,0],ways=[new Set,new Set]
 for(let before=0;before<22;before++)for(let turn=0;turn<5;turn++){
  const bank=Math.floor(entry.aim*turn/24)*4
  let from=sides.map(({run,seen})=>({...run.play.now,turn,beat:turn,left:Math.max(0,run.play.now.left-turn*seen.pace),bank,nudges:turn===3?0:run.play.now.nudges})),ahead=0
  if(before){
   const first=from.map((m,k)=>poised(sides[k],m)),pick=Math.floor((before-1)/7),wedge=(before-1)%7
   from=first.map(at=>spin(at,pick,wedge,false))
   if(from.some(m=>!m))continue
   ahead=story(land(first[4],pick,wedge)).hit?1:2
   from=from.map(m=>({...m,bank}))
  }
  const at=from.map((m,k)=>poised(sides[k],m))
  for(let code=0;code<96;code++){
   const to=[]
   for(let k=0;k<6;k++){const m=spin(at[k],Math.floor(code/16)%3,code%16,code>=48,(code+turn+before)%7===0);if(!m)break;to.push(m.bank)}
   if(to.length<6)continue
   wins.landings++
   // never more than the card itself changes, and never more than the two do beyond each alone
   const gap=to[0]+to[3]-to[1]-to[2],own=to[0]-to[1],way=[from[0].turn,Math.floor(code/16)%3,+(code>=48),ahead,to[4]*25,to[5]*25].join()
   for(const [d,more] of [Math.min(gap,own),Math.min(-gap,-own)].entries()){
    if((to[4]-to[5])*(d?-1:1)<=0)continue
    if(!before&&more>plain[d])plain[d]=more
    if(more>best[d]){best[d]=more;ways[d].clear()}
    if(more&&more===best[d])ways[d].add(way)
   }
  }
 }
 return {best,plain,ways}
}
const rule=(does,size,...facts)=>({needs:facts.reduce((a,b)=>a+2**b,0),counts:0,does,size})
const made=(k,...parts)=>({k,rank:0,face:k%72,parts})
const [ADD,TIMES,YIELD,SNAG,BLUR,SHUN,PACE,BAR,OPENS]=[1,3,13,24,29,45,66,67,29]
// A wedge that a skull covers on the first spin and that no open wedge is like
function covered(entry){
 const {faces,kinds,skulls}=opened(entry,[made(100,rule(ADD,1,0))]).seen
 const like=(a,b)=>faces[a]===faces[b]&&(kinds[a]&kinds[b])===kinds[a]
 for(let i=0;i<16;i++){
  const number={25:30,50:40,75:8}[faces[i]]
  if(skulls>>i&1&&number&&!faces.some((_,j)=>like(i,j)&&!(skulls>>j&1)))return [number,...[2,4,8].flatMap((suit,n)=>kinds[i]===suit?[4+n]:[])]
 }
 return null
}
// Pairs that only pay together after a nudge, after another landing, on wedges that are gone and so on
const crafted=[
 ['nudged hearts',[ADD,8,1,4,8,17],[TIMES,2,1,4,8,17]],['in a row',[ADD,4,18],[TIMES,2,18]],['after a miss',[ADD,4,27],[TIMES,2,27]],['with another suit after a miss',[ADD,4,10,27],[TIMES,2,10,27]],
 ['on wedges that only a nudge reaches',[ADD,8,4,8],[TIMES,2,4,8],rule(SHUN,1,4,8)],
 ['on wedges that nothing reaches',[ADD,8,4,8],[TIMES,2,4,8],rule(SHUN,1,4,8),rule(SNAG,1,OPENS)],['with the last nudge',[ADD,8,17,24],[TIMES,2,17,24]],['with no nudge left',[ADD,8,12+3,24],[TIMES,2,14,24]],
 ['with a suit that is shut',[ADD,8,11],[TIMES,2,11],rule(BAR,1,OPENS)],['through a bank that is the same for all',[ADD,8,1],[YIELD,3,18]],
 ['on hearts after another suit',[ADD,8,1,4,8,10],[TIMES,2,1,4,8,10]],
 ['on a last spin that is the third',[ADD,8,13,16],[TIMES,2,13,16],rule(PACE,1,OPENS)],
 ['on a fourth spin that never comes',[ADD,8,32],[TIMES,2,32],rule(PACE,1,OPENS)],['after a first spin that counts as a miss',[ADD,4,27],[TIMES,2,27],rule(BLUR,1,12)],['on a skull',null,null]
]
const high=[17,30,41,49,58,66],low=[2,7,11,19,26,33]
const started=performance.now()
function compare(entry,list,name){
 const at=list.length-1,alone=at===1,{best,plain,ways}=search(entry,list,0,at),said=readTies(ask(tiesWords(entry,list,at)))
 // both cards, without the first, without the second, and without either
 const [both,one,other,none]=[[],[0],[at],[0,at]].map(gone=>ask(orders.odds,entryWords(entry),listWords(list.map((c,i)=>gone.includes(i)?blank:c)))[0])
 assert.deepEqual(said.map(t=>t.i),list.slice(1).map((_,i)=>i))
 assert.equal(said[0].gain,both-one-other+none,name+' changes the odds')
 wins.odds+=!!said[0].gain
 for(const [d,up] of [[0,true],[1,false]]){
  const tie=said[0][up?'up':'down'],what=name+(up?' helps':' harms')
  // what the other cards remember from earlier spins is not looked for
  if(!tie){wins.none++;assert.equal(alone?best[d]:plain[d],0,what+' and was missed');continue}
  if(alone)assert.equal(tie.gap,best[d]*25,what)
  else assert(tie.gap>=plain[d]*25&&tie.gap<=best[d]*25,what+' '+tie.gap+' of '+plain[d]*25+' to '+best[d]*25)
  if(tie.gap===best[d]*25)assert(ways[d].has([tie.turn,tie.pick,tie.nudged,tie.before,...tie.all].join()),what+' somewhere else')
  const [both,one,other,none]=tie.after
  assert.equal(up?Math.min(both-one,both+none-one-other):Math.min(one-both,one+other-both-none),tie.gap,what)
  assert((tie.all[0]-tie.all[1])*(up?1:-1)>0,what)
  // what is told of the landing is the payout that the run really gets there
  if(!list.some(c=>has(c,38,YIELD,22,23)))assert.equal(Math.max(0,tie.points),tie.all[0]-tie.bank,what)
  if(!alone)wins.crowds++
  if(tie.before)wins.late++
  wins[up?'up':'down']++
 }
 wins.pairs++
 return best
}
if(!part)for(const [name,a,b,...more] of crafted){
 let entry={...fresh.entry,held:1},one=a,two=b
 for(let site=0;!one;site++){
  assert(site<12,'every covered wedge has an open twin')
  entry={...entry,site,aim:goals[site]/25}
  const facts=covered(entry)
  if(facts)[one,two]=[[ADD,8,12,...facts],[TIMES,2,12,...facts]]
 }
 const [helps]=compare(entry,[made(100,rule(...one),...more),made(1,rule(...two))],'a pair '+name)
 console.log('[bond] pair "'+name+'" gains='+helps*25)
 assert.equal(helps>0,!/nothing|shut|same|never|skull/.test(name),name)
}
else for(let n=0;n<6;n++){
 const seed=part*50+n+1,run=read(ask(orders.deal,seed,base)),site=(seed*5+n)%12
 const places=site>5?high:low,a=n%3?deal(seed,places[n]):run.offers[0],b=deal(seed,places[(n+2)%6])
 // what is spent between floors or keeps a first payout is no part of a single landing
 if([a,b].some(c=>!c||has(c,38,19,71)))continue
 // a floor counts the relics after the first card and those that carry a cost
 const over=list=>({...run.entry,site,aim:goals[site]/25,held:list.length-1,scars:list.filter(c=>c.parts.some(p=>p.does>19&&p.does<32||p.does>63&&p.does<80)).length})
 compare(over([a,b]),[a,b],'the pair of seed '+seed+' on floor '+(site+1))
 // the same two among other cards, as they are in a run
 const more=[places[(n+3)%6],places[(n+4)%6]].map(k=>deal(seed,k)).filter(c=>c&&!has(c,38,19,71))
 if(more.length)compare(over([a,...more,b]),[a,...more,b],'the pair of seed '+seed+' among others')
}
assert(wins.up+wins.down)
console.log('[bond] '+Object.entries(wins).map(([k,v])=>k+'='+v).join(' ')+' ms='+Math.round(performance.now()-started))
