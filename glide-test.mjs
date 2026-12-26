import assert from 'node:assert/strict'
import {glider,merge,span} from './src/glide.js'
import {calm,frame as look,move,pose} from './src/flow.js'
import {crossTide,ready} from './src/crossing.js'
// A sheet whose size follows from the page inside it, on a clock that only this test turns
let ms=1000
globalThis.performance={now:()=>ms}
const turn=(seconds,hz=120)=>{const end=ms+seconds*1000;while(ms<end-1e-6){ms=Math.min(end,ms+1000/hz);look(ms)}}
const pages={small:[600,400],large:[1200,900],tall:[600,520]},corners={small:50,large:80,tall:50},types={small:10,large:20,tall:10}
function node(tag='div'){
 const set=new Set,kept=new Map,own={
  tag,children:[],childNodes:[],inert:false,scrollTop:0,clientLeft:10,clientTop:10,parent:null,
  style:{kept,setProperty:(name,v)=>kept.set(name,v),removeProperty:name=>kept.delete(name)},
  get className(){return [...set].join(' ')},set className(v){set.clear();for(const c of v.split(' ').filter(Boolean))set.add(c)},
  classList:{add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c)},
  append(...list){for(const n of list){n.remove();n.parent=own;own.children.push(n)}},
  prepend(...list){for(const n of list.reverse()){n.remove();n.parent=own;own.children.unshift(n)}},
  remove(){if(own.parent){own.parent.children=own.parent.children.filter(n=>n!==own);own.parent=null}},
  querySelectorAll:()=>own.ids??[],
  // styles look into the frame, so a large page that is still leaving would change its size
  get offsetWidth(){return parseFloat(kept.get('width')??pages[own.kind()][0]+300*own.children.slice(1).some(n=>n.page==='large'))},
  // a page that is held in its place gives the frame no height
  get offsetHeight(){return parseFloat(kept.get('height')??(own.children[0]?.style.position==='absolute'?20:pages[own.kind()][1]))},
  kind:()=>(own.children[0]??own).page??'small'
 }
 return own
}
globalThis.document={createElement:node}
const type=n=>n.style.kept.get('font-size')??(n.style.fontSize||(n.parent?type(n.parent):types[Object.keys(types).find(name=>n.classList.contains(name))]+'px'))
globalThis.getComputedStyle=n=>({fontSize:type(n),getPropertyValue:()=>n.style.kept.get('--corner')??corners[n.kind()]+'px'})
const write=(glide,sheet,page,options={})=>{
 const ids=[{removed:false,removeAttribute(name){assert.equal(name,'id');this.removed=true}}]
 const go=glide.turn('wide '+page,'<h2 id="modalHeading">'+page+'</h2>',options)
 Object.assign(sheet.children[0],{page,ids})
 go();return ids[0]
}
const size=sheet=>['width','height','--corner'].map(name=>parseFloat(sheet.style.kept.get(name)))
const seen=n=>Number(n.style.kept.get('opacity')??1)
const sheet=node('section'),glide=glider(sheet)
look(ms)

// a dialog that was closed opens with its page in place
write(glide,sheet,'small',{open:false});turn(.02)
assert.equal(sheet.children.length,1);assert(!sheet.classList.contains('gliding'));assert.equal(sheet.style.kept.size,0)
assert.equal(sheet.className,'glass wide small');assert.equal(sheet.children[0].className,'leaf wide small')

// another page: the frame moves from the old size to the new one, and both pages stay in place
const first=sheet.children[0],id=first.ids[0]
write(glide,sheet,'large',{open:true})
assert.deepEqual(sheet.children.map(n=>n.page),['large','small'],'the new page comes first, so that it is the one a search finds')
const second=sheet.children[0]
assert.deepEqual(size(sheet),[600,400,50]);assert.deepEqual([seen(second),seen(first)],[0,1])
assert(first.inert&&id.removed&&first.classList.contains('past'))
assert.equal(first.style.left,'calc(50% - 290px)');assert.equal(first.style.top,'calc(50% - 190px)')
assert.equal(second.style.left,'calc(50% - 590px)')
// each page keeps the size of its own letters, whatever the frame is by now
assert.deepEqual([type(sheet),type(first),type(second)],['10px','10px','20px'])
assert(sheet.classList.contains('gliding'))
turn(.19);assert.deepEqual(sheet.children,[second],'the old page is gone before the frame has arrived');assert(sheet.classList.contains('gliding'))
turn(.4);assert(!sheet.classList.contains('gliding'));assert.equal(sheet.style.kept.size,0);assert.equal(second.style.left,'');assert.equal(second.style.kept.size,0);assert.equal(second.style.fontSize,'');assert.equal(type(second),'20px')

// a page that is turned on the way goes on from the size, speed and strength that are shown
write(glide,sheet,'small',{open:true});turn(.1)
const third=sheet.children[0],[w,h]=size(sheet),speed=pose(sheet).w[1],half=seen(third)
assert(half>0&&half<1&&w>600&&w<1200&&speed<0)
write(glide,sheet,'tall',{open:true})
assert.deepEqual(size(sheet).slice(0,2),[w,h]);assert.equal(pose(sheet).w[1],speed);assert.equal(seen(third),half)
assert.deepEqual(sheet.children.map(n=>n.page),['tall','large','small'],'each page that goes ends its own way')
assert.equal(type(sheet.children[1]),'20px')
let last;while(sheet.classList.contains('gliding')){last=sheet.offsetWidth;turn(1/120)}
assert(Math.abs(last-sheet.offsetWidth)<2,'the frame arrives at the size that the page has alone, '+last)
turn(.5);assert.deepEqual(sheet.children.map(n=>n.page),['tall']);assert.equal(sheet.style.kept.size,0)

// pages that are flicked through leave nothing behind
for(const page of ['small','large','tall','small','large'])write(glide,sheet,page,{open:true}),turn(.03)
turn(.6);assert.deepEqual(sheet.children.map(n=>n.page),['large']);assert.equal(sheet.children[0].style.position,'')
write(glide,sheet,'tall',{open:true});turn(.02);write(glide,sheet,'small',{open:false});assert.deepEqual(sheet.children.map(n=>n.page),['small'])
turn(.5);assert(!sheet.classList.contains('gliding'));write(glide,sheet,'tall',{open:true});turn(.5)

// the same page written anew stays on its node, and lies as it will at rest meanwhile
{
 const leaf=sheet.children[0],anew=(page,options)=>{const go=glide.turn('wide '+page,'',{open:true,same:true,...options});leaf.page=page;go()}
 anew('large');assert.deepEqual(sheet.children,[leaf]);assert.deepEqual(size(sheet),[600,520,50]);assert.equal(leaf.className,'leaf wide large')
 assert.deepEqual([leaf.style.position,leaf.style.left,leaf.style.width],['absolute','calc(50% - 590px)','1200px'])
 turn(.1);const [w]=size(sheet);assert(w>600&&w<1200);anew('tall');assert.equal(size(sheet)[0],w);assert.equal(leaf.style.width,'600px')
 let high=1e4;while(sheet.classList.contains('gliding')){high=Math.min(high,sheet.offsetHeight);turn(1/120)}
 assert(high>519,'the frame closes to '+high)
 turn(.5);assert.equal(leaf.style.position,'');assert.equal(sheet.style.kept.size,0);assert(!sheet.classList.contains('gliding'))
 anew('tall');assert(!sheet.classList.contains('gliding'))
}

// a part of a page that changes takes the frame along
glide.part(()=>{sheet.children[0].page='small'})
assert.deepEqual(size(sheet),[600,520,50]);turn(.05);assert(size(sheet)[1]<520);turn(.5);assert.equal(sheet.style.kept.size,0)
glide.part(()=>{});assert(!sheet.classList.contains('gliding'))

// without motion the frame has its size at once, and the pages fade
calm(true);write(glide,sheet,'large',{open:true});assert.equal(sheet.style.kept.has('width'),false);assert.equal(seen(sheet.children[0]),0)
turn(.3);assert.deepEqual(sheet.children.map(n=>n.page),['large']);calm(false)

// long ways take longer, within limits
assert(span(0,0)>=.16&&span(9000,9000)<=.42&&span(100,0)<span(700,0))

// The same page is written again on its own nodes. Only what differs is touched
{
 const make=(nodeName,attributes={},...childNodes)=>{
  const own={nodeName,attrs:{...attributes},childNodes,touched:0,
   get dataset(){return Object.fromEntries(Object.entries(own.attrs).filter(([name])=>name.startsWith('data-')).map(([name,v])=>[name.slice(5),v]))},
   insertBefore(n,next){n.up?.childNodes.splice(n.up.childNodes.indexOf(n),1);n.up=own;own.childNodes.splice(next?own.childNodes.indexOf(next):own.childNodes.length,0,n)},
   get attributes(){return Object.entries(own.attrs).map(([name,value])=>({name,value}))},hasAttribute:name=>name in own.attrs,getAttribute:name=>own.attrs[name]??null,
   setAttribute(name,v){own.attrs[name]=v;own.touched++},removeAttribute(name){delete own.attrs[name];own.touched++},
   isEqualNode:other=>JSON.stringify(told(own))===JSON.stringify(told(other)),
   append(n){n.up=own;own.childNodes.push(n)}}
  for(const n of childNodes)n.up=own
  return Object.assign(own,leaving(own))
 }
 const leaving=own=>({replaceWith(n){own.up.childNodes.splice(own.up.childNodes.indexOf(own),1,n);n.up=own.up},remove(){own.up.childNodes.splice(own.up.childNodes.indexOf(own),1)}})
 const text=data=>{const own={nodeName:'#text',data};return Object.assign(own,leaving(own))}
 const told=n=>n.childNodes?[n.nodeName,n.attrs,n.childNodes.map(told)]:n.data
 const on=make('B',{},text('On')),key=make('BUTTON',{'aria-pressed':'true',class:'told'},text('Sound '),on),icon=make('CANVAS',{'data-model':'3'}),calmly=make('P',{},text('same')),extra=make('I')
 const page=make('DIV',{},key,icon,calmly,extra)
 const want=()=>make('DIV',{},make('BUTTON',{'aria-pressed':'false'},text('Sound '),make('B',{},text('Off'))),make('CANVAS',{'data-model':'5'}),make('P',{},text('same')))
 merge(page,want());assert.deepEqual(told(page),told(want()))
 assert.equal(page.childNodes[0],key,'the focus stays on the same key');assert.equal(key.childNodes[1],on);assert.equal(calmly.touched,0)
 assert.notEqual(page.childNodes[1],icon,'another picture gets a canvas of its own')
 // a movement keeps its styles, which the page knows nothing about
 key.setAttribute('style','opacity:0');merge(page,want());assert.equal(key.attrs.style,'opacity:0');const sized=want();sized.childNodes[0].setAttribute('style','--n:3');merge(page,sized);assert.equal(key.attrs.style,'--n:3')
 merge(page,make('DIV',{},...want().childNodes,make('U')));assert.equal(page.childNodes.length,4)
 // keys are known by what they do, so one that comes or goes leaves the others on their nodes
 const row=(...names)=>make('DIV',{},make('P',{},text(names.join())),...names.map(name=>make('BUTTON',name==='take'?{'data-take':'','data-action':'take-'+names.length}:{'data-action':name},text(name)))),deck=row('take','again')
 const [hint,take,again]=deck.childNodes;merge(deck,row('skip','take','again'));assert.deepEqual(told(deck),told(row('skip','take','again')));assert.deepEqual([deck.childNodes[0],...deck.childNodes.slice(2)],[hint,take,again])
 merge(deck,row('take','again'));assert.deepEqual(deck.childNodes,[hint,take,again]);merge(deck,row('again','take'));assert.deepEqual(deck.childNodes,[hint,again,take])
 // one that is on its way out is not taken over
 take.inert=true;merge(deck,row('again','take'));assert(!deck.childNodes.includes(take)&&deck.childNodes[1]===again&&deck.childNodes.length===3)
 merge(deck,row());assert.deepEqual(deck.childNodes,[hint])
}

// The tide covers everything before the stage behind it changes, and stays until that is ready
{
 let tide,open
 const order=[],height=()=>parseFloat((tide.style.kept.get('translate')??'0px 0px').split(' ')[1]),later=()=>new Promise(done=>setImmediate(done))
 const flood=async seconds=>{for(let i=0;i<seconds*60;i++){turn(1/60);await later()}}
 globalThis.innerHeight=1000
 document.body={append(n){tide=n;n.parent={children:[n]}}}
 document.createElement=()=>Object.assign(node(),{setAttribute(){}})
 const crossed=crossTide(()=>{order.push(['arrive',height()]);return new Promise(done=>{open=done})},()=>order.push(['leaving',height()])).then(()=>order.push(['over']))
 assert.equal(height(),1280);await flood(.4);assert.equal(order.length,0);assert(height()>0&&height()<1280)
 await flood(.5);assert.deepEqual(order,[['arrive',0]]);await flood(3);assert.equal(order.length,1,'it waits');assert.equal(height(),0)
 open();await later();assert.deepEqual(order[1],['leaving',0]);await flood(.5);assert(height()<0);assert.equal(order.length,2)
 await flood(.8);await crossed;assert.deepEqual(order[2],['over']);assert.equal(tide.parent,null)
 // a stage that fails is not left behind a closed tide
 const failed=crossTide(()=>Promise.reject(Error('no harbor'))).catch(e=>e.message);await flood(1);const lost=tide;await flood(.4);assert(height()>0,'it goes on over a stage that is not there');await flood(.9);assert.equal(await failed,'no harbor');assert.equal(lost.parent,null)
 // without motion a dark page covers the change, and it neither rises nor falls
 calm(true);const quiet=[],dark=()=>+(tide.style.kept.get('opacity')??1);const still=crossTide(async()=>{quiet.push('arrive',dark())},()=>quiet.push('leaving',dark()));assert.equal(dark(),0);await flood(.06);assert(dark()>0&&dark()<1);assert.equal(height(),0)
 await flood(.12);assert.deepEqual(quiet,['arrive',1,'leaving',1]);await flood(.2);await still;assert.equal(tide.parent,null);calm(false)
}
// Each part is asked until it is ready, and the one that never is gets named
{
 let clock=0;const step=async()=>{clock+=.1},parts={scene:()=>clock>.3,icons:()=>true}
 assert.deepEqual(await ready(parts,1.5,step,()=>clock),[]);assert(clock<.5)
 clock=0;assert.deepEqual(await ready({...parts,dial:()=>false},1.5,step,()=>clock),['dial']);assert(clock>=1.5&&clock<1.7)
}
console.log('[glide] ok')
