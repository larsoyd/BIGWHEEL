// Run after encoding. Check decoded peaks, onset timing and non-repetition.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,frames,decode} from './mix.mjs'
import {ceiling,isHit} from './hits.mjs'
const lift=read('art/lift.json')
// Average 64 frames per channel to separate the thud from the click
function contactBody(wave){
 const n=frames(.1)
 let power=0
 for(let c=0;c<2;c++)for(let i=0,sum=0;i<n;i++){
  sum+=wave[2*i+c]
  if(i>=64)sum-=wave[2*(i-64)+c]
  if(i>=63)power+=(sum/64)**2
 }
 return Math.sqrt(power/(2*(n-63)))
}
for(const bank of ['impact','counter','press','cabinet-fx','milestones','landing','foil','feedback','loss','broadside']){
 const audio=decode('art/'+bank+'.mp3')
 const map=bank==='broadside'?{}:read('art/'+(bank==='cabinet-fx'?'cues':bank)+'.json')
 const distinct=new Set()
 let max=0
 for(const v of audio)max=Math.max(max,Math.abs(v))
 console.log(bank,'decoded peak',max.toFixed(5))
 for(const [key,[at,duration]] of Object.entries(map)){
  const start=2*frames(at)
  const wave=audio.subarray(start,start+2*frames(duration))
  assert.equal(wave.length,2*frames(duration))
  if(bank==='press'&&key.startsWith('push')){
   const power=wave.slice(0,2*frames(.05)).reduce((p,v)=>p+v*v,0)
   const edge=wave.slice(2,2*frames(.05)).reduce((p,v,i)=>p+(v-wave[i])**2,0)
   assert(edge>.13*power,key+' has lost the switch click')
   assert(contactBody(wave)*lift.switch[key]>.05,key+' has lost the switch thump')
  }
  if(bank==='foil'&&/^(sea-)?(common|rare|epic|gold[23]?)$/.test(key)){
   assert(contactBody(wave)*lift.foil[key]>.104,key+' has lost the deck thump')
  }
  if(bank==='foil'&&key.startsWith('flip')){
   const crest=wave.reduce((best,v,i)=>Math.abs(v)>Math.abs(wave[best])?i:best,0)
   assert(crest>2*frames(.275)&&crest<2*frames(.3),key+' release misses the slap')
   const paper=wave.slice(2*frames(.08),2*frames(.23))
   const rms=Math.sqrt(paper.reduce((sum,v)=>sum+v*v,0)/paper.length)
   assert(rms>.012,key+' is missing the slide before release')
  }
  if(bank==='foil'&&key==='drop')assert(contactBody(wave)*lift.foil[key]>.13,'missing Legendary bass')
  if(bank==='impact'&&/^(sea-)?(key|punch|stop|match|vault|nova|clear|prize)$/.test(key)){
   const rms=x=>Math.sqrt(x.reduce((p,v)=>p+v*v,0)/x.length)
   const body=rms(wave.slice(0,2*frames(.1)))
   const ring=rms(wave.slice(2*frames(.2),2*frames(.32)))
   assert(ring>body*.045,key+' dies away immediately')
   assert(rms(wave.slice(-2*frames(.035)))<.015,key+' ends mid-sound')
  }
  if(isHit(bank,key)){
   const top=wave.reduce((a,v)=>Math.max(a,Math.abs(v)),0)
   assert(top<ceiling+.05,bank+' '+key+' is '+top.toFixed(3)+' tall, a hit that ran into the curve sounds clipped')
  }
  const isTick=bank==='counter'&&+key<8
  const isGold=bank==='foil'&&key.includes('gold')
  if(isTick||isGold)distinct.add(createHash('sha256').update(wave).digest('hex'))
  if(bank==='impact'||isTick||isGold){
   let peak=0,initial=0
   wave.forEach((v,i)=>{
    peak=Math.max(peak,Math.abs(v))
    if(i<2*frames(.009))initial=Math.max(initial,Math.abs(v))
   })
   assert(initial>.28,[key,initial])
   if(key.endsWith('nova')){
    const front=wave.findIndex(v=>Math.abs(v)>peak/2)
    console.log(key,'half its peak in ms',(front/88.2).toFixed(2))
    assert(front<2*frames(.006),'Burst must begin at novaTime')
   }
  }
 }
 assert(max<1,bank+' decoded above full scale')
 if(isHit(bank,'all'))assert(max<ceiling+.05,bank+' ran into the curve')
 if(bank==='counter')assert.equal(distinct.size,8)
 if(bank==='foil')assert.equal(distinct.size,6)
}
