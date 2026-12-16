// Exercise the real Canvas2D effects. Run from the repository root.
// One warm-up, then two passes. Read a pixel to flush pending draws.
import {example,chainPlan} from './src/chain.js'
import {drawChain} from './src/chainFx.js'
import {GlobalFonts,createCanvas,loadImage} from '@napi-rs/canvas'
import {stampPrize,drawFlight,warmCoins} from './src/flight.js'
import {drawSurge} from './src/surge.js'
import {tally,readout} from './src/tally.js'
let seed=773
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {makeFX}=await import('./src/fx.js')
GlobalFonts.registerFromPath('art/Anton.ttf','Head')
GlobalFonts.registerFromPath('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff','Tall')
const assets={numerals:await loadImage('art/numeric.webp')}
const w=1600,h=900,s=799
const stage=createCanvas(w,h),c=stage.getContext('2d')
const bg=createCanvas(w,h),fg=createCanvas(w,h)
const wheel={getBoundingClientRect:()=>({top:(h-s)/2,height:s,width:s}),dataset:{renderer:'blender'}}
Object.assign(globalThis,{innerWidth:w,innerHeight:h,addEventListener:()=>{},document:{createElement:()=>createCanvas(100,100),querySelector:key=>({'#skyFX':bg,'#effects':fg,'#wheel':wheel}[key])}})
const fx=makeFX(),chain=chainPlan(example()),plan=tally(3200)
const model={}
for(const i of [1,4,5,8])model[i]=await loadImage('art/relic'+String(i).padStart(2,'0')+'.webp')
const stamp=createCanvas(768,768),result={suit:0,value:'+3200',headline:'Supernova!',sub:'3200 × 1',noDigits:true}
stampPrize(stamp.getContext('2d'),assets,result)
const panel={x:170,y:384},source={x:800,y:396,r:197},slots=[{x:91,y:586},{x:170,y:586},{x:249,y:586}]
warmCoins(model[1],1,fn=>fn())
const royal={kind:'royal',style:1,icons:[1,8],tag:'Crown Jewel',plan}
const flush=ct=>ct.getImageData(0,0,1,1)
const times={chain:[],burst:[],flight:[],count:[]}
const bench=(name,N,fn)=>{
 const row=times[name]
 for(let j=0;j<N;j++){
  const t=performance.now()
  fn(j/N,j)
  row.push(performance.now()-t)
 }
}
for(let turn=0;turn<3;turn++){
 fx.burst(turn*3,4,false)
 bench('burst',72,(a,j)=>{
  fx.paint(turn*3+a,1/72,0,.24,false)
  flush(bg.getContext('2d'));flush(fg.getContext('2d'))
 })
 bench('chain',78,a=>{
  c.clearRect(0,0,w,h);drawChain(c,model,source,chain,a*chain.length,false,slots);flush(c)
 })
 const pass=t=>{
  const ctr=readout(plan,t)
  c.clearRect(0,0,w,h)
  if(t<plan.hold+.77*plan.flight)drawSurge(c,model,{...royal,charge:ctr},2.05*t/(plan.hold+.77*plan.flight),w,h)
  drawFlight(c,stamp,model[1],source,panel,plan,ctr);flush(c)
 }
 bench('flight',64,a=>pass(a*plan.arrive))
 bench('count',56,a=>pass(plan.arrive+a*(plan.end-plan.arrive)))
}
for(const [k,q] of Object.entries(times)){
 const z=q.slice(q.length/3).sort((a,b)=>a-b)
 const avg=z.reduce((s,j)=>s+j)/z.length
 console.log(k,'mean',avg.toFixed(2),'median',z[Math.floor(z.length*.5)].toFixed(2),'p95',z[Math.floor(z.length*.95)].toFixed(2))
}
