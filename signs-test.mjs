// Every number with a sign has the colour of its sign, on each page and in each panel
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bundled} from './bundled.mjs'
Object.assign(globalThis,{document:{getElementById:()=>null},location:{protocol:'file:'},ResizeObserver:class{}})
const {pages,signs,dealt,run,aboard,cleared,dealtRelic,relic,rule,charts}=await bundled(`
 export {pages} from './src/pages.js'
 export * as signs from './src/signs.js'
 export * as dealt from './src/dealt.js'
 export * as run from './src/run.js'
 export {aboard,cleared,dealtRelic,relic,rule} from './perf/staged.mjs'
 export {charts} from './src/blacktide.js'`)
const void_=/^(br|img|input|path|circle)$/
// Each signed number of some markup with the nearest gain or cost around it
export function told(html){
 const open=[],found=[]
 for(const [,close,tag,rest,text] of html.matchAll(/<(\/?)(\w+)([^>]*)>|([^<]+)/g)){
  if(text!==undefined){
   for(const [number] of text.matchAll(/(?<![\d\u00a0\s)][ ]?)[+−]\d[\d,.]*[½%×]?/g)){
    const near=open.map(e=>e.way).filter(Boolean).at(-1)
    found.push({number,near,text:text.trim()})
   }
  }else if(close)open.pop()
  else if(!void_.test(tag)&&!rest.endsWith('/'))open.push({tag,way:/class="[^"]*\b(gain|cost)\b/.exec(rest)?.[1]})
 }
 return found
}
assert.deepEqual(told('<p class="gain">+50</p><p>−25</p><p>(50 + 25)</p>').map(e=>[e.number,e.near]),[['+50','gain'],['−25',undefined]])

let seen={gain:0,cost:0},numbers=0
function check(where,html){
 for(const {number,near,text} of told(html)){
  assert.equal(near,number[0]==='+'?'gain':'cost',where+' shows '+number+' without its colour in "'+text+'"')
  seen[near]++;numbers++
 }
}
const open=(what,s,more={})=>{const p=pages[what]({s,config:{enabled:true,music:true},choir:true,fast:false,soft:false,filter:-1,pairs:[],looked:'',...more});check(what,p.head+(p.sub??'')+p.body);return p}
const spins=s=>Array.from({length:32},(_,w)=>run.launch(s,n=>n===256?255:w%n))
for(const site of [1,3,6,9]){
 const s=aboard(14,site,[dealtRelic(14,3),relic(5,rule(1,3,2**6),rule(22,12,2**4)),relic(7,rule(4,2,2**5),rule(20,3,2**8))])
 for(const boost of [0,1,2])for(const next of spins({...s,boost})){
  if(next.prev.skull)continue
  open('stats',next)
  const change=next.bank-next.prev.before.bank
  if(change)assert(told(pages.stats({s:next}).body).some(e=>e.number===signs.signed(change)),'the last spin does not say '+change)
 }
 open('relics',s);open('artifacts',s,{pairs:[{a:s.cards[0],b:s.cards[1],gain:12000,name:'Supernova'}]})
}
for(const [site,...cards] of [[2,3,8],[5,3,8,12,20,30],[8,3,8,12,20,30,36,40,55]]){
 const won=cleared(aboard(14,site,cards.map(k=>dealtRelic(14,k))));dealt.offer(won,dealt.pack(won));open('draft',won)
}
const old={...run.newRun(),floor:3,rel:['double','slide','vip'],phase:'draft',choices:['hot','key','echo']}
for(const what of ['draft','relics','pairs','artifacts','help','style','settings','debug'])open(what,old)
assert(seen.gain>60&&seen.cost>60,JSON.stringify(seen))

// a line of plain words gets the same colours
assert.equal(signs.toned('+50 on all numbers · −25 more'),'<span class="gain">+50</span> on all numbers · <span class="cost">−25</span> more')
assert.equal(signs.toned('Next match ×3'),'Next match ×3')
assert.deepEqual([5,-5,0,null,undefined].map(signs.way),['gain','cost','','',''])
// which words of a chain step help and which cost
assert.deepEqual(['+100','×2','+1½×','−300','÷2','≤50'].map(signs.lean),['gain','gain','gain','cost','cost','cost'])

// one green and one red for the page and for everything that is drawn
const css=['ui','deco','blacktide','lobby','cards'].map(name=>readFileSync(new URL('./src/'+name+'.css',import.meta.url),'utf8')).join('\n')
const hue=hex=>{const [r,g,b]=hex.match(/[\da-f]{2}/gi).map(v=>parseInt(v,16));return {r,g,b}}
const root=name=>new RegExp('--'+name+':(#[\\da-f]{6})','i').exec(css)[1]
assert.equal(root('gain'),signs.green);assert.equal(root('cost'),signs.red)
const g=hue(signs.green),r=hue(signs.red)
assert(g.g>1.4*g.r&&g.g>1.4*g.b,'plus is not green: '+signs.green);assert(r.r>1.8*r.g&&r.r>1.8*r.b,'minus is not red: '+signs.red)
console.log('[signs] ok numbers='+numbers+' gains='+seen.gain+' costs='+seen.cost)
