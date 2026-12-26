import {compile,hand,sorted,words as build} from './modeler.js'
import {ask} from './engine.js'
import {shapeWords} from './wire.js'
// Models made for one card have numbers behind all that are drawn by hand
export const FIRST=1000
// A plain coin, for a solid that the modeler can't close
export const SPARE=[1,300,0,0,400,25,1,1,0,1,8,48,0,500,119,500,80,480,120,1,0,30,0]
const stock=[],places=new Map()
// Gives a card its place. The model itself is made when somebody wants it
export function claim(key,seed,card){
 if(!places.has(key)){
  places.set(key,FIRST+stock.length)
  stock.push({ask:shapeWords(seed,card)})
 }
 return places.get(key)
}
const order=entry=>entry.words??=ask(entry.ask)
function finish(entry,said){
 entry.model=sorted(said)
 if(entry.model.refused){
  console.warn('[foundry] refused='+entry.model.refused+' solid='+entry.model.at+' card='+entry.ask.slice(1,3))
  entry.words=SPARE;entry.model=sorted(build(SPARE))
 }
 entry.done?.()
}
// The model behind a number, made on the spot if no worker got to it in time
export function made(place){
 const entry=stock[place-FIRST]
 if(!entry.model)finish(entry,build(order(entry)))
 return entry
}
export const known=place=>!!stock[place-FIRST]?.model

// This runs in the worker: the modeler comes first, then one recipe at a time
const listen=hand=>{
 let make
 onmessage=({data})=>{
  if(!make){make=hand(new WebAssembly.Instance(data));return}
  const said=make(data.words)
  postMessage({place:data.place,said},[said.packed.buffer])
 }
}
export const script='('+listen+')('+hand+')'
let worker
function hire(spawn){
 try{
  const own=spawn()
  own.onmessage=({data:{place,said}})=>{
   const entry=stock[place-FIRST]
   if(!entry.model)finish(entry,said)
  }
  // without a worker the page makes the models that are still wanted by itself
  own.onerror=event=>{
   event?.preventDefault?.()
   worker=null
   for(const [i,entry] of stock.entries())if(entry.promise&&!entry.model)setTimeout(()=>made(FIRST+i))
  }
  own.postMessage(compile())
  return own
 }catch{return null}
}
const blob=()=>new Worker(URL.createObjectURL(new Blob([script],{type:'text/javascript'})))
// Has models made beside the page, and says when all of them are there
export function want(list,spawn=blob){
 return Promise.all(list.filter(place=>place>=FIRST).map(place=>{
  const entry=stock[place-FIRST]
  if(entry.model)return
  return entry.promise??=new Promise(done=>{
   entry.done=done
   if(worker===undefined)worker=hire(spawn)
   if(worker)worker.postMessage({place,words:order(entry)})
   else setTimeout(()=>made(place))
  })
 }))
}
