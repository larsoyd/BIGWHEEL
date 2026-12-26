import code,{mark} from './forge.js'
export {mark}
// Why a recipe was not built, by the number that the modeler gives
export const refusals=['','garbled','hollow','open','huge']
let compiled
// Bob's geometry, compiled once for the page and every worker that it starts
export const compile=()=>compiled??=new WebAssembly.Module(Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)))
// Runs a recipe. This also works inside a worker, so it leans on nothing outside
export const hand=instance=>words=>{
 const {memory,room,build,figures,bytes,size}=instance.exports
 const at=room(words.length),list=new Uint32Array(memory.buffer,at,words.length)
 list.set(words)
 // a number that does not fit would wrap round to another recipe
 const lost=list.findIndex((n,i)=>n!==words[i])
 if(lost>=0)return {figures:[1,lost],packed:new Int16Array}
 const count=build()
 return {figures:Array.from(new Float64Array(memory.buffer,figures(),count)),packed:new Int16Array(memory.buffer,bytes(),size()).slice()}
}
// Names what was built: meshes that are packed as the game draws them, and the joints that move them
export function sorted({figures:told,packed}){
 if(told[0])return {refused:told[0],at:told[1]}
 const [,parts,joints,mended,unit]=told
 let k=5,from=0
 const meshes=Array.from({length:parts},()=>{
  const [vertices,indices,joint,ink,shells,volume,area]=told.slice(k,k+=7),mesh={vertices,indices,joint,ink,shells,volume,area,from}
  from+=2*(7*vertices+indices)
  return mesh
 })
 const rig=Array.from({length:joints},()=>{
  const [parent,slides,x,y,z,axis,low,high]=told.slice(k,k+=8)
  return {parent,slides:!!slides,pivot:[x,y,z],axis,low,high}
 })
 return {meshes,rig,mended,unit,packed}
}
// Paints the model that this instance built last, for a machine without a graphics card
export const brush=instance=>(poses,inks,side,time=0)=>{
 const {memory,desk,paint}=instance.exports,list=[time,inks.length/3,...inks,...poses.flatMap(pose=>pose.elements)],at=desk(list.length)
 new Float32Array(memory.buffer,at,list.length).set(list)
 const from=paint(side)
 return new Uint8ClampedArray(memory.buffer,from,4*side*side).slice()
}
let own
const mine=()=>own??=new WebAssembly.Instance(compile())
export const words=list=>hand(mine())(list)
export const model=list=>sorted(words(list))
export const picture=(...how)=>brush(mine())(...how)
