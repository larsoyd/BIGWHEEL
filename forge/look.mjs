// Paints the models of cards side by side, with AGE=0 those of the first dealt runs
import {readFileSync,writeFileSync} from 'node:fs'
import {ask} from '../src/engine.js'
import {model,picture} from '../src/modeler.js'
import {held,stance} from '../src/rig.js'
import {nameWords,orders,readCards,seenWords,shapeWords} from '../src/wire.js'
import {png} from './png.mjs'
const [,,out,which='1',asked=40,side=192,share=.5]=process.argv.map((x,i)=>i>3?Number(x):x)
if(!out)throw Error('usage: node forge/look.mjs OUT.png [first seed | first seed:THING | seed/card,seed/card...] [cards] [side] [share]')
const sights=[...readFileSync(new URL('../verified/form/src/sight.rt',import.meta.url),'utf8').matchAll(/^pub const (\w+): u64/gm)].map(m=>m[1])
const shows=words=>sights.filter((_,i)=>words[i>>5]/2**(i%32)%2>=1)
const inks=JSON.parse(readFileSync(new URL('../art/rig.json',import.meta.url))).pal.flatMap(h=>h.match(/../g).map(s=>parseInt(s,16)/255))
const base=ask(orders.base),make=process.env.AGE==='0'?orders.card:orders.cast,numbered=i=>i%5===4?100+i%3:(i*37)%72
const deal=(seed,k)=>readCards([1,...ask(make,...base,seed,k)])[0]
// a first seed may come with the thing that all of the models should be, as in 1:HAMMER
const [first,only]=which.split(':'),picks=[]
if(which.includes('/'))picks.push(...which.split(',').map(pair=>pair.split('/').map(Number)))
else for(let i=0;picks.length<asked;i++){
 const seed=Number(first)+i,k=numbered(i),words=ask(make,...base,seed,k)
 if(words.length&&(!only||shows(ask(seenWords(seed,readCards([1,...words])[0]))).includes(only)))picks.push([seed,k])
}
const count=picks.length,across=Math.min(count,Math.floor(1900/side)),down=Math.ceil(count/across)
const sheet=new Uint8Array(4*across*side*down*side),ground=[46,20,66],times=[]
for(let i=0;i<sheet.length;i+=4)sheet.set([...ground,255],i)
for(let i=0;i<count;i++){
 const [seed,k]=picks[i],card=deal(seed,k),{rank,parts}=card
 const words=ask(shapeWords(seed,card)),began=performance.now(),made=model(words)
 times.push(performance.now()-began)
 console.log('[look] at='+i+' name="'+String.fromCharCode(...ask(nameWords(seed,card)))+'" seed='+seed+' k='+k+' rank='+rank+' does='+parts.map(p=>p.does)+' needs='+parts.map(p=>p.needs)+' solids='+words[6]+' parts='+words[7]+' joints='+words[8]+' shows='+shows(ask(seenWords(seed,card)))+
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
