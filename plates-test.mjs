// Sheets that are drawn from a mesh are finished a few poses at a time and never shown empty
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const {outputFiles}=await build({entryPoints:['src/sheets.js'],bundle:true,write:false,format:'esm',plugins:[{name:'pictures',setup(api){
 api.onLoad({filter:/\.webp$/},({path})=>({contents:'export default '+JSON.stringify(path.split('/').at(-1)),loader:'js'}))
}}]})
globalThis.document={createElement:()=>({getContext(){const node=this;return {drawImage(from,...box){(node.drawn??=[]).push([from,...box])},clearRect(){}}}})}
globalThis.Image=class{naturalWidth=1440}
const {default:strips,hold,picture,develop,drawWith,still,onShelf}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))
const first=strips.length,cells=sheet=>sheet.drawn.map(([from,...box])=>box)
const grid=Array.from({length:24},(_,k)=>[k%6*160,Math.floor(k/6)*160])
let now=0,calls=[],works=true
const clock=()=>now
drawWith((c,id,f,x,y,size)=>{
 now+=.2
 if(works){calls.push([id,f]);c.drawImage('mesh '+id+' '+f,x,y,size,size)}
 return works
})

hold('run',[first+3,first+7])
const early=picture(first+3)
assert.deepEqual(cells(early),grid,'every place holds the front pose at once')
assert.deepEqual(calls,[[first+3,2]],'which takes a single drawing')
assert.equal(picture(first+3),early,'and is made once')
calls=[]
let frames=0
while(picture(first+3)===early||picture(first+7).drawn[0][0].drawn){
 const before=calls.length
 develop(.7,clock);frames++
 assert(calls.length-before<=4,'one frame drew '+(calls.length-before)+' poses')
 assert(frames<40,'the sheets are never finished')
}
for(const id of [3,7]){
 const sheet=picture(first+id)
 assert.deepEqual([sheet.width,sheet.height],[960,640])
 assert.deepEqual(sheet.drawn,grid.map(([x,y],k)=>['mesh '+(first+id)+' '+2*k,x,y,160,160]),'each pose lies in its place')
}
const done=calls.length
develop(9,clock)
assert.equal(calls.length,done,'a finished sheet is left alone')

const old=picture(first+3)
hold('run',[first+7])
hold('run',[first+3,first+7])
develop(99,clock)
assert.notEqual(picture(first+3),old,'a sheet that nobody wanted is let go')
assert.equal(picture(first+3).drawn.length,24)

assert(onShelf(first+9).sheet,'without a still the shelf shows the sheet')
await still(first+9)
assert.deepEqual(onShelf(first+9).front.drawn,[['mesh '+(first+9)+' 2',0,0,160,160]],'the still is the front pose')

works=false
hold('run',[first+20])
develop(9,clock)
const flat=picture(first+20).drawn[0][0].drawn[0]
assert.equal(flat[0].src,'newcomers.webp')
assert.deepEqual(flat.slice(1),[20%9*160,Math.floor(20/9)*160,160,160,0,0,160,160],'without WebGL the front pose comes from the picture of all models')
console.log('[plates] ok frames='+frames+' poses='+done)
