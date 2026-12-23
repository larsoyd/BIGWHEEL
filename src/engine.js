import rules from './rules.js'
let engine
function open(){
 const code=Uint8Array.from(atob(rules.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
 return new WebAssembly.Instance(new WebAssembly.Module(code)).exports
}
// Puts one question to the proved rules, as a list of whole numbers. An empty answer is a no
export function ask(...words){
 engine??=open()
 const list=words.flat(),at=engine.room(list.length)
 new Float64Array(engine.memory.buffer,at,list.length).set(list)
 const size=engine.ask()
 return Array.from(new Float64Array(engine.memory.buffer,engine.said(),size))
}
