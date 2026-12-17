// Run from a fresh source bundle. The uploaded reference overlay contains only
// files that changed, so both game builds share byte-identical original assets.
import {mkdtemp,cp,mkdir,stat,readFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const dir=await mkdtemp(join(tmpdir(),'bigwheel-compare-'))
const base=join(dir,'original'),candidate=join(dir,'candidate')
const run=(cwd,exe,...args)=>execFileSync(exe,args,{cwd,stdio:'inherit'})
const node=(...args)=>run(candidate,process.execPath,...args)
console.log('Run folder',dir)
for(const dest of [base,candidate]){
 await mkdir(dest)
 for(const file of ['src','art','perf','desktop','build.mjs','package.json','package-lock.json']){
  await cp(resolve(file),join(dest,file),{recursive:true,filter:path=>!['node_modules','.stage','releases'].includes(path.split('/').at(-1))})
 }
}
if(process.argv[2]){
 const reference=resolve(process.argv[2])
 await stat(join(reference,'src/main.js'))
 for(const file of ['src','art','build.mjs','package.json','package-lock.json']){
  await cp(join(reference,file),join(base,file),{recursive:true})
 }
}else{
 const ref=resolve('../reference')
 const files=JSON.parse(await readFile(join(ref,'original.json')))
 for(const [path,sha] of Object.entries(files)){
  const source=join(ref,path)
  assert.equal(createHash('sha256').update(await readFile(source)).digest('hex'),sha)
  await cp(source,join(base,path))
 }
}
for(const [cwd,name] of [[base,'base-site'],[candidate,'new-site']]){
 run(cwd,'npm','ci')
 run(cwd,process.execPath,'build.mjs',join(dir,name),'--site')
}
if(process.env.BW_BUILD_ONLY==='1')process.exit(0)
run(candidate,'npm','run','desktop:setup')
const sw=process.env.BW_SOFTWARE==='1'?['--software']:[]
for(const [out,build] of [['before','base'],['after','new'],['after-reverse','new'],['before-reverse','base']]){
 node('perf/run.mjs','--build='+join(dir,build+'-site'),'--out='+join(dir,out),'--warm=10','--trace=sample','--size=3440x1440',...sw)
}
for(const suffix of ['','-reverse'])node('perf/compare.mjs',join(dir,'before'+suffix),join(dir,'after'+suffix))
node('perf/first.mjs',join(dir,'base-site'),join(dir,'new-site'),join(dir,'immediate'),...sw)
node('perf/visual.mjs',join(dir,'base-site'),join(dir,'new-site'),join(dir,'visual'),...sw)
node('perf/celebration.mjs',join(dir,'new-site'),join(dir,'replay'),...sw)
console.log('Inspect the GPU, screen and actual presentation data in',dir)
