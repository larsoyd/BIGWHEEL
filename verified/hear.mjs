// Puts the questions of the page to the proved native program and names the first other answer
import {spawnSync} from 'node:child_process'
import {TALKS,digest,heard,names,numbers} from './talks.mjs'
import {TAPES,digest as short,pack,tape} from './flow/tapes.mjs'
// What this program and another copy of the module make of each talk. A difference is an error
export async function hear(program,others){
 const talks=[],questioned={}
 for(const one of TALKS){
  const {questions,answers,input,told,tally}=await heard(one),where='rules='+one.rules+' seed='+one.seed
  const {status,stdout,stderr,error}=spawnSync(program,{input,maxBuffer:2**28,timeout:120000})
  if(status!==0)throw Error('[hear] '+where+' status='+status+' '+(error??stderr))
  const native=numbers(stdout),differs=(i,who)=>{throw Error('[hear] '+where+' question='+names[questions[i][0]]+' other='+who+' words='+questions[i].join().slice(0,400))}
  let at=0
  answers.forEach((said,i)=>{if([said.length,...said].some(n=>native[at++]!==n))differs(i,'native')})
  if(native.length!==told.length)throw Error('[hear] '+where+' numbers='+native.length+' page='+told.length)
  for(const [who,ask] of Object.entries(others))questions.forEach((words,i)=>{if(ask([...words]).join()!==answers[i].join())differs(i,who)})
  console.log('[hear] '+where+' asked='+questions.length+' numbers='+told.length)
  for(const [name,{asked,refused}] of Object.entries(tally)){const sum=questioned[name]??={asked:0,refused:0};sum.asked+=asked;sum.refused+=refused}
  talks.push({...one,asked:questions.length,input:digest(input),told:digest(told)})
 }
 return {talks,questioned}
}
// The clock of the page remembers what it was asked, so each tape starts a clock of its own
export function timed(program,careful){
 const tapes=[]
 let asked=0
 for(let seed=0;seed<TAPES;seed++){
  const {questions,answers}=tape(seed),differs=(who,why)=>{throw Error('[hear] tape='+seed+' other='+who+' '+why)}
  const {status,stdout,stderr,error}=spawnSync(program,{input:pack(questions),maxBuffer:2**28,timeout:20000})
  if(status!==0)differs('native','status='+status+' '+(error??stderr))
  const mine=pack(answers)
  if(!stdout.equals(mine))differs('native','byte='+mine.findIndex((b,i)=>b!==stdout[i]))
  const say=careful(),at=questions.findIndex((words,i)=>say(words).join()!==answers[i].join())
  if(at>=0)differs('careful','words='+questions[at].join().slice(0,400))
  asked+=questions.length
  tapes.push([short(pack(questions)),short(stdout)])
 }
 console.log('[hear] tapes='+TAPES+' asked='+asked)
 return {asked,tapes}
}
