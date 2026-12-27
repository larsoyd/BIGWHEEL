// Runs each test file in a process of its own, as many at a time as the machine has cores
import {spawn} from 'node:child_process'
import {readdirSync} from 'node:fs'
import {availableParallelism} from 'node:os'
const LIMIT=60000
const jobs=['test','chance-test','request-test','store-test 3','store-test 4','past-test 0','past-test 1','past-test 2','past-test 3','veil-test 0','veil-test 1','style-test','session-test','tempo-test','desktop/runtime-test','windfall-test','digit-test','milestone-test',
 'impact-test','danger-test','loss-test','glide-test','skins-test','pack-test','hud-test','cards-test 0','cards-test 1','tell-test 0','tell-test 1','tell-test 2','tell-test 3','tell-test 4','tell-test 5','pages-test','signs-test','scout-test','ways-test 0','ways-test 1','ways-test 2','ways-test 3',
 'dial-test','cascade-test','pair-test','ready-test','rehearsal-test','stock-test','overtime-test','sequence-test','simulation-test 0','simulation-test 1','simulation-test 2','simulation-test 3','meshes','models-test','modeler-test','names-test',
 'legacy-test','tapes-test 0','tapes-test 1','shapes-test 0','shapes-test 1','shapes-test 2','shapes-test 3','shapes-test 4','houses-test 0','houses-test 1','plates-test','shaded-test','perf/test','perf/gate-test','perf/programs-test','perf/look-test','celebration-test',
 'blacktide-test','verified/plays-test 0','verified/plays-test 1','verified/plays-test 2','foresight-test 0','foresight-test 1','foresight-test 2','foresight-test 3','dealt-test 1','dealt-test 2','dealt-test 3','dealt-test 4','curve-test','verified/flow-test',
 'flow-test','way-test','detect-test','rates-test','stage-test','moves-test','turn-test','click-test','acts-test','spoken-test','perf/flow/ring-test','verified/rules-test','verified/strip-test','verified/proved-test','verified/proved-test 0','verified/proved-test 1','verified/proved-test 2','verified/proved-test 3','verified/proved-test 4','verified/proved-test 5','verified/proved-test 6','verified/proved-test 7','verified/limits-test','verified/odds-test','verified/worth-test','verified/price-test',
 'verified/bond-test 0','verified/bond-test 6','verified/bond-test 9','verified/reach-test','verified/gauges-test','verified/routes-test 0','verified/routes-test 1','verified/routes-test 2','verified/routes-test 3','verified/routes-test 4',
 'verified/routes-test 5','verified/invent-test 0','verified/invent-test 1','verified/invent-test 2','verified/invent-test 3','verified/draft-test 0','verified/draft-test 1','verified/draft-test 2','verified/draft-test 3','verified/draft-test 4','verified/draft-test 5','verified/draft-test 6','verified/draft-test 7','verified/deal-test 0','verified/deal-test 1','verified/deal-test 2'].map(job=>{
 const [file,...args]=job.split(' ')
 return [file+'.mjs',...args]
})
const written=['','desktop/','perf/','verified/'].flatMap(dir=>readdirSync('./'+dir).filter(name=>/(^|-)test\.mjs$/.test(name)).map(name=>dir+name))
const unlisted=written.filter(file=>!jobs.some(([name])=>name===file))
if(unlisted.length)throw Error('Tests that never run: '+unlisted.join(', '))
const began=performance.now(),failed=[]
function run(job){
 return new Promise(resolve=>{
  const from=performance.now(),child=spawn(process.execPath,job,{timeout:LIMIT})
  let said=''
  for(const pipe of [child.stdout,child.stderr])pipe.on('data',text=>{said+=text})
  child.on('close',(code,signal)=>{
   const status=code??signal
   if(status!==0){failed.push(job.join(' '));process.stdout.write(said)}
   console.log('[test] file='+job.join(' ')+' status='+status+' ms='+Math.round(performance.now()-from))
   resolve()
  })
 })
}
const queue=[...jobs]
await Promise.all(Array.from({length:Math.max(2,availableParallelism())},async()=>{while(queue.length)await run(queue.shift())}))
console.log('[tests] files='+jobs.length+' failed='+failed.length+' ms='+Math.round(performance.now()-began)+(failed.length?' names='+failed.join(', '):''))
process.exitCode=failed.length?1:0
