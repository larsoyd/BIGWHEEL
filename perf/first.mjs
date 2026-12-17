// Fresh process. Go directly to gold with no idle phase or ordinary spin.
// Keep the existing animation loop, clocks, Web Audio and GL path intact.
import {mkdtemp,cp,readFile,writeFile,mkdir,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {launch} from './transport.mjs'
import assert from 'node:assert/strict'
const [baseline,current,out]=process.argv.slice(2)
await mkdir(out,{recursive:true})
const marker=' async function run(i){'
const source=await readFile('perf/probe.js','utf8')
assert.ok(source.includes(marker))
const probe=source.split(marker)[0]+`
 async function gold(){
  const t0=now()
  click('[data-door=choose]');click('[data-door=start]')
  if($('#game').classList.contains('soft')){
   click('#settings');click('[data-action=effects]');click('[data-action=close]')
  }
  mark('jackpot')
  const t=now();wedge=0;click('#spin');const t1=now()
  if(wedge!==null || !$('#spin').disabled)throw Error('Gold input rejected')
  await wait(done)
  if($('#bank').textContent!=='500')throw Error('Unexpected bank')
  mark('')
  return {startRunMs:t-t0,handlerMs:t1-t,input:t,elapsed:now()-t,rows,meta:snap(),starts:audio.length}
 }
 window.bench={gold,timers:false}
})()`
for(const engine of ['chromium','electron'])for(const [build,name] of [[baseline,'before'],[current,'after']]){
 const tmp=await mkdtemp(join(tmpdir(),'bw-first-')),site=join(tmp,'content')
 let b
 try{
  await cp(build,site,{recursive:true})
  await writeFile(join(site,'probe.js'),probe)
  const index=join(site,'index.html')
  await writeFile(index,(await readFile(index,'utf8')).replace('<head>','<head><script src="./probe.js"></script>'))
  const t=performance.now()
  b=await launch(engine,tmp,site,{width:3440,height:1440,software:process.argv.includes('--software')})
  const readyMs=performance.now()-t
  const res=await b.evaluate('bench.gold()')
  res.readyMs=readyMs
  const hit=res.rows.find(r=>r.haul),chip=res.rows.find(r=>r.instances.includes(14))
  res.firstHit=hit?.start-res.input
  res.firstChip=chip?.start-res.input
  res.firstRecorded=res.rows[0]?.start-res.input
  await writeFile(join(out,engine+'-'+name+'.json'),JSON.stringify(res,null,1))
  console.log(engine,name,{readyMs,handler:res.handlerMs,firstRecorded:res.firstRecorded,hit:res.firstHit,chips:res.firstChip,elapsed:res.elapsed})
  assert.equal(res.meta.renderer,'three')
  assert.deepEqual(res.meta.errors,[])
  assert.equal(res.meta.settings.state.bank,500)
  if(name==='after'){assert.equal(res.meta.enhancement,'ready');assert.ok(chip)}
 }finally{b?.close();await rm(tmp,{recursive:true,force:true,maxRetries:3})}
}
