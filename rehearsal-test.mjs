import assert from 'node:assert/strict'
import {build} from 'esbuild'

// A page with just enough in it for the three payout layers
const nodes=new Map()
function node(id){
 if(nodes.has(id))return nodes.get(id)
 const names=new Set(),ink=new Proxy({canvas:null,createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),measureText:()=>({width:9})},
  {get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>{o[k]=v;return true}})
 const el={id,hidden:true,width:300,height:150,style:{removeProperty(){}},dataset:{},addEventListener(){},
  classList:{add:(...n)=>n.forEach(x=>names.add(x)),remove:(...n)=>n.forEach(x=>names.delete(x)),contains:n=>names.has(n)},
  getContext:kind=>kind==='2d'||!kind?ink:null,getBoundingClientRect:()=>({x:0,y:0,left:0,top:0,width:900,height:900})}
 ink.canvas=el;nodes.set(id,el);return el
}
let made=0
Object.assign(globalThis,{ResizeObserver:class{observe(){}},innerWidth:3440,innerHeight:1440,devicePixelRatio:1,addEventListener(){},
 requestAnimationFrame:fn=>setTimeout(fn),Image:class{naturalWidth=960;width=960;addEventListener(){}},
 createImageBitmap:async()=>({width:960}),window:globalThis,
 document:{getElementById:node,querySelector:q=>node(q.replace('#','')),createElement:()=>node('made'+made++),fonts:{status:'loaded'}}})
const {outputFiles}=await build({stdin:{contents:`
 export {showtime} from './src/show.js';export {bonus} from './src/bonus.js';export {makeFX,cabinetWave} from './src/fx.js'
 export {rehearsePages} from './src/backstage.js';export {tally} from './src/tally.js';export {chainPlan,example} from './src/chain.js'`,resolveDir:'.'},
 bundle:true,target:'es2022',write:false,format:'esm',platform:'browser',
 loader:{'.webp':'dataurl','.bin':'binary','.vert':'text','.frag':'text','.png':'dataurl'},logLevel:'error'})
const {rehearsePages,showtime,bonus,makeFX,cabinetWave,tally,chainPlan,example}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const plan=tally(900),order=chainPlan(example())
const real={kind:'royal',style:0,icons:[8,1],tag:'Gold star',plan},faint=id=>node(id).classList.contains('faint')
const award={suit:0,value:'+500',headline:'Jackpot!',sub:''}
async function part(pieces,count){for(let i=0;i<count;i++)await pieces.next().value?.()}
async function rest(pieces){for(const piece of pieces)await piece()}

// Started and left alone, a rehearsal is never seen and leaves nothing behind
const bad=tally(-450),spoiled={...order,steps:order.steps.map(step=>({...step,sign:'−300',total:-150}))}
for(const [make,ids] of [[()=>showtime().rehearse(plan),['cut']],[()=>bonus().rehearse(plan,order),['globe','haul']],[()=>showtime().rehearse(bad),['cut']],[()=>bonus().rehearse(bad,spoiled),['globe','haul']]]){
 const pieces=make()
 await part(pieces,4)
 for(const id of ids)assert.ok(faint(id)&&!node(id).hidden,id+' rehearses in view')
 await rest(pieces)
 for(const id of ids)assert.ok(!faint(id)&&node(id).hidden,id+' is left behind')
}

// A real payout takes the layer at once, even if the rehearsal never runs again
const surge=showtime(),half=surge.rehearse(plan)
await part(half,5);surge.show(1,real,1)
assert.ok(!faint('cut')&&!node('cut').hidden,'the surge of a real payout is faint')
await rest(half)
assert.ok(!faint('cut')&&!node('cut').hidden,'the rest of the rehearsal hid a real surge')

const orb=bonus(),trial=orb.rehearse(plan,order)
await part(trial,5);orb.show(award,plan,order)
for(const id of ['globe','haul'])assert.ok(!faint(id)&&!node(id).hidden,'the '+id+' of a real payout is faint')
await rest(trial)
for(const id of ['globe','haul'])assert.ok(!faint(id)&&!node(id).hidden,'the rest of the rehearsal hid a real '+id)

// The pages are drawn once behind the lobby, with a card of each rank among them
const placed=[],host={append(n){placed.push(n);n.live=true}}
const createElement=document.createElement
document.createElement=()=>({live:false,remove(){this.live=false}})
let covered=true
const walk=[...rehearsePages(host,()=>covered)]
await walk[0]();assert.equal(placed.length,1);assert(!placed[0].live&&placed[0].inert&&placed[0].className==='backstage')
for(const piece of walk.slice(1))await piece()
const drawn=placed.map(n=>n.innerHTML).join('')
for(const part of ['grade g0','grade g1','grade g2','grade g3','class="reverse"','class="synergy"','class="tile','class="action"','class="sub"'])assert(drawn.includes(part),part+' is first drawn when a page opens')
covered=false;for(const piece of walk)await piece()
assert.equal(placed.length,walk.length,'a page was rehearsed over the game')
document.createElement=createElement

// Leaving the lobby ends the coin rehearsal on the first frame of the game
const fx=makeFX(cabinetWave),coins=fx.rehearse(()=>true)
await part(coins,5)
assert.ok(faint('effects')&&faint('skyFX'))
let stamped=0;node('effects').getContext().drawImage=()=>{stamped++}
fx.paint(0,1/180,0,0,false,false)
assert.ok(!faint('effects')&&!faint('skyFX'),'the coins of a real payout are faint')
assert.equal(stamped,48,'rehearsed coins fly in the game')
console.log('[rehearsal] ok')
