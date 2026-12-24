import assert from 'node:assert/strict'
import {glider,span} from './src/glide.js'
import {crossTide} from './src/crossing.js'
// A sheet whose size follows from the page inside it, and motions that only this test ends
const pages={small:[600,400],large:[1200,900],tall:[600,520]}
const played=[]
function node(tag='div'){
 const set=new Set,own={
  tag,children:[],style:{},inert:false,scrollTop:0,clientLeft:10,clientTop:10,parent:null,opacity:'1',
  get className(){return [...set].join(' ')},set className(v){set.clear();for(const c of v.split(' ').filter(Boolean))set.add(c)},
  classList:{add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c)},
  append(...list){for(const n of list){n.remove();n.parent=own;own.children.push(n)}},
  replaceChildren(...list){for(const n of [...own.children])n.remove();own.append(...list)},
  remove(){if(own.parent){own.parent.children=own.parent.children.filter(n=>n!==own);own.parent=null}},
  querySelectorAll:()=>own.ids??[],
  get offsetWidth(){return own.now?.w??pages[own.kind()][0]},
  get offsetHeight(){return own.now?.h??pages[own.kind()][1]},
  kind:()=>(own.children[0]??own).page??'small',
  animate(frames,options){
   const run={node:own,frames,options,ended:false,cancel(){run.ended=true;run.stop?.(Error('cancelled'))}}
   run.finished=new Promise((done,stop)=>{run.end=()=>{run.ended=true;done()};run.stop=stop})
   run.finished.catch(()=>{});played.push(run);return run
  }
 }
 return own
}
globalThis.document={createElement:node}
const corners={small:'50px',large:'80px',tall:'50px'}
globalThis.getComputedStyle=n=>({opacity:n.opacity,getPropertyValue:()=>corners[n.kind()]})
const live=()=>played.filter(run=>!run.ended)
const write=(glide,sheet,page,options={})=>{
 const ids=[{removed:false,removeAttribute(name){assert.equal(name,'id');this.removed=true}}]
 const move=glide.turn('wide '+page,'<h2 id="modalHeading">'+page+'</h2>',options)
 Object.assign(sheet.children[0],{page,ids})
 move();return ids[0]
}
const sheet=node('section'),glide=glider(sheet)

// a dialog that was closed opens with its page in place
write(glide,sheet,'small',{open:false})
assert.equal(sheet.children.length,1);assert.equal(played.length,0)
assert.equal(sheet.className,'glass wide small');assert.equal(sheet.children[0].className,'leaf wide small')

// another page: the frame moves from the old size to the new one, and both pages stay where they are
const first=sheet.children[0],id=first.ids[0]
write(glide,sheet,'large',{open:true})
assert.deepEqual(sheet.children.map(n=>n.page),['large','small'],'the new page comes first, so that it is the one a search finds')
let [frame,comes,leaves]=live()
assert.deepEqual(frame.frames,[{width:'600px',height:'400px','--corner':'50px'},{width:'1200px',height:'900px','--corner':'80px'}])
assert.equal(frame.node,sheet);assert.equal(comes.node,sheet.children[0]);assert.equal(leaves.node,first)
assert(first.inert&&id.removed&&first.classList.contains('past'))
assert.equal(first.style.left,'calc(50% - 290px)');assert.equal(first.style.top,'calc(50% - 190px)')
assert.equal(sheet.children[0].style.left,'calc(50% - 590px)')
assert(sheet.classList.contains('gliding'))
assert(leaves.options.duration<frame.options.duration,'the old page is gone before the frame has arrived')
frame.end();await 0;await 0
assert.deepEqual(sheet.children.map(n=>n.page),['large']);assert(!sheet.classList.contains('gliding'))
assert.equal(sheet.children[0].style.left,'');assert.equal(live().length,0)

// a page that is turned on the way goes on from where the frame is, and leaves no third page behind
write(glide,sheet,'small',{open:true})
sheet.now={w:900,h:650};sheet.children[0].opacity='.4'
write(glide,sheet,'tall',{open:true})
delete sheet.now
;[frame,,leaves]=live()
assert.equal(frame.frames[0].width+' '+frame.frames[0].height,'900px 650px')
assert.deepEqual(sheet.children.map(n=>n.page),['tall','small']);assert.equal(live().length,3)
assert.equal(leaves.frames[0].opacity,'.4','it fades on from what was seen of it')
frame.end();await 0;await 0

// the same page at the same size is only written again, and without motion nothing moves
const before=played.length
write(glide,sheet,'tall',{open:true,same:true});assert.equal(played.length,before)
write(glide,sheet,'large',{open:true,soft:true});assert.equal(played.length,before)
assert.deepEqual(sheet.children.map(n=>n.page),['large'])

// a part of a page that changes takes the frame along
glide.part(()=>{sheet.children[0].page='tall'})
assert.deepEqual(live()[0].frames,[{height:'900px'},{height:'520px'}])
live()[0].end();await 0;await 0
glide.part(()=>{});assert.equal(live().length,0)
glide.part(()=>{sheet.children[0].page='large'},true);assert.equal(live().length,0)

// long ways take longer, within limits
assert(span(0,0)>=160&&span(9000,9000)<=420&&span(100,0)<span(700,0))

// The tide stays up until what lies behind it is ready
const order=[]
let ready
Object.assign(globalThis,{Element:{prototype:{animate(){}}},matchMedia:()=>({matches:false}),requestAnimationFrame:run=>setTimeout(run,0)})
document.body={append(){order.push('up')}}
document.createElement=()=>Object.assign(node(),{setAttribute(){},animate:(frames)=>({finished:Promise.resolve(order.push(frames[1].transform))}),remove(){order.push('gone')}})
const crossed=crossTide(false,covered=>{order.push('arrive '+covered);return new Promise(done=>{ready=done})},()=>order.push('leaving'))
await new Promise(done=>setTimeout(done,30))
assert.deepEqual(order,['up','translateY(0%)','arrive true'])
ready();await crossed
assert.deepEqual(order.slice(3),['translateY(-128%)','leaving','gone'])
// without motion the cards are still told that nothing covers them
const calm=[];await crossTide(true,async covered=>{calm.push('arrive '+covered)},()=>calm.push('leaving'))
assert.deepEqual(calm,['arrive false','leaving'])
console.log('[glide] ok')
