// Asks the proved program the same questions as the page's build and records what it said
import {spawnSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import {TAPES,digest,pack,tape} from './tapes.mjs'
const program=process.argv[2]
if(!program){console.error('[flow] refused: reason=no_program usage="node verified/flow/record.mjs PROGRAM"');process.exit(2)}
const digests=[]
let asked=0
for(let seed=0;seed<TAPES;seed++){
 const {questions,answers}=tape(seed),input=pack(questions)
 const {status,stdout,stderr,error}=spawnSync(program,{input,maxBuffer:2**28,timeout:20000})
 if(status!==0){console.error('[flow] failed: tape='+seed+' status='+status+' '+(error??stderr));process.exit(1)}
 const mine=pack(answers)
 if(!stdout.equals(mine)){console.error('[flow] failed: tape='+seed+' byte='+mine.findIndex((b,i)=>b!==stdout[i])+' reason=the_builds_differ');process.exit(1)}
 asked+=questions.length
 digests.push([digest(input),digest(stdout)])
}
writeFileSync(new URL('answers.json',import.meta.url),JSON.stringify(digests)+'\n')
console.log('[flow] tapes='+TAPES+' questions='+asked)
