import {alike,summary} from './metrics.mjs'
import {writeFile} from 'node:fs/promises'
import path from 'node:path'
const [base,current]=process.argv.slice(2)
if(!base||!current)throw Error('Provide baseline and candidate results directories')
const result={}
for(const engine of ['chromium','electron']){
 const a=await summary(base,engine),b=await summary(current,engine)
 alike(a,b)
 const diff=result[engine]={}
 const renderPath=d=>JSON.stringify([d.name,d.driver,d.classification,d.acceleration,[...d.gl].sort(),d.dpr])
 const same=renderPath(a.driver)===renderPath(b.driver)&&
  a.driver.viewport.join()===b.driver.viewport.join()&&(a.cadenceHz===b.cadenceHz||(a.cadenceHz&&b.cadenceHz&&Math.abs(a.cadenceHz-b.cadenceHz)<.5))
 if(!same)throw Error(engine+' renderer, DPR, viewport or cadence changed')
 console.log(engine,a.driver.classification,a.cadenceHz,'Hz')
 for(const key of ['cold','warm','untracedWarm']){
  if(!a[key]||!b[key])continue
  const lines=diff[key]={}
  for(const phase of ['all',...Object.keys(a[key].phases)]){
   const item=r=>phase==='all'?r[key]:r[key].phases[phase]
   const {frameMs:x,callbackMs:xc}=item(a),{frameMs:y,callbackMs:yc}=item(b)
   if(!x.n||!y.n)continue
   lines[phase]={nA:x.n,nB:y.n,p50A:x.p50,p50B:y.p50,p95A:x.p95,p95B:y.p95,p99A:x.p99,p99B:y.p99,
    worstA:x.worst,worstB:y.worst,callbackA:xc.p50,callbackB:yc.p50}
  }
 }
 console.table(diff.warm)
}
await writeFile(path.join(current,'comparison.json'),JSON.stringify(result,null,2))
