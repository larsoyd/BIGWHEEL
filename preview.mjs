import {GlobalFonts,createCanvas,loadImage} from '@napi-rs/canvas'
import {drawGlobe} from './src/globeFx.js'
import {writeFileSync,mkdirSync} from 'node:fs'
GlobalFonts.registerFromPath('art/Anton.ttf','Head')
GlobalFonts.registerFromPath('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff','Tall')
const assets={orbs:await loadImage('art/globes.webp'),numerals:await loadImage('art/numeric.webp'),charms:await Promise.all([10,11,12,8].map(i=>loadImage('art/relic'+String(i).padStart(2,'0')+'.webp')))}
const b=createCanvas(944,944),ctx=b.getContext('2d')
const stage=createCanvas(1280,960),c=stage.getContext('2d')
const bg=await loadImage('art/sky.webp')
const strips=await Promise.all(['cabinet','rotor','hub','flipper'].map(x=>loadImage('art/'+x+'.webp')))
mkdirSync('../tests/pop',{recursive:true})
for(let j of process.argv.includes('quick')?[23]:Array.from({length:180},(_,i)=>i)){
 const t=j/30,k=Math.floor(t/2),q=t%2
 const result={suit:k,value:['+250','+150','+200'][k],headline:'Suit match!',sub:['125 × 2','75 × 2','100 × 2'][k]}
 c.drawImage(bg,-220,0,1720,960)
 for(let i=0;i<4;i++){c.save();c.translate(640,480);if(i===1)c.rotate(-Math.PI/8*[4,14,6][k]);c.drawImage(strips[i],-495,-495,990,990);c.restore()}
 c.fillStyle='rgba(15,0,42,'+.39*Math.min(1,q*5,(2-q)*6)+')';c.fillRect(0,0,1280,960)
 drawGlobe(ctx,assets,result,q)
 c.drawImage(b,168,8)
 writeFileSync('../tests/pop/'+String(j).padStart(3,'0')+'.jpg',stage.toBuffer('image/jpeg',96))
}
