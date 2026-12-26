// Checks every proof, the modules and the native program, and writes down what was checked
import {execFileSync,spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {emitted} from './emitted.mjs'
import {hear,timed} from './hear.mjs'
import {open} from './module.mjs'
import {crates,flows,proofs,sums} from './sources.mjs'
import {compile,compiler,modules,places} from './wasm.mjs'
import {voice} from '../src/engine.js'
import {orders} from '../src/wire.js'

const here=import.meta.dirname,build=process.argv.slice(2),sum=bytes=>createHash('sha256').update(bytes).digest('hex')
const refuse=reason=>{console.error('[prove] refused: '+reason);process.exit(1)}
if(!build.length)refuse('reason=no_build_command usage="prove.mjs BUILD_COMMAND..."')
const before=JSON.stringify(sums())
const targets=Object.keys(proofs).map(name=>name==='wheel'?'//:wheel':'//'+name+':'+name)
targets.push('//flow/cli:flow_answers')
const {status,stdout,stderr}=spawnSync(build[0],[...build.slice(1),...targets],{cwd:here,encoding:'utf8',maxBuffer:2**28,timeout:3600000})
if(status!==0)refuse('reason=proofs status='+status+'\n'+stdout.slice(-4000)+stderr.slice(-4000))
const built=path=>RegExp('(?:program=|^\\s+)(\\S*'+path+')$','m').exec(stdout+stderr)?.[1]??refuse('reason=no_program name='+path)
const program=built('native/native'),clock=built('flow/cli/flow_answers')
console.log('[prove] crates='+Object.keys(proofs).length+' verdict=pass')

const load=async file=>Buffer.from((await import(join('..',file))).default,'base64url'),made={}
for(const [list,file] of modules){
 const bytes=await load(file)
 if(!bytes.equals(compile(list)))refuse('reason=other_module file='+file+' fix="node verified/wasm.mjs"')
 const {exports,imports,memories,starts,others,funcs}=open(bytes)
 made[file]={sum:sum(bytes),imports,memories,starts,others,exports:Object.fromEntries(exports.map(({name,kind,index})=>[name,kind==='func'?funcs[index].takes+'->'+funcs[index].gives:kind]))}
}
const page=await load('src/rules.js'),at=places(page)
if(readFileSync(join(here,'gate/proofs/Emitted.antt'),'utf8')!==emitted(page,at))refuse('reason=other_functions fix="node verified/wasm.mjs"')
console.log('[prove] modules='+modules.length+' decisions='+Object.keys(at).length)

// The same rules once more, stopping wherever a number would overflow
const careful=list=>{const made=new WebAssembly.Module(compile(list,'-C','overflow-checks=on','-C','debug-assertions=on'));return ()=>voice(new WebAssembly.Instance(made))}
const {talks,questioned}=await hear(program,{careful:careful(crates)()}),{asked,tapes}=timed(clock,careful(flows))
if(JSON.stringify(tapes)!==JSON.stringify(JSON.parse(readFileSync(join(here,'flow/answers.json')))))refuse('reason=other_tapes fix="node verified/flow/record.mjs '+clock+'"')
// Rules can give an answer or refuse to. A question that never got an answer has not been compared
for(const name of Object.keys(orders))if(!(questioned[name]?.asked>questioned[name]?.refused))refuse('reason=question_never_answered name='+name+' fix="ask it in verified/talks.mjs"')
if(JSON.stringify(sums())!==before)refuse('reason=sources_changed_meanwhile')
const rattle=resolve(here,/path = "([^"]+)"/.exec(readFileSync(join(here,'MODULE.bazel'),'utf8'))[1]),git=(...args)=>execFileSync('git',['-C',rattle,...args],{encoding:'utf8'}).trim()
const tools={rattle:git('rev-parse','HEAD')+(git('status','--porcelain','-uno')?' changed':''),compiler:compiler()}
writeFileSync(join(here,'proved.json'),JSON.stringify({tools,proofs:sums(),modules:made,decisions:at,program:sum(readFileSync(program)),clock:{program:sum(readFileSync(clock)),tapes:tapes.length,asked},questioned,talks},null,1)+'\n')
console.log('[prove] talks='+talks.length+' asked='+(asked+talks.reduce((n,t)=>n+t.asked,0))+' wrong=0')
