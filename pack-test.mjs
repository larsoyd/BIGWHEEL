import {readFileSync as read,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {energy,thresholds,layers,gains} from './src/energy.js'
import {dealPlan,previewHand} from './src/deal.js'
import {rarity,gifts,pick,draft,newRun} from './src/run.js'
const ranks=['common','rare','epic','gold']
const pool=ranks.map((_,r)=>gifts.filter(([id])=>rarity(id)===r).map(([id])=>id))
const bank=JSON.parse(read('art/foil.json'))
assert.deepEqual(previewHand.map(rarity),[0,2,3])
let checked=0
for(let n=0;n<64;n++)for(const fast of [true,false])for(const soft of [true,false]){
 const hand=[0,1,2].map(i=>pool[(n>>(2*i))&3][i])
 const {cards,cues,unlock}=dealPlan(hand,fast,soft)
 assert.equal(cues[0].sample,'peel')
 assert.equal(cues.filter(x=>x.sample==='lift').length,cards.filter(c=>c.gold).length)
 assert.equal(cues.filter(x=>x.sample==='flip').length,3)
 for(const cue of cues){
  assert(bank[cue.sample]&&bank[cue.sample][1]>0)
  assert(cue.at>=0&&cue.at<unlock&&cue.rate>0)
 }
 for(const [i,c] of cards.entries()){
  assert.equal(c.id,hand[i])
  assert(c.charge>(i?cards[i-1].stop:0))
  assert(c.start<c.hit&&c.hit<c.stop&&c.stop<unlock)
  assert(cues.some(q=>q.sample===ranks[rarity(c.id)]&&q.at===c.hit))
  if(c.gold){
   assert(c.charge<c.start)
   assert(cues.some(q=>q.sample==='lift'&&q.at===c.charge))
  }else assert.equal(c.charge,c.start)
 }
 checked++
}
assert.equal(layers.length,gains.length)
assert.deepEqual(thresholds,[400,1500,3600,7200])
for(const [i,n] of thresholds.entries()){
 assert.equal(energy({bank:1,total:n-2}),i)
 assert.equal(energy({bank:1,total:n-1}),i+1)
 assert.equal(energy({bank:0,total:n}),i+1)
 const s={...newRun(),bank:n,phase:'clear'}
 draft(s,()=>.75);pick(s,s.choices.find(id=>id!=='vip'))
 assert.equal(s.total,n);assert.equal(s.bank,0);assert.equal(energy(s),i+1)
}
const vip={...newRun(),bank:1400,phase:'draft',choices:['vip','key','double']}
pick(vip,'vip');assert.equal(vip.total+vip.bank,1550);assert.equal(energy(vip),2)
for(const [name,,,vertices,indices] of JSON.parse(read('art/strip.json')).frames){
 const b=read('art/'+name+'.bin')
 assert.equal(b.length,vertices*10+indices*4)
 for(let i=0;i<indices;i++)assert(b.readUInt32LE(vertices*10+i*4)<vertices)
}
for(const name of layers)assert(statSync('art/'+name+'.mp3').size>10000)
console.log(checked+' packs passed for every rarity order, speed and motion setting. Run score continuity, audio banks and skyline indices passed.')
