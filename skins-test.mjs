import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {shorten} from './src/skins.js'
// Every picture that a style variable holds gets a short address, and only once it can be drawn
const log=[],set={}
globalThis.Image=class{
 set src(v){this.at=v;log.push('asks '+v)}
 get src(){return this.at}
 async decode(){log.push('has '+this.at);if(this.at==='./broken.webp')throw Error('no picture')}
}
let made=0
URL.createObjectURL=blob=>{log.push(blob.type+' '+blob.size);return 'blob:'+made++}
const rule=(selectorText,vars)=>({selectorText,style:Object.assign(Object.keys(vars),{getPropertyValue:name=>vars[name]})})
const sheets=(...rules)=>[{cssRules:rules}]
const root={style:{setProperty(name,value){log.push('sets');set[name]=value}}}
const picture='data:image/webp;base64,'+Buffer.from('twelve bytes').toString('base64')
const n=await shorten(root,sheets(rule(':root',{'--case':'url("'+picture+'")','--ink':'#17202a','--push':"url('"+picture+"')"}),rule('.g0',{'--card':'url('+picture+')'})))
assert.equal(n,2);assert.deepEqual(set,{'--case':'url("blob:0")','--push':'url("blob:1")'})
assert(log.includes('image/webp 12'));assert(log.indexOf('sets')>log.lastIndexOf('has blob:1'),'a picture was used before it was ready')
// files keep their address and are only made ready
for(const key of Object.keys(set))delete set[key]
assert.equal(await shorten(root,sheets(rule(':root',{'--case':"url('./surround.webp')"}))),1);assert.deepEqual(set,{});assert.equal(log.at(-1),'has ./surround.webp')
await assert.rejects(shorten(root,sheets(rule(':root',{'--case':"url('./broken.webp')",'--push':"url('"+picture+"')"}))));assert.deepEqual(set,{},'half of the pictures were swapped')
// the styles name their pictures where they are looked for
const names=[...read('src/deco.css','utf8').matchAll(/(--\w+):url\('SKIN_/g)].map(m=>m[1])
assert(names.length>=11);assert(read('src/deco.css','utf8').split('\n').find(l=>l.startsWith(':root')).split('SKIN_').length===names.length+1)
// A lobby wheel of its own size would be drawn anew on the way in
const lobbyWheel=[...read('src/lobby.css','utf8').matchAll(/#game\[data-lobby=home\] #wheel\{([^}]*)\}/g)].map(m=>m[1])
assert.equal(lobbyWheel.length,2)
for(const rule of lobbyWheel){assert(!/(^|;)(width|height):/.test(rule),'the lobby resizes the wheel: '+rule);assert.match(rule,/(^|;)scale:/)}
console.log('[skins] ok pictures='+names.length)
