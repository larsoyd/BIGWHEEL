import rules from './rules.js'
let code,say
// The compiled rules, for this page and for every worker that it starts
export const compiled=()=>code??=new WebAssembly.Module(Uint8Array.from(atob(rules.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)))
export const voice=instance=>words=>{
 const {memory,room,ask,said}=instance.exports,at=room(words.length)
 new Float64Array(memory.buffer,at,words.length).set(words)
 const size=ask()
 return Array.from(new Float64Array(memory.buffer,said(),size))
}
// Puts one question to the proved rules, as a list of whole numbers. An empty answer is a no
export function ask(...words){
 say??=voice(new WebAssembly.Instance(compiled()))
 return say(words.flat())
}
