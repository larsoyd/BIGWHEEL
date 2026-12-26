// Builds the proved rules as the modules that the game and its tests load
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {crates,files,flows,histories,labs,mark,measures,plain} from './sources.mjs'
function build(list,target){
 const work=mkdtempSync(join(tmpdir(),'wheel-rules-')),began=performance.now()
 const rustc=(...args)=>execFileSync('rustc',['--edition','2021','-A','warnings','--target','wasm32-unknown-unknown','-C','opt-level=3','-C','panic=abort',
  '-C','target-feature=+simd128','-C','codegen-units=1','-L',work,...args],{cwd:work,stdio:['ignore','ignore','inherit'],timeout:180000})
 try{
  const known=[]
  for(const [name,folder] of list){
   const last=name===list.at(-1)[0]
   mkdirSync(join(work,name))
   for(const [file,text] of files(folder))writeFileSync(join(work,name,file.replace('.rt','.rs')),plain(text))
   rustc('--crate-type',last?'cdylib':'rlib','--crate-name',name,join(name,'lib.rs'),...known.flatMap(k=>['--extern',k+'=lib'+k+'.rlib']),
    ...last?['-C','lto=fat','-C','link-arg=--strip-all','-o','rules.wasm']:['-o','lib'+name+'.rlib'])
   known.push(name)
  }
  const bytes=readFileSync(join(work,'rules.wasm')),version=execFileSync('rustc',['--version'],{encoding:'utf8'}).trim()
  new WebAssembly.Module(bytes)
  writeFileSync(new URL(target,import.meta.url),[
   '// Built from the proved rules',
   "export const mark='"+mark(list)+"'",
   "export default '"+bytes.toString('base64url')+"'",
   ''].join('\n'))
  console.log('[wasm] bytes='+bytes.length+' sources='+mark(list)+' compiler="'+version+'" ms='+Math.round(performance.now()-began))
 }finally{rmSync(work,{recursive:true,force:true})}
}
const only=process.argv[2]??''
for(const [list,target] of [[crates,'../src/rules.js'],[flows,'../src/timing.js'],[measures,'look/rules.js'],[histories,'past/rules.js'],[labs,'lab/rules.js']])if(target.includes(only))build(list,target)
