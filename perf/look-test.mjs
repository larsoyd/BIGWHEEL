import assert from 'node:assert/strict'
import {mark as sources,measures} from '../verified/sources.mjs'
import {faults,mark} from './measure.mjs'
assert.equal(mark,sources(measures),'verified/look/rules.js is older than its sources, run: node verified/wasm.mjs')
// a small page that keeps to every rule, and one change for each rule that breaks it
const DARK=0x062a2c,words=(at,text,ink,more={})=>({at,text,ink,size:18,color:'rgb(255, 234, 187)',...more})
const page=()=>({wide:1920,high:1080,em:9,scrolls:[],
 texts:[words('face>name','Lucky Hook',[120,100,220,118]),words('caption>gain','+80',[120,140,150,154],{tag:true,ground:'#14803f,#075228',color:'rgb(255, 255, 255)'}),
  words('sum>b','−220',[120,170,190,200],{raised:true,size:36,face:'#ffb3a8,#d3222b',edge:'#3a0508'})],
 frames:[{at:'face>name',text:'Lucky Hook',box:[120,100,220,118],frame:[100,90,240,300]}],
 zones:[{at:'face',list:[{at:'face>name',text:'Lucky Hook',box:[120,100,220,118]},{at:'caption>gain',text:'+80',box:[120,140,150,154]}]}],
 parts:[{at:'effect',list:[{what:'Hearts pay',box:[120,210,180,224]},{what:'25',box:[184,210,200,224]}]}],
 middles:[{at:'crest>kind',text:'Rare',size:18,down:true,box:[150,100,190,114],frame:[140,95,200,119]}],
 lines:[{at:'left edge of sentences',list:[120,120.4,119.8]}]})
const found=(change,ground=[DARK,DARK])=>{const p=page();change?.(p);return faults(p,()=>ground).bad.map(f=>f.kind)}
assert.deepEqual(found(),[])
const broken={
 'outside right':[p=>p.frames[0].box[2]=240.2,'outside'],
 'outside above':[p=>p.frames[0].box[1]=89.8,'outside'],
 'closer than the gap':[p=>p.zones[0].list[1].box[1]=119.8,'touching'],
 'one on the other':[p=>p.zones[0].list[1].box=[130,104,160,112],'touching'],
 'number on its words':[p=>p.parts[0].list[1].box[0]=179.8,'touching'],
 'too far right':[p=>p.middles[0].box=[151.6,100,191.6,114],'off centre'],
 'too high':[p=>p.middles[0].box=[150,98.4,190,112.4],'off centre'],
 'ragged edge':[p=>p.lines[0].list[2]=118.6,'uneven'],
 'hidden by a scroll bar':[p=>p.scrolls.push({at:'sheet',by:12}),'scrolls'],
 'too small':[p=>p.texts[0].size=13,'small'],
 'faint on its ground':[p=>p.texts[0].color='rgb(60, 90, 90)','faint'],
 'faint on its tag':[p=>p.texts[1].color='rgb(20, 90, 50)','faint'],
 'gain on red':[p=>p.texts[1].ground='#c3222d,#860b17','wrong colour'],
 'cost in green':[p=>p.texts[2].face='#b8ffc9,#1fae54','wrong colour']}
for(const [name,[change,kind]] of Object.entries(broken))assert.deepEqual(found(change),[kind],name)
// just inside each limit
assert.deepEqual(found(p=>{p.frames[0].box[2]=240;p.zones[0].list[1].box[1]=120;p.lines[0].list[2]=119.2;p.middles[0].box=[151,100,191,114]}),[])
// a light spot under a light text counts as much as a dark one
assert.deepEqual(found(null,[DARK,0xfff0c1]),['faint'])
console.log('[look] ok rules='+mark+' broken='+Object.keys(broken).length)
