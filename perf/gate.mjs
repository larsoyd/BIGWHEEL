// Is a new build as fast as the old one? 0 the same, 1 slower or refused, 2 too noisy to tell
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {identify,stats} from './metrics.mjs'
export const phases=['idle','ordinary','jackpot','overlap','supernova','chain']
const refresh=1000/180
// A difference may be twice the spread of the old build against itself, and at least the floor.
// A spread above the ceiling decides nothing. Fixed before any new build was timed
export const limits={
 frame50:{floor:.05,ceiling:.15},frame95:{floor:.15,ceiling:.5},frame99:{floor:.5,ceiling:1.5},late:{floor:.003,ceiling:.01},
 work50:{floor:.03,ceiling:.1},work95:{floor:.08,ceiling:.25}
}
const BLOCKS=3,CYCLES=10
const middle=list=>{const a=[...list].sort((x,y)=>x-y),k=a.length>>1;return a.length%2?a[k]:(a[k-1]+a[k])/2}
const spread=list=>Math.max(...list)-Math.min(...list)
// One cycle is one sample. Its frames follow each other and are not independent
function cycle(rows){
 const dt=rows.map(r=>r.dt).filter(d=>d>0),frame=stats(dt),work=stats(rows.map(r=>r.js))
 return {frame50:frame.p50,frame95:frame.p95,frame99:frame.p99,late:dt.filter(d=>d>1.5*refresh).length/dt.length,work50:work.p50,work95:work.p95}
}
const setup=({driver:d})=>JSON.stringify([d.name,d.driver,d.classification,d.acceleration,[...d.gl].sort(),d.dpr,d.viewport])
export function judge(old,now){
 const refused=[],all=[...old,...now]
 const no=(why,more={})=>refused.push({why,...more})
 if(old.length<BLOCKS||now.length<BLOCKS)no('blocks',{old:old.length,now:now.length})
 if(all.some(b=>b.cycles.length<CYCLES))no('short',{cycles:Math.min(...all.map(b=>b.cycles.length))})
 if(new Set(all.map(setup)).size>1)no('setup')
 if(all.some(b=>b.programs==='none'))no('programs')
 for(const phase of phases)if(all.some(b=>b.cycles.some(c=>!c[phase]?.some(r=>r.dt>0))))no('missing',{phase})
 if(refused.length)return {status:'refused',reasons:refused,lines:[]}
 const lines=[]
 for(const phase of phases){
  const [a,b]=[old,now].map(side=>side.map(block=>block.cycles.map(c=>cycle(c[phase]))))
  for(const [metric,{floor,ceiling}] of Object.entries(limits)){
   const [x,y]=[a,b].map(side=>side.map(block=>middle(block.map(c=>c[metric])))),noise=Math.max(spread(x),spread(y))
   const limit=Math.min(ceiling,Math.max(floor,2*spread(x))),change=middle(y)-middle(x)
   lines.push({phase,metric,old:middle(x),now:middle(y),change,limit,noise,why:noise>ceiling?'noisy':change>limit?'slower':''})
  }
 }
 const reasons=lines.filter(l=>l.why)
 return {status:reasons.some(l=>l.why==='slower')?'slower':reasons.length?'unsure':'same',reasons,lines}
}
export function load(folder,engine){
 const read=name=>JSON.parse(readFileSync(join(folder,engine+'-'+name+'.json'),'utf8')),info=read('info')
 const names=readdirSync(folder).filter(f=>f.startsWith(engine+'-warm-')&&/-\d+\.json$/.test(f)).map(f=>f.slice(engine.length+1,-5))
 const runs=names.map(read)
 return {programs:info.programs,driver:identify({...info,meta:runs.at(-1).meta}),cycles:runs.map(run=>Object.fromEntries(phases.map(phase=>[phase,
  // the first frame of a preview follows a menu and has no frame before it
  run.rows.filter((r,i)=>r.phase===phase&&!((phase==='chain'||phase==='supernova')&&run.rows[i-1]?.phase!==phase))])))}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const opt=Object.fromEntries(process.argv.slice(2).map(a=>a.replace(/^--/,'').split('=')))
 try{
  if(!opt.engine||!opt.base||!opt.new)throw Error('usage: node perf/gate.mjs --engine=chromium --base=A1,A2,A3 --new=B1,B2,B3')
  const [old,now]=[opt.base,opt.new].map(list=>list.split(',').map(folder=>load(folder,opt.engine))),{status,reasons,lines}=judge(old,now),short=n=>Number(n.toFixed(4))
  for(const l of opt.all?lines:reasons)console.log('[gate] '+Object.entries(l).filter(([,v])=>v!=='').map(([k,v])=>k+'='+(typeof v==='number'?short(v):v)).join(' '))
  console.log('[gate] engine='+opt.engine+' checks='+lines.length+' verdict='+status)
  process.exitCode={same:0,slower:1,refused:1,unsure:2}[status]
 }catch(error){console.error('[gate] error='+error.message);process.exitCode=3}
}
