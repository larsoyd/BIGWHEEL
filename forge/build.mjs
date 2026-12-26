// Builds the modeler as the module that the game loads, and as a program if a place for it is given
import {execFileSync} from 'node:child_process'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {files,plain} from '../verified/sources.mjs'
import {crate,mark} from './sources.mjs'
const here=name=>new URL(name,import.meta.url).pathname
const work=mkdtempSync(join(tmpdir(),'wheel-forge-')),began=performance.now(),native=process.argv[2]&&resolve(process.argv[2])
const run=(tool,...args)=>execFileSync(tool,args,{cwd:work,stdio:['ignore','ignore','inherit'],timeout:300000})
const rustc=(...args)=>run('rustc','--edition','2021','-A','warnings','-C','opt-level=3','-C','panic=abort','-C','codegen-units=1',...args)
try{
 run('python3','-I',here('port.py'),work)
 // the check of a recipe is proved, and both builds use the same one
 for(const folder of [crate,'own'])mkdirSync(join(work,folder))
 for(const [name,text] of files(crate+'/src'))writeFileSync(join(work,crate,name.replace('.rt','.rs')),plain(text))
 const lean=['--target','wasm32-unknown-unknown','-C','target-feature=+simd128']
 rustc('--crate-name',crate,'--crate-type','rlib',...lean,'-o','librecipe.rlib',crate+'/lib.rs')
 rustc('--crate-name','forge','--crate-type','cdylib',...lean,'--extern','recipe=librecipe.rlib','-C','lto=fat','-C','link-arg=--strip-all','-o','forge.wasm','lib.rs')
 const bytes=readFileSync(join(work,'forge.wasm')),version=execFileSync('rustc',['--version'],{encoding:'utf8'}).trim()
 new WebAssembly.Module(bytes)
 writeFileSync(here('../src/forge.js'),"// Built from Bob's geometry and the recipes that call it\nexport const mark='"+mark()+"'\nexport default '"+bytes.toString('base64url')+"'\n")
 if(native){
  rustc('--crate-name',crate,'--crate-type','rlib','-o','own/librecipe.rlib',crate+'/lib.rs')
  rustc('--crate-name','forge','--crate-type','rlib','--extern','recipe=own/librecipe.rlib','-o','libforge.rlib','lib.rs')
  rustc('--extern','forge=libforge.rlib','-L','own','-o',native,here('native.rs'))
 }
 console.log('[forge] bytes='+bytes.length+' sources='+mark()+' compiler="'+version+'" ms='+Math.round(performance.now()-began))
}finally{rmSync(work,{recursive:true,force:true})}
