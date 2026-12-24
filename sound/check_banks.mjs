// Run after encoding. Check decoded peaks, onset timing and non-repetition.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {read,frames,decode} from './mix.mjs'
import {ceiling,isHit} from './hits.mjs'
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
