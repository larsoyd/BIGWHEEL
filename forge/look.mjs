// Paints the models of dealt cards side by side
import {readFileSync,writeFileSync} from 'node:fs'
import {ask} from '../src/engine.js'
import {model,picture} from '../src/modeler.js'
import {held,stance} from '../src/rig.js'
import {orders,readCards,shapeWords} from '../src/wire.js'
import {png} from './png.mjs'
const [,,out,which='1',asked=40,side=192,share=.5]=process.argv.map((x,i)=>i>3?Number(x):x)
if(!out)throw Error('usage: node forge/look.mjs OUT.png [first seed | seed/card,seed/card...] [cards] [side] [share]')
const picks=which.includes('/')?which.split(',').map(pair=>pair.split('/').map(Number)):Array.from({length:asked},(_,i)=>[Number(which)+i,i%5===4?100+i%3:(i*37)%72]),count=picks.length
const inks=JSON.parse(readFileSync(new URL('../art/rig.json',import.meta.url))).pal.flatMap(h=>h.match(/../g).map(s=>parseInt(s,16)/255))
const base=ask(orders.base),across=Math.min(count,Math.floor(1900/side)),down=Math.ceil(count/across)
const sheet=new Uint8Array(4*across*side*down*side),ground=[46,20,66],times=[]
for(let i=0;i<sheet.length;i+=4)sheet.set([...ground,255],i)
for(let i=0;i<count;i++){
 const [seed,k]=picks[i],[card]=readCards([1,...ask(orders.card,...base,seed,k)]),{rank,parts}=card
 const words=ask(shapeWords(seed,card)),began=performance.now(),made=model(words)
 times.push(performance.now()-began)
 console.log('[look] at='+i+' seed='+seed+' k='+k+' rank='+rank+' does='+parts.map(p=>p.does)+' needs='+parts.map(p=>p.needs)+' solids='+words[6]+' parts='+words[7]+' joints='+words[8]+
  (made.refused?' refused='+made.refused+' solid='+made.at:' corners='+made.meshes.reduce((n,m)=>n+m.vertices,0)+' mended='+made.mended+' ms='+times.at(-1).toFixed(1)))
 if(made.refused)continue
 const dots=picture(stance(made,made.rig.map(()=>share),held(words)[2]),inks,side),x0=i%across*side,y0=Math.floor(i/across)*side
 for(let y=0;y<side;y++)for(let x=0;x<side;x++){
  const from=4*(y*side+x),to=4*((y0+y)*across*side+x0+x),a=dots[from+3]/255
  for(let c=0;c<3;c++)sheet[to+c]=dots[from+c]*a+ground[c]*(1-a)
 }
}
writeFileSync(out,png(across*side,down*side,sheet))
times.sort((a,b)=>a-b)
console.log('[look] cards='+count+' middle_ms='+times[times.length>>1].toFixed(1)+' worst_ms='+times.at(-1).toFixed(1)+' picture='+out)
