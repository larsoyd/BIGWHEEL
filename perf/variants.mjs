// Make ephemeral comparison sites. Never add a runtime flag to the real game.
import {cp,readFile,writeFile,symlink,mkdtemp,rm,mkdir} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
const target=resolve(process.argv[2]||'perf-results/variants')
const temp=await mkdtemp(join(tmpdir(),'bw-variant-'))
const read=p=>readFile(p,'utf8')
try{
 await mkdir(target,{recursive:true})
 await cp('src',join(temp,'src'),{recursive:true})
 for(const dir of ['art','node_modules'])await symlink(resolve(dir),join(temp,dir),'dir')
 await cp('build.mjs',join(temp,'build.mjs'))
 for(const name of ['original','neutral','quarks','matter','post','full']){
  const replace=async(file,entries)=>{
   let s=await read('src/'+file)
   for(const [a,b] of entries){assert.ok(s.includes(a),a);s=s.replaceAll(a,b)}
   await writeFile(join(temp,'src',file),s)
  }
  const before=['original','neutral'].includes(name)
  const q=['quarks','full'].includes(name),m=['matter','full'].includes(name)
  const p=['neutral','post','full'].includes(name)
  await replace('main.js',before?[['makeFX(cabinetWave)','makeFX()']]:[])
  await replace('stage.js',[
   ['let extra,size=0,failed=false','let extra,size=0,failed='+(name==='original')],
   ['return draw\n}',`window.lab={draw,renderer,scene,camera,root,get extra(){return extra}}
 return draw
}`]
  ])
  await replace('celebration.js',[
   ...(!q?[['particles.cue(id,index)','void 0'],['cascade(particles.contact)','cascade(()=>{})'],['if(style>=0||particles.count)particles.tick','if(false)particles.tick']]:[]),
   ...(!m?[['if(large)sim.launch','if(false)sim.launch']]:[]),
   ...(!p?[['pass=impact(renderer,root,camera)','pass=null']]:[]),
   ...(name==='neutral'?[['pass.apply(u,strength*(1-u*u))','pass.apply(u,0)']]:[]),
   ['return {cue,tick,reset,resize,after,dispose,needsDraw}','return {cue,tick,reset,resize,after,dispose,needsDraw,particles,sim,view,pass}']
  ])
  execFileSync(process.execPath,['build.mjs',join(target,name),'--site'],{cwd:temp,stdio:'inherit'})
 }
}finally{await rm(temp,{recursive:true,force:true})}
