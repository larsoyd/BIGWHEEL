// Names the first field in which the game and the proved program differ
import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {ORDER,PARTS,REPORT,VOYAGES,digest,fieldAt,voyage} from './plays.mjs'
const [program,...rest]=process.argv.slice(2),record=rest.includes('--record')
const count=record?VOYAGES:+(rest[0]??VOYAGES)
if(!program||!Number.isInteger(count)||count<1){console.error('[compare] refused: reason=bad_arguments usage="compare.mjs PROGRAM [VOYAGES] [--record]"');process.exit(2)}
const digests=[]
let moves=0,wrong=0
for(let i=0;i<count;i++){
 const {orders,states}=voyage(i)
 const {status,stdout,stderr,error}=spawnSync(program,{input:orders,maxBuffer:2**28,timeout:20000})
 if(status!==0){
  console.error('[compare] failed: voyage='+i+' status='+status+' '+(error??stderr))
  wrong++
  continue
 }
 moves+=orders.length/ORDER
 digests.push(digest(stdout))
 if(stdout.equals(states))continue
 wrong++
 const at=states.findIndex((b,j)=>b!==stdout[j]),{name,start,size}=fieldAt(at%REPORT),from=at-at%REPORT+start
 const read=bytes=>bytes.subarray(from,from+size).reduceRight((n,b)=>n*256n+BigInt(b),0n)
 console.error('[compare] voyage='+i+' move='+Math.floor(at/REPORT)+' field='+name+' game='+read(states)+' proved='+read(stdout))
}
console.log('[compare] voyages='+count+' moves='+moves+' wrong='+wrong)
if(record&&digests.length===count)writeFileSync(new URL('plays.json',import.meta.url),JSON.stringify({parts:PARTS,digests},null,1)+'\n')
process.exitCode=wrong?1:0
