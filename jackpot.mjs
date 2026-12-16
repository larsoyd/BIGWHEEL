import {GlobalFonts,createCanvas,loadImage} from '@napi-rs/canvas'
import {stampPrize,drawFlight} from './src/flight.js'
import {drawGlobe} from './src/globeFx.js'
import {drawSurge,punch} from './src/surge.js'
import {tally,readout} from './src/tally.js'
import {motion,ease,step} from './src/motion.js'
import {makeFX} from './src/fx.js'
import {writeFileSync,mkdirSync} from 'node:fs'
GlobalFonts.registerFromPath('art/Anton.ttf','Head')
GlobalFonts.registerFromPath('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff','Tall')
const assets={charms:await Promise.all([10,11,12,8].map(i=>loadImage('art/relic'+String(i).padStart(2,'0')+'.webp')))}
for(let key of ['sky','globes','numeric','cabinet','rotor','hub','flipper','marque'])assets[key]=await loadImage('art/'+key+'.webp')
assets.orbs=assets.globes;assets.numerals=assets.numeric
const w=1440,h=900,s=799
const b=createCanvas(768,768),ctx=b.getContext('2d')
const stage=createCanvas(w,h),c=stage.getContext('2d')
const bg=createCanvas(w,h),fg=createCanvas(w,h)
const wheel={getBoundingClientRect:()=>({top:(h-s)/2,height:s,width:s}),dataset:{renderer:'blender'}}
Object.assign(globalThis,{innerWidth:w,innerHeight:h,addEventListener:()=>{},document:{createElement:()=>createCanvas(100,100),querySelector:key=>({'#skyFX':bg,'#effects':fg,'#wheel':wheel}[key])}})
const fx=makeFX(),roll=motion(8,0)
mkdirSync('../tests/jack',{recursive:true})
const model={1:await loadImage('art/relic01.webp'),8:assets.charms[3]},plan=tally(500)
const stamp=createCanvas(768,768),result={suit:3,value:'+500',headline:'Jackpot!',sub:'500 × 1',noDigits:true}
stampPrize(stamp.getContext('2d'),assets,result)
const panel={x:170,y:384},source={x:720,y:405,r:197}
function meter(ctr){
 const bank=ctr.flight>.58
 c.save();c.translate(panel.x,panel.y)
 const bg=c.createLinearGradient(-115,-85,119,107)
 bg.addColorStop(0,bank?'#941558':'#3e116c');bg.addColorStop(.7,'#21063d');bg.addColorStop(1,'#481553')
 c.fillStyle=bg;c.strokeStyle='#ffdc70';c.lineWidth=bank?4:2
 c.shadowColor=bank?'#ff9b08':'#260031';c.shadowBlur=bank?27+19*ctr.pulse:18;c.shadowOffsetY=bank?0:8
 c.beginPath();c.roundRect(-136,-116,272,236,21);c.fill();c.stroke()
 c.shadowBlur=0;c.shadowOffsetY=0;c.textAlign='center';c.textBaseline='middle'
 c.fillStyle='#ffdf77';c.font='31px Head';c.fillText('FLOOR 2 / 6',0,-76)
 for(let s of [-1,1]){c.fillRect(s*90,-77,s*26,2)}
 const total=200+ctr.value
 c.font=(bank?69+7*ctr.pulse:49)+'px Head';c.fillStyle='#bc5816';c.fillText(total,bank?0:-17,6)
 c.fillStyle=bank?'#fff399':'#fff';c.fillText(total,bank?0:-17,0)
 if(!bank){
  c.font='27px Head';c.fillStyle='#ddbcff';c.fillText('/ 925',62,6)
  c.drawImage(model[1],0,0,160,160,-105,-22,46,46)
 }
 c.fillStyle='#110024';c.strokeStyle='#8547ab';c.lineWidth=1.6
 c.beginPath();c.roundRect(-114,45,228,15,8);c.fill();c.stroke()
 c.fillStyle='#ffcc39';c.shadowColor='#ffa128';c.shadowBlur=14
 c.beginPath();c.roundRect(-112,47,224*total/925,11,6);c.fill()
 c.shadowBlur=0;c.font='23px Tall';c.fillStyle='#fff7ee';c.fillText('2 SPINS LEFT',-56,89)
 for(let i=0;i<5;i++){
  c.fillStyle=i<2?'#ffcf36':'#552362'
  c.beginPath();c.roundRect(16+i*20,80,14,20,3);c.fill()
 }
 c.restore()
}
for(let j=0;j<190;j++){
 const t=j/30,age=t-3.45,v=Math.min(1,t/3.45),heat=Math.sin(Math.PI*v)**.73,beat=(1-(t/.375)%1)**4
 if(j===104)fx.burst(3.45,4,false)
 fx.paint(t,1/30,heat,beat,false)
 const ctr=readout(plan,age-.019),phase=age*2.05/(plan.hold+plan.flight*.77)
 const {x,y,scale,roll:r}=punch(phase,'royal')
 c.save()
 c.translate(w*(.5+x*.58),h*(.5+y*.58));c.rotate(r*.6);c.scale(1+.36*(scale-1),1+.36*(scale-1));c.translate(-w/2,-h/2)
 c.drawImage(assets.sky,0,0,w,h);c.drawImage(bg,0,0)
 const m=Math.floor(t*13)%32;c.drawImage(assets.marque,m%8*448,Math.floor(m/8)*282,448,282,19,30,307,193)
 c.save();c.translate(w/2,h/2)
 c.drawImage(assets.cabinet,-s/2,-s/2,s,s)
 c.save();c.rotate(-(8+roll.span*ease(v))*step);c.drawImage(assets.rotor,-s/2,-s/2,s,s);c.restore()
 c.drawImage(assets.hub,-s/2,-s/2,s,s)
 const d=t-(roll.ticks.filter(q=>q<=t).at(-1)??-2)
 c.translate(0,-s*.4508);c.rotate(Math.exp(-16*d)*Math.cos(26*d)*.23);c.drawImage(assets.flipper,-s/2,-s*.0492,s,s)
 c.restore()
 if(age>=0){
  c.fillStyle='rgba(15,0,42,'+.32*Math.max(0,Math.min(1,age*9,(plan.end+.51-age)*6))+')';c.fillRect(0,0,w,h)
  if(ctr.flight<.53){
   const q=ctr.time<plan.hold?.175+1.515*Math.max(0,ctr.time)/plan.hold:1.69+.36*Math.min(1,ctr.flight*1.9)
   drawGlobe(ctx,assets,result,q)
   c.drawImage(b,source.x-330,source.y-340,660,660)
  }
 }
 c.drawImage(fg,0,0)
 c.restore()
 meter(ctr)
 drawSurge(c,model,{kind:'royal',style:0,tag:'Gold star',icons:[8,1],plan,charge:ctr},phase,w,h)
 if(age>=0)drawFlight(c,stamp,model[1],source,panel,plan,ctr)
 writeFileSync('../tests/jack/'+String(j).padStart(3,'0')+'.jpg',stage.toBuffer('image/jpeg',96))
}
