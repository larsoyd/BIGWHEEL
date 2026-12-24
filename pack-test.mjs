import {readFileSync as read,statSync} from 'node:fs'
import assert from 'node:assert/strict'
import {energy,thresholds,layers,gains} from './src/energy.js'
import {dealPlan,previewHand} from './src/deal.js'
import {openPack} from './src/pack.js'
import {rarity,gifts,pick,draft,newRun} from './src/run.js'
const ranks=['common','rare','epic','gold']
const pool=ranks.map((_,r)=>gifts.filter(([id])=>rarity(id)===r).map(([id])=>id))
const bank=JSON.parse(read('art/foil.json'))
const isDraw=cue=>/^flip[23]?$/.test(cue.sample)
assert.deepEqual(previewHand.map(rarity),[0,2,3])
let checked=0
for(let n=0;n<64;n++)for(const fast of [true,false])for(const soft of [true,false]){
 const hand=[0,1,2].map(i=>pool[(n>>(2*i))&3][i])
 const {cards,cues,unlock}=dealPlan(hand,fast,soft)
 assert.equal(cues[0].sample,'peel')
 assert.equal(cues.filter(x=>x.sample==='lift').length,cards.filter(c=>c.gold).length)
 const draws=cues.filter(isDraw)
 assert.deepEqual(draws.map(q=>q.sample),['flip','flip2','flip3'])
 for(const cue of cues){
  assert(bank[cue.sample]&&bank[cue.sample][1]>0)
  assert(cue.at>=0&&cue.at<unlock&&cue.rate>0)
 }
 for(const [i,c] of cards.entries()){
  assert.equal(c.id,hand[i])
  assert(Math.abs((c.hit-draws[i].at)*draws[i].rate-.323)<1e-8)
  assert(c.charge>(i?cards[i-1].stop:0))
  assert(c.start<c.hit&&c.hit<c.stop&&c.stop<unlock)
  assert(cues.some(q=>q.sample===ranks[rarity(c.id)]&&q.at===c.hit))
  assert.equal(c.gold,rarity(c.id)===3)
  if(c.gold){
   assert(c.charge<c.start)
   assert(cues.some(q=>q.sample==='lift'&&q.at===c.charge))
  }else assert.equal(c.charge,c.start)
 }
 checked++
}
// packs of two and four are dealt around the same middle
for(const n of [2,3,4]){
 const {cards,cues,unlock}=dealPlan(Array.from({length:n},(_,i)=>pool[i%4][0]))
 assert.equal(cards.length,n);assert.equal(cues.filter(isDraw).length,n)
 const pans=cues.filter(isDraw).map(x=>x.pan)
 assert(pans.every((p,i)=>Math.abs(p)<=.76&&(!i||p>pans[i-1])&&Math.abs(p+pans[n-1-i])<1e-9),pans.join())
 assert(cards.every((c,i)=>c.stop<unlock&&(!i||c.start>cards[i-1].stop)))
}
for(const hand of [[3,3,3,3],[3,0,3,3],[1,3],[0,2]]){
 const {cards,cues}=dealPlan(hand.map(rank=>pool[rank][0]))
 const hits=cards.filter(c=>c.gold).map(c=>c.hit)
 const drops=cues.filter(q=>q.sample==='drop'),rings=cues.filter(q=>q.sample==='ring')
 assert.deepEqual(drops.map(q=>q.at),hits.map(t=>t+.012))
 assert.deepEqual(rings.map(q=>q.at),hits.map(t=>t+.025))
 assert(drops.every(q=>q.rate===1))
 assert(rings.every((q,i)=>i?q.rate>rings[i-1].rate:q.rate===1))
}
// A hand on a table without a page, and a clock that only this test moves
let frame=null,time=0
const tick=at=>{const run=frame;frame=null;time=at;run()}
const pen=new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true}),veil={hidden:true,getContext:()=>pen}
Object.assign(globalThis,{requestAnimationFrame:run=>{frame=run;return 1},cancelAnimationFrame:()=>{frame=null},innerWidth:900,innerHeight:500,devicePixelRatio:1,document:{getElementById:()=>veil}})
const marks=()=>{const set=new Set;return {add:name=>set.add(name),has:name=>set.has(name)}}
function table(hand){
 const box=()=>({left:0,top:0,width:9,height:9}),face=()=>({disabled:true,down:true,removeAttribute(){this.down=false}})
 const slots=hand.map(()=>{const own=face();return {own,firstElementChild:{style:{}},classList:marks(),style:{setProperty(){},removeProperty(name){delete this[name]}},querySelector:s=>s==='.face'?own:{getBoundingClientRect:box}}})
 const hint={},board={children:slots,classList:marks()},sounds=[]
 const audio={start:()=>({deal(){sounds.push('deal');return ()=>time},endDeal(){}}),ui:name=>sounds.push(name)}
 return {root:{querySelector:s=>({'.hand':board,'.dealhint':hint})[s]},audio,slots,hint,board,sounds,turned:[],ended:0}
}
const lay=(hand,options={})=>{
 const t=table(hand);time=0;frame=null
 t.pack=openPack(t.root,hand,t.audio,{hint:'Pick one',turned:id=>t.turned.push(id),done(){t.ended++},...options})
 return t
}
const shut=t=>t.slots.filter(s=>s.own.disabled).length,square=t=>t.slots.every(s=>s.style.transform===undefined)
for(const [hand,early,soft] of [[['cherry','elixir','double'],false,false],[['cherry','scarab'],true,false],[['scarab','cherry','elixir','key'],false,true]]){
 const t=lay(hand,{early,soft}),{unlock,cards}=dealPlan(hand,false,soft)
 for(let n=0;frame&&n<2000;n++){
  tick(n/60)
  const up=hand.filter((_,i)=>!t.slots[i].own.down)
  assert.deepEqual(t.turned,up,'each card says so once as it turns over, in order')
  // the picture shows with the sound, at most a frame later
  assert(up.length<=cards.filter(c=>time>=c.hit).length&&up.length>=cards.filter(c=>time>=c.hit+1/60).length)
  t.slots.forEach(({own,firstElementChild},i)=>{
   if(time<unlock&&!own.disabled)assert(early&&firstElementChild.style.transform==='rotateY(0deg)'&&!own.down,'a card can be taken before it lies there')
   if(early&&time>cards[i].stop+.02)assert(!own.disabled,'an early card stays shut')
  })
  if(time<unlock)assert(!t.pack.ready&&!t.board.classList.has('dealt')&&t.hint.textContent===undefined)
  assert.equal(t.board.classList.has('still'),!frame);if(!frame)assert(square(t),'a card at rest keeps its transform')
 }
 assert(!frame&&t.pack.ready&&veil.hidden);assert.equal(shut(t),0);assert.equal(t.ended,1);assert.equal(t.hint.textContent,'Pick one')
}
// cards that lay there before are not dealt again, and a preview can't be picked from
const seen=lay(['key','double'],{laid:true})
assert.deepEqual(seen.turned,['key','double']);assert(seen.pack.ready&&!frame&&square(seen));assert.equal(shut(seen),0);assert.deepEqual(seen.sounds,[]);assert.equal(seen.hint.textContent,'Pick one')
const shown=lay(previewHand,{preview:true});shown.pack.skip();assert.equal(shut(shown),3)
// on the crossing the cards lie face down until the water is gone
const calm=dealPlan(['cherry','elixir','scarab'],false,false,true),brisk=dealPlan(['cherry','elixir','scarab'])
for(const [i,c] of calm.cards.entries())if(i)assert(c.start-calm.cards[i-1].stop>=.4&&c.start-calm.cards[i-1].stop>brisk.cards[i].start-brisk.cards[i-1].stop+.2)
const held=lay(['cherry','elixir','double'],{early:true,wait:true,calm:true})
assert(!frame&&!held.pack.ready);assert.deepEqual(held.sounds,[]);assert.deepEqual(held.turned,[]);assert.equal(shut(held),3)
for(const s of held.slots)assert(s.style.opacity===1&&s.style.transform.startsWith('translate3d(0%,0%,0) rotate(0deg)')&&s.own.down,s.style.transform)
time=0;held.pack.begin();held.pack.begin();assert.deepEqual(held.sounds,['deal'])
for(let n=0;frame&&n<2000;n++){
 tick(n/60)
 for(const s of held.slots)assert.equal(s.style.opacity,1)
}
assert.deepEqual(held.turned,['cherry','elixir','double']);assert(held.pack.ready&&square(held))
held.pack.begin();assert.deepEqual(held.sounds,['deal'])
const hasty=lay(['key','double','cherry'],{early:true,wait:true});hasty.pack.skip();assert.equal(shut(hasty),0);const heard=hasty.sounds.length;hasty.pack.begin();assert(hasty.sounds.length===heard&&!frame)
// cards that already lay there as blanks turn over where they are
const placed=lay(['key','double','cherry'],{placed:true});assert(frame);for(const s of placed.slots)assert.equal(s.style.opacity,1);placed.pack.skip()
// a reveal that is cut short leaves everything in its place
const cut=lay(['key','scarab','double']);tick(.2);cut.pack.skip()
assert.deepEqual(cut.turned,['key','scarab','double']);assert(cut.pack.ready&&!frame&&square(cut)&&cut.board.classList.has('still'));assert.equal(cut.ended,1);cut.pack.skip();assert.equal(cut.ended,1)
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
