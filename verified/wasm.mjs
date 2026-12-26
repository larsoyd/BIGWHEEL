// Builds the proved rules as the modules that the game and its tests load
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {decisions,emitted} from './emitted.mjs'
import {open} from './module.mjs'
import {crates,files,flows,histories,labs,mark,measures,plain} from './sources.mjs'
const NAMED='link-arg=--strip-debug'
// The bytes of a module. Further flags are for trials, the game never gets those
export function compile(list,...flags){
 const work=mkdtempSync(join(tmpdir(),'wheel-rules-'))
 const rustc=(...args)=>execFileSync('rustc',['--edition','2021','-A','warnings','--target','wasm32-unknown-unknown','-C','opt-level=3','-C','panic=abort',
  '-C','target-feature=+simd128','-C','codegen-units=1',...flags,'-L',work,...args],{cwd:work,stdio:['ignore','ignore','inherit'],timeout:180000})
 try{
  const known=[]
  for(const [name,folder] of list){
   const last=name===list.at(-1)[0]
   mkdirSync(join(work,name))
   for(const [file,text] of files(folder))writeFileSync(join(work,name,file.replace('.rt','.rs')),plain(text))
   rustc('--crate-type',last?'cdylib':'rlib','--crate-name',name,join(name,'lib.rs'),...known.flatMap(k=>['--extern',k+'=lib'+k+'.rlib']),
    ...last?['-C','lto=fat',...flags.includes(NAMED)?[]:['-C','link-arg=--strip-all'],'-o','rules.wasm']:['-o','lib'+name+'.rlib'])
   known.push(name)
  }
  return readFileSync(join(work,'rules.wasm'))
 }finally{rmSync(work,{recursive:true,force:true})}
}
export const compiler=()=>execFileSync('rustc',['--version'],{encoding:'utf8'}).trim()
export const modules=[[crates,'src/rules.js'],[flows,'src/timing.js'],[measures,'verified/look/rules.js'],[histories,'verified/past/rules.js'],[labs,'verified/lab/rules.js']]
function build(list,target){
 const began=performance.now(),bytes=compile(list)
 new WebAssembly.Module(bytes)
 writeFileSync(new URL('../'+target,import.meta.url),[
  '// Built from the proved rules',
  "export const mark='"+mark(list)+"'",
  "export default '"+bytes.toString('base64url')+"'",
  ''].join('\n'))
 console.log('[wasm] bytes='+bytes.length+' sources='+mark(list)+' compiler="'+compiler()+'" ms='+Math.round(performance.now()-began))
}
// Where the decisions went. Names change nothing but the names, so the same build with them tells
export function places(bytes){
 const named=compile(crates,'-C',NAMED),{codes,names}=open(named),own=open(bytes).codes
 if(codes.length!==own.length||codes.some((code,i)=>!Buffer.from(code).equals(own[i])))throw Error('The build with names has other functions')
 return Object.fromEntries(Object.entries(decisions).map(([name,crate])=>{
  const at=names.flatMap((text,i)=>new RegExp('\\d'+crate+'\\d+(?:veil\\d+)?'+name+'(?![a-z_])').test(text)?[i]:[])
  if(at.length!==1)throw Error('The module has '+at.length+' functions for '+name)
  return [name,at[0]]
 }))
}
if(process.argv[1]===import.meta.filename){
 const only=process.argv[2]??''
 for(const [list,target] of modules)if(target.includes(only))build(list,target)
 const bytes=Buffer.from((await import('../src/rules.js')).default,'base64url')
 writeFileSync(new URL('gate/proofs/Emitted.antt',import.meta.url),emitted(bytes,places(bytes)))
}
