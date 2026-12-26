// The regression gate: an equal pair passes, and each way to be worse or unclear has its own reason
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {judge,limits,phases} from './gate.mjs'
let state=7
const random=()=>(state=state*48271%2147483647)/2147483647
const path={name:'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070)',driver:'NVIDIA',classification:'RTX 4070',acceleration:{webgl:'enabled'},gl:[[[1440,1440],true,'x']],dpr:1,viewport:[3440,1440]}
// ten cycles of frames that a 180 Hz screen would show, with some noise
const block=({frame=5.55,callback=.4,late=.01,noise=.02,cycles=10,without,driver={}}={})=>({programs:'kept',driver:{...path,...driver},cycles:Array.from({length:cycles},()=>
 Object.fromEntries(phases.filter(p=>p!==without).map(p=>[p,Array.from({length:400},(_,i)=>({dt:frame*(i%100<late*100?2:1)+noise*(random()-.5),js:callback+noise*(random()-.5)}))])))})
const three=how=>Array.from({length:3},()=>block(how))
const verdict=(a,b)=>{const {status,reasons}=judge(a,b);return [status,...new Set(reasons.map(r=>r.why))]}
const base=three()
assert.deepEqual(verdict(base,three()),['same'])
assert.deepEqual(verdict(base,three({frame:5.7,late:.01})),['slower','slower'],'a frame that takes longer')
assert.deepEqual(verdict(base,three({callback:.6})),['slower','slower'],'work that still fits into the frame')
assert.deepEqual(verdict(base,three({late:.04})),['slower','slower'],'frames that come late')
assert.deepEqual(verdict(base,three({frame:5.4,callback:.3})),['same'],'faster is not a fault')
assert.deepEqual(verdict(base,three({without:'chain'})),['refused','missing'])
assert.deepEqual(verdict(base,three({cycles:9})),['refused','short'])
assert.deepEqual(verdict(base,base.slice(0,2)),['refused','blocks'])
assert.deepEqual(verdict(base,three({driver:{viewport:[1720,720]}})),['refused','setup'],'a smaller picture')
assert.deepEqual(verdict(base,three({driver:{dpr:.5}})),['refused','setup'])
assert.deepEqual(verdict(base,three({driver:{classification:'integrated'}})),['refused','setup'])
assert.deepEqual(verdict(base,three().map(b=>({...b,programs:'none'}))),['refused','programs'])
// sessions that disagree with each other can hide a slowdown, so they are no pass
const loose=[block(),block({frame:5.55,callback:.95}),block({callback:.4})]
assert.deepEqual(verdict(base,loose),['unsure','noisy'])
assert.deepEqual(verdict(loose,base),['unsure','noisy'])
// one bad scene is named and not averaged away
const one=three();for(const b of one)for(const c of b.cycles)for(const row of c.jackpot)row.js+=.5
const {status,reasons}=judge(base,one)
assert.equal(status,'slower');assert(reasons.every(r=>r.phase==='jackpot'))
for(const {floor,ceiling} of Object.values(limits))assert(floor>0&&floor<ceiling)

// The command reads real result folders and says no with its exit status
const work=mkdtempSync(join(tmpdir(),'wheel-gate-'))
const save=(name,how)=>{
 const b=block(how),folder=join(work,name)
 spawnSync('mkdir',[folder])
 const meta={viewport:b.driver.viewport,dpr:b.driver.dpr,renderer:'three',gl:Array.from({length:5},()=>({renderer:path.name,size:[1440,1440],attributes:{powerPreference:'high-performance',antialias:true}}))}
 writeFileSync(join(folder,'chromium-info.json'),JSON.stringify({programs:'kept',gpu:{featureStatus:{}},opt:{},bundleHash:name}))
 b.cycles.forEach((c,i)=>writeFileSync(join(folder,'chromium-warm-'+(i+1)+'.json'),JSON.stringify({meta,rows:Object.entries(c).flatMap(([phase,rows])=>rows.map(r=>({...r,phase})))})))
 return folder
}
const run=(...args)=>spawnSync(process.execPath,['perf/gate.mjs',...args],{encoding:'utf8'})
try{
 const a=['a1','a2','a3'].map(name=>save(name)),good=['b1','b2','b3'].map(name=>save(name)),bad=['c1','c2','c3'].map(name=>save(name,{callback:.9})),rough=['d1','d2','d3'].map((name,i)=>save(name,{callback:i===1?1:.4}))
 const say=list=>run('--engine=chromium','--base='+a,'--new='+list)
 assert.equal(say(good).status,0,say(good).stderr)
 assert.equal(say(bad).status,1);assert.match(say(bad).stdout,/verdict=slower/)
 assert.equal(say(rough).status,2);assert.match(say(rough).stdout,/verdict=unsure/)
 assert.equal(say([...good.slice(0,2),join(work,'nothing')]).status,3)
}finally{rmSync(work,{recursive:true,force:true})}
console.log('[gate] phases='+phases.length+' limits='+Object.keys(limits).length)
