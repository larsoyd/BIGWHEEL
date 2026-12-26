// Keys, buttons and fingers end in the same acts, read from the markup that the page shows
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {bundled} from './bundled.mjs'
Object.assign(globalThis,{document:{getElementById:()=>null},location:{protocol:'file:'},ResizeObserver:class{}})
const {CARDS,actFor,actOf,bets,cleared,aboard,dealtRelic,front,isDealt,keyOf,nearest,lost,newRun,pages,picker,sight,steering,taken}=await bundled(`
 export * from './src/acts.js'
 export {bets,steering} from './src/hud.js'
 export {pages} from './src/pages.js'
 export {picker,front} from './src/lobby.js'
 export {isDealt,newRun} from './src/run.js'
 export {aboard,cleared,dealtRelic,lost} from './perf/staged.mjs'`)
const ALL=['free','ready','left','right','hearts','diamonds','spades','safe','open','rolls','lives','farLeft','farRight','vents']
const allowed=seen=>Array.from({length:40},(_,n)=>n).filter(n=>taken(seen,n))
const press=(name,shiftKey=false)=>({key:name,shiftKey})
// What each fact offers, and that it offers nothing else
const lone=[['ready',[]],['left',[2]],['right',[3]],['safe',[7]],['open',[]],['rolls',[]],['lives',[]],['farLeft',[19]],['farRight',[20]],['vents',[]]]
assert.deepEqual(allowed(sight({place:0})),[]);assert.deepEqual(allowed(sight({place:0,free:true})),[1])
for(const [name,acts] of lone)assert.deepEqual(allowed(sight({place:0,free:true,[name]:true})),[1,...acts],name)
for(const [name,act] of [['hearts',4],['diamonds',5],['spades',6],['vents',21]]){
 assert.deepEqual(allowed(sight({place:0,free:true,ready:true,[name]:true})),[1,act],name)
 assert.deepEqual(allowed(sight({place:0,free:true,[name]:true})),[1],name+' on a floor that is over')
}
const everything=Object.fromEntries(ALL.map(name=>[name,true]))
assert.deepEqual(allowed(sight({place:0,...everything})),[1,2,3,4,5,6,7,19,20,21]);assert.deepEqual(allowed(sight({place:0,...everything,free:false})),[])
assert.deepEqual(allowed(sight({place:2,cards:2})),[8,31,32]);assert.deepEqual(allowed(sight({place:2,cards:2,picked:1})),[8,9,31,32]);assert.deepEqual(allowed(sight({place:2,cards:3,picked:3,open:true})),[9,31,32,33])
assert.deepEqual(allowed(sight({place:3,cards:3,open:true,rolls:2})),[17,31,32,33]);assert.deepEqual(allowed(sight({place:3,cards:3,open:true,rolls:0,lives:1})),[31,32,33]);assert.deepEqual(allowed(sight({place:5,lives:1})),[18]);assert.deepEqual(allowed(sight({place:5})),[])
assert.deepEqual(allowed(sight({place:10})),[8]);for(const place of [4,6,7,8,9])assert.deepEqual(allowed(sight({place,cards:3,picked:1,...everything})),[],'place '+place)
// Letters count in either case, and only the arrows and their letters know shift
for(const [a,b] of [['a','ArrowLeft'],['d','ArrowRight'],['A','ArrowLeft'],['D','ArrowRight']])for(const shift of [false,true])assert.equal(keyOf(press(a,shift)),keyOf(press(b,shift)))
assert.equal(keyOf(press('F',true)),keyOf(press('f')));assert.equal(new Set(['1','9',' ','Enter','Escape','a','d','f','i','s','m','r','v'].map(k=>keyOf(press(k)))).size,13)
for(const k of ['0','q','Tab','Shift','F1','ArrowUp','10'])assert.equal(keyOf(press(k)),0,k)

const some=n=>[3,8].slice(0,n).map(k=>dealtRelic(14,k))
// The buttons of a page as the browser would hand them over
const named={space:' '},camel=name=>name.replace(/-(.)/g,(_,c)=>c.toUpperCase())
const buttons=html=>[...html.matchAll(/<button\b([^>]*)>/g)].map(([,text])=>{
 const own=Object.fromEntries([...text.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(([,name,value=''])=>[name,value]))
 return {id:own.id??'',dataset:Object.fromEntries(Object.entries(own).filter(([name])=>name.startsWith('data-')).map(([name,value])=>[camel(name.slice(5)),value])),
  classList:{contains:name=>(own.class??'').split(' ').includes(name)},card:/\bface\b/.test(own.class),keys:(own['aria-keyshortcuts']??'').split(' ').filter(Boolean)}
})
const strokes=['1','2','3','4','5',' ','Enter','Escape','ArrowLeft','ArrowRight','f','i','s','r','v'].flatMap(k=>k.startsWith('Arrow')?[press(k),press(k,true)]:[press(k)])
let told=0,reached=0
// Each key that a button names does what the button does, and each key has a button that does the same
function same(what,html,seen,far=()=>false){
 const all=buttons(html),hand=all.filter(b=>b.card),acts=new Set(all.map(b=>actOf(b,hand)))
 for(const b of all)for(const name of b.keys){
  const [key,shift]=name.split('+').reverse(),n=actFor(seen,press(named[key.toLowerCase()]??key,shift==='Shift'))
  assert(n>0,what+' names the key '+name+' that does nothing');assert.equal(actOf(b,hand),n,what+' the key '+name);told++
 }
 for(const stroke of strokes){
  const n=actFor(seen,stroke)
  if(!n||far(n))continue
  assert(acts.has(n),what+' has no button for act '+n+', the key '+stroke.key);reached++
 }
 for(const n of allowed(seen))assert(acts.has(n),what+' has no button for act '+n)
}
const index=await readFile('src/index.html','utf8'),ways=[-2,-1,1,2].map(d=>({d,valid:true,n:50,points:50,delta:50}))
same('cabinet',index+bets+steering(ways,2),sight({place:0,...everything}))
const context={config:{enabled:true,music:true},choir:true,fast:false,soft:false,filter:-1,pairs:[]},page=(what,s,more={})=>{const {body,back=true}=pages[what]({s,...context,...more});return body+(back?'<button class="close" data-action="close"></button>':'')}
for(const s of [newRun(),aboard(14,5,some(2))]){
 same('title',front(s,true,''),sight({place:1}));same('new title',front(s,false,''),sight({place:1}))
 for(const what of ['settings','relics','stats','help','gallery','credits','nudge',...isDealt(s)?[]:['style']])same(what,page(what,s),sight({place:8}))
 same('settings over the title',page('settings',s,{menu:true}),sight({place:8}))
 same('tests',page('debug',s),sight({place:7}));for(const what of ['ports'])same(what,page(what,s),sight({place:6}))
}
const choices=aboard(14,5,some(2)).cards.slice(0,3)
for(const [picked,open] of [[0,false],[1,false],[0,true],[3,true]])same('playstyles',picker(choices,true),sight({place:2,cards:choices.length,picked,open}),n=>n===9&&!picked)
for(const site of [2,6,9]){
 const s=cleared(aboard(14,site,some(2)));s.choices=s.choices.length?s.choices:s.cards.slice(0,3);s.phase='draft'
 for(const open of [false,true])same('pack of floor '+site,page('draft',{...s,reroll:1}),sight({place:3,cards:3,open,rolls:1}))
}
for(const lives of [0,1])same('end',page('lost',{...lost(aboard(14,2,some(1))),lives}),sight({place:5,lives}),n=>n===18&&!lives)
// A finger that just misses a small key still means it, and the nearer one of two
const box=(name,x,y,width,height)=>({name,getBoundingClientRect:()=>({x,y,width,height})}),keys=[box('close',100,100,14,14),box('reroll',130,96,76,21),box('take',130,140,90,60)]
for(const [x,y,name] of [[107,107,'close'],[86,107,'close'],[84,107],[107,128,'close'],[107,130],[123,107,'close'],[131,107,'reroll'],[168,86,'reroll'],[168,84],[207,106],[168,127,'reroll'],[168,130],[221,170],[219,170,'take'],[168,202]])
 assert.equal(nearest(keys,x,y)?.name,name,x+' '+y)
const pair=[box('left',100,100,14,14),box('right',122,100,14,14)]
assert.equal(nearest(pair,117,107).name,'left');assert.equal(nearest(pair,119,107).name,'right');assert.equal(nearest([],0,0),undefined)
assert.equal(nearest([box('upper',100,100,14,14),box('lower',100,122,14,14)],107,119).name,'lower')
// The page that explains the game names every key, and none is torn from its meaning
const taught=pages.help({s:newRun(),...context}).body.split('<p>').at(-1).split('</p>')[0].split(/ |<br>/).map(hint=>hint.replaceAll('&nbsp;',' ').trim())
assert.deepEqual(taught,['1 / 2 / 3 · Suit','A / D · Nudge','Space · Spin','F · Leave floor','Shift + A / D · Two wedges','R · Reroll','V · Valve','I · Relics','S · Playstyle','M · Sound','Esc · Settings'])
// Each act that has a name is also carried out, whatever asks for it
const deeds=/^const deeds=\{\n([^]*?)\n\}/m.exec(await readFile('src/main.js','utf8'))[1],done=[...deeds.matchAll(/(?:^ |[,{])(\d+)(?=[:(])/gm)].map(m=>+m[1])
assert.deepEqual(done.toSorted((a,b)=>a-b),Array.from({length:21},(_,i)=>i+1))
assert(told>40&&reached>100)
console.log('[acts] ok keys='+told+' reached='+reached)
