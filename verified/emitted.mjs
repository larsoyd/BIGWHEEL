// Turns small functions of a built module into terms for the proof checker
import {open,reader} from './module.mjs'

// Decisions that have a function of their own in the module, by the crate that they come from
export const decisions={place:'draws',seed:'draws',plays:'draws',moves:'draws',newest:'vault'}
const I32=0x7f,I64=0x7e
// What each instruction is called in the proofs, what it takes and what it gives
const pairs={0x51:['same',I64,I32],0x52:['other',I64,I32],0x54:['less',I64,I32],0x5a:['no_less',I64,I32],0x7c:['add',I64,I64],0x7d:['sub',I64,I64],
 0x82:['rem',I64,I64],0x72:['or',I32,I32],0x86:['shl',I64,I64],0x88:['shr',I64,I64]}
const plainOps={...Object.fromEntries(Object.entries(pairs).map(([code,[name]])=>[code,name])),0x50:'is_zero',0x1b:'select'}

// A function as nested steps. Anything that the proofs know nothing of is an error
export function lift(body){
 const r=reader(body)
 if(r.number())throw Error('A function with places of its own')
 const steps=()=>{
  const out=[]
  for(;;){
   const from=r.at,code=r.next(),raw=()=>body.subarray(from,r.at)
   if(code===0x0b)return out
   if(code===0x20||code===0x21)out.push({does:code===0x20?'get':'keep',n:r.number(),raw:raw()})
   else if(code===0x42)out.push({does:'put',n:r.word(64),raw:raw()})
   else if(code===0x02){if(r.next()!==0x40)throw Error('A block with a result');out.push({does:'block',steps:steps()})}
   else if(code===0x0d)out.push({does:'leave',n:r.number(),raw:raw()})
   else if(code===0x0f){out.push({does:'give',raw:raw()});if(r.next()!==0x0b)throw Error('Steps after a result');return out}
   else if(code===0x41){
    // a complaint is a call that never comes back
    r.word(32)
    if(r.next()!==0x10)throw Error('A number of 32 bits')
    r.number()
    if(r.next()!==0||r.next()!==0x0b)throw Error('A call that comes back')
    out.push({does:'stop',raw:Uint8Array.of(0)})
    return out
   }else if(plainOps[code])out.push({does:plainOps[code],raw:raw()})
   else throw Error('An unknown instruction 0x'+code.toString(16))
  }
 }
 const out=steps()
 if(r.at!==body.length)throw Error('Bytes after the end')
 return out
}
const last=['give','stop']
export const term=steps=>steps.reduceRight((rest,{does,n,steps:inner})=>
 last.includes(does)?does:does==='block'?'block ('+term(inner)+') ('+rest+')':does==='leave'?'leave '+n+' ('+rest+')':'then '+(n===undefined?does:'('+does+' '+n+')')+' ('+rest+')','done').replaceAll('(done)','done').replaceAll('(give)','give').replaceAll('(stop)','stop')
const bytes=steps=>steps.flatMap(s=>s.does==='block'?[0x02,0x40,...bytes(s.steps),0x0b]:[...s.raw])
// Runs steps in a real engine, on whole numbers. No answer means that it stopped
export function run(steps,takes,gives,given){
 const part=(id,...body)=>[id,body.length%128+128,body.length>>7,...body],code=[0,...bytes(steps),0x0b]
 const module=new WebAssembly.Module(Uint8Array.from([0,97,115,109,1,0,0,0,...part(1,1,0x60,takes.length,...takes,1,gives),...part(3,1,0),...part(7,1,1,102,0,0),...part(10,1,code.length%128+128,code.length>>7,...code)]))
 const {f}=new WebAssembly.Instance(module).exports
 try{
  const said=f(...given.map((n,i)=>takes[i]===I64?n:Number(n)))
  return BigInt.asUintN(gives===I64?64:32,BigInt(said))
 }catch(error){if(error instanceof WebAssembly.RuntimeError)return null;throw error}
}
const byName={i32:I32,i64:I64},MOST=2n**64n-1n
const edges=[0n,1n,2n,5n,14n,16n,20n,21n,63n,64n,2n**32n-1n,2n**32n,2n**53n-1n,2n**63n,MOST],few=[0n,1n,2n,7n]
const all=(lists)=>lists.reduce((out,list)=>out.flatMap(row=>list.map(n=>[...row,n])),[[]])
// Every instruction and every decision on numbers at the edges, with what the engine makes of them
function trials(found){
 const out=[],get=n=>({does:'get',n,raw:[0x20,n]})
 const put=(code,given,said)=>out.push('trial ('+code+') [ '+given.join(', ')+' ] '+(said===null?'None':'(Some '+said+')'))
 for(const [code,[name,takes,gives]] of Object.entries(pairs)){
  const steps=[get(0),get(1),{does:name,raw:[+code]}]
  for(const given of all(takes===I64?[edges,edges]:[few,few]))put(term(steps),given,run(steps,[takes,takes],gives,given))
 }
 const zero=[get(0),{does:'is_zero',raw:[0x50]}],either=[get(0),get(1),get(2),{does:'select',raw:[0x1b]}]
 for(const n of edges)put(term(zero),[n],run(zero,[I64],I32,[n]))
 for(const given of all([[3n],[9n],few]))put(term(either),given,run(either,[I64,I64,I32],I64,given))
 for(const [name,{steps,takes,gives}] of Object.entries(found)){
  const lists=takes.length>2?all(takes.map((_,i)=>i%2?[1n,2n]:[0n,2n])):all(takes.map(()=>edges))
  for(const given of lists)put(name,given,run(steps,takes.map(t=>byName[t]),byName[gives[0]],given))
 }
 return out
}
export function emitted(module,places){
 const {codes,funcs}=open(module),found=Object.fromEntries(Object.entries(places).map(([name,at])=>[name,{at,steps:lift(codes[at]),...funcs[at]}]))
 return ['-- Written by the build from the functions that are in the module of the page','',
  'from Prim.Native.Nat use ℕ','from RattleGenerated.Prelude use List, None, Option, Some, [], ◌∷◌','from Rattle.gate.specs.Machine use','    Code, add, block, done, get, give, is_zero, keep, leave, less, no_less, or, other, put, rem, same, select, shl, shr,','    stop, sub, then','',
  ...Object.entries(found).flatMap(([name,{at,steps}])=>['-- function '+at,'abbrev pub '+name+' : Code',name+' = '+term(steps),'']),
  'pub record Trial : Type 0 where','  pub code : Code','  pub given : List ℕ','  pub told : Option ℕ','',
  'abbrev pub trial : Code → List ℕ → Option ℕ → Trial','trial code given told = record { code = code; given = given; told = told }','',
  '-- What a real engine answers','abbrev pub trials : List Trial','trials = [',trials(found).map(t=>'  '+t).join(',\n'),' ]',''].join('\n')
}
