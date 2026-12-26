// Plants each fault in a copy of the source and wants the gate to name it. The untouched copy goes
// first, and nothing is told when that one is not clean
import {spawnSync} from 'node:child_process'
import {cp,mkdir,mkdtemp,readFile,rm,symlink,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,relative,resolve} from 'node:path'
import {planted} from './planted.mjs'
const [to,...rest]=process.argv.slice(2),only=rest.find(a=>a.startsWith('only='))?.slice(5).split(',')
if(!to)throw Error('Usage: node perf/flow/faults.mjs OUT_FOLDER [only=KIND,KIND]')
const out=resolve(to),list=planted.filter(({kind})=>!only||only.includes(kind)),temporary=await mkdtemp(join(tmpdir(),'bws-faults-')),tree=join(temporary,'tree')
const run=(...args)=>{const {status,stdout,stderr}=spawnSync(process.execPath,args,{encoding:'utf8',timeout:240000,maxBuffer:2**26});return {status,said:stdout+stderr}}
// what the gate says about a build
function judge(site,name,scenes){
 const folder=join(out,name),kinds=new Set
 let broken=''
 if(scenes.some(scene=>!scene)){
  const {status,said}=run('perf/flow/landing.mjs',site,folder,'clicks','only=printed','turns=2'),wrong=/\[landing\] renderer=\S+ read=\d+ wrong=(\d+)/.exec(said)?.[1]
  if(wrong===undefined)broken='landing status='+status+' '+said.slice(-300)
  else if(+wrong)kinds.add('drift')
 }
 const shown=scenes.filter(Boolean)
 if(shown.length){
  const {status,said}=run('perf/flow/lab.mjs',site,folder,'only='+shown.join(),'every=12')
  if(!said.includes('[lab] scenes='+shown.length)||/FAILED/.test(said))broken='lab status='+status+' '+said.slice(-300)
  for(const [,kind] of said.matchAll(/\[detect\] kind=(\S+)/g))kinds.add(kind)
 }
 return {kinds:[...kinds],broken}
}
const make=site=>{const {status,said}=run('build.mjs',site,'--site');if(status)throw Error('no build: '+said.slice(-400))}
let missed=0
try{
 const left=/^(node_modules|\..+|dist.*|output)$/
 await cp('.',tree,{recursive:true,filter:path=>!left.test(relative('.',path).split('/')[0])&&!path.includes('bazel-')})
 await symlink(resolve('node_modules'),join(tree,'node_modules'));await mkdir(out,{recursive:true})
 process.chdir(tree)
 const site=join(temporary,'site');make(site)
 const control=judge(site,'control',[...new Set(list.map(f=>f.scene))])
 console.log('[fault] kind=none told='+(control.kinds.join()||'nothing')+(control.broken&&' broken='+control.broken))
 if(control.kinds.length||control.broken)throw Error('The untouched build is not clean')
 for(const [n,{kind,file,edits,scene}] of list.entries()){
  const clean=await readFile(file,'utf8'),other=join(temporary,'site-'+n)
  let text=clean
  for(const [old,own] of edits){if(text.split(old).length!==2)throw Error('no single place for '+kind+' in '+file);text=text.replace(old,()=>own)}
  await writeFile(file,text);make(other);await writeFile(file,clean)
  const {kinds,broken}=judge(other,n+'-'+kind,[scene]),caught=!broken&&kinds.includes(kind)
  missed+=!caught
  console.log('[fault] kind='+kind+' scene='+(scene??'clicks')+' caught='+(caught?'yes':'no')+' told='+(kinds.join()||'nothing')+(broken&&' broken='+broken))
 }
}finally{process.chdir('/');await rm(temporary,{recursive:true,force:true,maxRetries:5,retryDelay:200})}
console.log('[fault] planted='+list.length+' missed='+missed)
process.exitCode=missed?1:0
