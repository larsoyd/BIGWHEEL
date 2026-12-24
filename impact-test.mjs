import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {payoutCues} from './src/payoutSound.js'
import {chainPlan,example} from './src/chain.js'
import {awardCues} from './src/awardCues.js'
import {tally} from './src/tally.js'
import {thresholds} from './src/milestones.js'

const clips=JSON.parse(readFileSync('art/impact.json'))
let end=0
for(const [at,duration] of Object.values(clips)){
 assert(at>=end && duration>.1)
 end=at+duration
}
for(const [i] of thresholds.entries())assert(clips['diamond'+i])
for(const name of ['key','punch','vault','nova','clear'])assert(clips[name])
for(const fast of [true,false])for(const soft of [true,false]){
 const chain=chainPlan(example(),fast)
 for(const amount of [25,300,500,2499,2500,3200]){
  const plan=tally(amount,fast,soft)
  const mix=show=>payoutCues(plan,chain,show).filter(e=>e.bank==='impact')
  const hits=mix({kind:'royal',big:true,jackpot:true,choir:true})
  assert.deepEqual(hits,mix({kind:'royal',big:true,jackpot:true,choir:false}))
  assert.deepEqual(mix({kind:'out',big:true}),[])
  for(const hit of hits)assert(clips[hit.sample]&&hit.gain>0&&hit.rate>0)
  const steps=hits.filter(e=>e.at<chain.length)
  assert.deepEqual(steps.map(e=>e.at),chain.steps.map(s=>s.at+s.duration*.156))
  assert(hits.some(e=>e.at===chain.length))
  const nova=hits.filter(e=>e.sample==='nova')
  assert.equal(nova.length,Number(amount>=2500))
  if(nova.length){
   const events=[],light=awardCues(id=>events.push(id),0,plan,chain.steps,false)
   light(nova[0].at-.001)
   assert(!events.includes('nova'))
   light(nova[0].at+.001)
   assert.equal(events.at(-1),'nova')
  }
  // Keep the impact voices independent of the number of score ticks.
  assert(hits.length<=chain.steps.length+3)
 }
}
console.log('Impact bank, chain strikes, choir independence and Supernova sync passed.')

import {createHash} from 'node:crypto'
import {drawerTime,drawerSample,sounds} from './src/tally.js'
// every sample asked for by name is in its bank, hits for both stages
{
 const file={impact:'impact',landing:'landing',foil:'foil',switch:'press',loss:'loss',chimes:'milestones',deck:'cues'},code=readFileSync('src/audio.js','utf8')
 let asked=0
 for(const [,bank,id] of code.matchAll(/shot\('(\w+)',(.*?),(?:at|t|origin|ctx|end|start)\b/g))for(const [,name] of id.matchAll(/(?<!=)'(\w+)'/g)){
  if(!file[bank]||id.includes("'"+name+"'+"))continue
  const map=JSON.parse(readFileSync('art/'+file[bank]+'.json'));asked++
  assert(map[name],bank+' has no '+name)
  if(bank==='impact'&&!['stop','unlock'].includes(name))assert(map['sea-'+name],'the sea has no '+name)
 }
 assert(asked>=15,'asked='+asked)
 assert(/shot\('impact','prize'/.test(code),'gold in a pack shares the hit of a jackpot')
 assert(/shot\('switch','nudge'/.test(code),'a nudge has no click of its own')
}
// A hit is stored with room above it, and the game gives it its level back
{
 const file={impact:'impact',foil:'foil',switch:'press',loss:'loss',meter:'counter',deck:'cues',ui:'feedback'},lift=JSON.parse(readFileSync('art/lift.json')),code=readFileSync('src/audio.js','utf8')
 assert.deepEqual(Object.keys(lift).sort(),[...Object.keys(file),'cannon'].sort())
 assert(/gain\*=lift\[bank\]\?\.\[sample\]\?\?1/.test(code),'the game leaves the hits at the level they are stored at')
 for(const [bank,levels] of Object.entries(lift)){
  const map=file[bank]?JSON.parse(readFileSync('art/'+file[bank]+'.json')):{0:[0,1]}
  for(const [id,up] of Object.entries(levels)){
   assert(map[id],bank+' has a level for '+id+' and no such sound')
   assert(up>=1&&up<=1.52,bank+' '+id+' plays at '+up+' times its height')
   const twin=id.startsWith('sea-')?id.slice(4):'sea-'+id
   if(map[twin])assert(Math.abs(20*Math.log10(levels[twin]/up))<1.5,bank+' '+id+' and '+twin+' differ in level, '+up+' and '+levels[twin])
  }
 }
}
const bells=JSON.parse(readFileSync('art/milestones.json'))
const meter=JSON.parse(readFileSync('art/counter.json'))
const credits=readFileSync('sound/CREDITS.txt','utf8')
const takes=readFileSync('sound/foley/SHA256SUMS.txt','utf8').trim().split('\n')
assert(takes.length>=20)
for(const line of takes){
 const [hash,path]=line.split('  ')
 assert.match(path,/^sound\/foley\/\d+\.mp3$/)
 assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),hash)
 assert(credits.includes('/sounds/'+path.split('/').pop().split('.')[0]+'/'))
}
for(const id of [452572,584168,542568,637736,450270,353233])assert(takes.some(line=>line.endsWith('/'+id+'.mp3')))
for(const name of ['key','punch','match','vault','prize','nova','clear','link0','link1','diamond0','diamond1','diamond2','diamond3']){
 assert(clips['sea-'+name],'the sea has no '+name)
}
assert(clips.stop&&clips.unlock)
// every size of win has a hit of its own, a relic chain keeps the light ones
{
 const none={steps:[],length:0},chain=chainPlan(example())
 const hit=(amount,show)=>payoutCues(tally(amount),none,{kind:'',choir:true,...show}).filter(c=>c.bank==='impact').map(c=>c.sample).join()
 assert.deepEqual([hit(25),hit(150),hit(150,{kind:'match',match:true}),hit(300,{kind:'match',match:true,big:true}),hit(500,{kind:'royal',big:true,jackpot:true}),hit(3200,{kind:'royal',big:true})],
  ['key','punch','match','vault','vault','unlock,nova'])
 const links=payoutCues(tally(25),chain,{kind:''}).filter(c=>c.bank==='impact').map(c=>c.sample)
 assert.deepEqual(links,[...chain.steps.map((_,i)=>i?'link1':'link0'),'key'])
}
assert(clips.nova[1]>clips.vault[1]&&clips.vault[1]>clips.punch[1])
assert(meter.slice(0,8).every(([,d])=>d<.08))
assert.equal(new Set(meter.slice(0,8).map(([a])=>a)).size,8)
for(const sea of [false,true])for(const fast of [true,false])for(const soft of [true,false]){
 for(const amount of [1,25,150,500,3200]){
  const plan=tally(amount,fast,soft)
  const chain=chainPlan(example(),fast)
  const show={big:amount>=300,kind:amount>=500?'royal':'',jackpot:amount===500,choir:true}
  for(const variation of [0,1,2]){
   const cues=payoutCues(plan,chain,show,variation,sea)
   const answer=cues.filter(c=>c.bank==='chimes')
   assert.equal(answer.length,amount===3200?4:amount===500?3:0)
   for(const [i,note] of answer.entries()){
    assert.equal(note.sample,(sea?'sea-':'')+'rise'+i)
    assert(bells[note.sample]&&note.rate===1&&note.gain<.5)
    assert(plan.ticks.some(t=>Math.abs(chain.length+t.at-note.at)<1e-6))
    if(i)assert(note.gain>answer[i-1].gain&&note.at>answer[i-1].at)
   }
   for(const override of [{marked:true},{choir:false},{kind:'out'}]){
    assert(!payoutCues(plan,chain,{...show,...override},variation,sea).some(c=>c.bank==='chimes'))
   }
   const at=chain.length+drawerTime(plan)
   const deposits=cues.filter(c=>Math.abs(c.at-at)<.001)
   assert.equal(deposits.length,1)
   assert.equal(deposits[0].bank,'meter')
   assert.equal(deposits[0].sample,drawerSample(variation,sea,plan.rank))
   assert.equal(deposits[0].rate,1)
   const slides=cues.filter(c=>c.bank==='meter'&&[13,22,23].includes(c.sample))
   assert.equal(slides.length,Number(!soft))
   for(const slide of slides){
    assert(slide.rate>.80&&slide.rate<1.21)
    assert(Math.abs(slide.at+meter[slide.sample][1]/slide.rate-chain.length-plan.arrive)<.0001)
   }
   const runs=cues.filter(c=>c.bank==='meter'&&c.sample>=24)
   assert.equal(runs.length,Number(amount>=500))
   for(const run of runs){
    assert(run.rate>=.9&&run.rate<=1.16)
    assert(run.at+meter[run.sample][1]/run.rate<=chain.length+plan.end+.0001)
   }
   const teeth=cues.filter(c=>c.bank==='meter'&&c.sample<8)
   assert.equal(teeth.length,plan.ticks.length)
   assert.equal(new Set(teeth.slice(0,8).map(c=>c.sample)).size,Math.min(8,teeth.length))
   assert(teeth.every((c,i)=>c.at===chain.length+plan.ticks[i].at&&c.rate>=.95&&c.rate<=1.05))
   assert(cues.every(c=>c.bank!=='meter'||meter[c.sample]))
   assert(!cues.some(c=>c.bank==='impact'&&c.at>=chain.length+plan.arrive))
   assert(!cues.some(c=>c.bank==='deck'&&['slam','small','rain'].includes(c.sample)))
   assert.equal(cues.some(c=>c.bank==='anthem'),amount>=500)
   assert(!payoutCues(plan,chain,{...show,choir:false}).some(c=>c.bank==='anthem'))
   assert(!payoutCues(plan,chain,{kind:'out'}).some(c=>c.bank==='meter'))
   assert(sounds(plan,variation,sea).length<=plan.ticks.length+Math.ceil(plan.ticks.length/4)+5)
  }
 }
}
console.log('CC0 source integrity, eight teeth, bounded counting rates and single final drawer passed on both stages.')

// Prize size must change the actual throw, independently of the choir and
// of the two small drawer variations. A louder copy cannot pass this test.
for(const sea of [false,true]){
 const throws=[25,150,500,3200].map(amount=>{
  const plan=tally(amount)
  const last=sounds(plan,0,sea).at(-1)
  assert.equal(last.at,drawerTime(plan))
  assert.equal(last.sample,drawerSample(0,sea,plan.rank))
  assert(meter[last.sample])
  return last.sample
 })
 assert.equal(new Set(throws).size,4)
 for(let i=1;i<throws.length;i++)assert(meter[throws[i]][1]>meter[throws[i-1]][1])
}

// Follow the wheel's reveal clock even after a multi-relic introduction.
// Locks, counted deposits, and the choir are independent of the new tail.
import {novaTime} from './src/awardCues.js'
const motion = JSON.parse(readFileSync('art/landing.json'))
const named = ['chip0','chip1','chip2','raise0','raise1','match','big','vault','nova','step0','step1','step2','step3']
assert.equal(Object.keys(motion).length,2*named.length+1)
let position=0
for(const [at,duration] of Object.values(motion)){
 assert(at>=position+.05&&duration>.28)
 position=at+duration
}
assert(position<30)
for(const id of named)assert(motion[id]&&motion['sea-'+id])
for(const fast of [false,true])for(const soft of [false,true])for(const sea of [false,true]){
 for(const chain of [chainPlan(example(),fast),chainPlan(null,fast)]){
  const table=[
   [25,'','chip0'],[75,'','chip1'],[75,'','chip2'],[100,'','raise0'],[150,'','raise1'],
   [150,'match','match'],[300,'match','big'],[500,'royal','vault'],[3200,'royal','nova']
  ]
  for(const [amount,kind,expected] of table){
   const plan=tally(amount,fast,soft)
   const variant=Number(expected.at(-1))||0
   const show={kind,big:amount>=300,jackpot:amount===500,match:kind==='match'}
   const run=override=>payoutCues(plan,chain,{...show,...override},variant,sea)
   const layers=override=>run(override).filter(c=>c.bank==='landing')
   const cues=layers({choir:true})
   assert.deepEqual(cues,layers({choir:false}))
   assert.deepEqual(layers({kind:'out'}),[])
   assert.equal(cues.length,chain.steps.length+1)
   assert(cues.every(c=>motion[(sea?'sea-':'')+c.sample]&&c.rate===1&&c.gain>0))
   assert(!run({}).some(c=>c.bank==='match'))
   chain.steps.forEach((step,i)=>{
    assert.equal(cues[i].at,step.at+step.duration*.156)
    assert.equal(cues[i].sample,'step'+i)
   })
   const cue=cues.at(-1)
   assert.equal(cue.sample,expected)
   assert.equal(cue.at,chain.length+(plan.rank===7?novaTime(plan):0))
   assert(cue.at+motion[expected][1]>chain.length+plan.hold+.16)
   assert.equal(run({}).filter(c=>Math.abs(c.at-chain.length-drawerTime(plan))<1e-6).length,1)
  }
 }
}
console.log('Sustained wheel releases, escalating links, stage variants and silent loss path passed.')

// All four ranks have a recorded, stage-tuned phrase. Keep it at the
// animation hit, independent of the travel speed or the slot on the table.
import {dealPlan} from './src/deal.js'
const foil=JSON.parse(readFileSync('art/foil.json'))
for(const fast of [true,false])for(const soft of [true,false]){
 for(const [rank,id] of ['cherry','wild','elixir','scarab'].entries()){
  const {cards,cues}=dealPlan([id,id,id],fast,soft)
  const name=['common','rare','epic','gold'][rank]
  assert(foil[name]&&foil['sea-'+name])
  const strikes=cues.filter(e=>e.sample===name)
  assert.equal(strikes.length,3)
  assert.deepEqual(strikes.map(e=>e.at),cards.map(c=>c.hit))
  assert(strikes.every(e=>e.rate===1))
 }
}
for(const prefix of ['','sea-']){
 const positions=['gold','gold2','gold3'].map(id=>foil[prefix+id][0])
 assert.equal(new Set(positions).size,3)
}
for(const line of readFileSync('sound/stems/SHA256SUMS.txt','utf8').trim().split('\n')){
 const [hash,path]=line.split('  ')
 assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),hash)
}
console.log('All card ranks have stage-specific bells on the visual hit at every speed.')
