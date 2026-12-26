import {ask,compiled,voice} from './engine.js'
import {desk} from './desk.js'
// Questions that take long go to workers, so that the wheel never waits for an answer.
// This runs in each worker: the rules come first, then one question at a time, each with its ticket
const listen=voice=>{
 let say
 onmessage=({data})=>{
  if(say)postMessage([data[0],say(data[1])])
  else{say=voice(new WebAssembly.Instance(data));postMessage(0)}
 }
}
export const script='('+listen+')('+voice+')'
const cores=()=>Math.max(1,Math.min(8,(globalThis.navigator?.hardwareConcurrency??4)-2))
let text
const hire=()=>new Worker(text??=URL.createObjectURL(new Blob([script],{type:'text/javascript'})))
const KEEP=6000,ROOM=512

export function solver({size=cores(),spawn=hire,told=()=>{}}={}){
 const answers=new Map(),waiting=new Map(),idle=[],tickets=desk(ROOM)
 let staff=0,alone=false
 function finish(job,said){
  waiting.delete(job.key)
  answers.set(job.key,said)
  // the oldest answers belong to floors that are long over
  if(answers.size>KEEP)answers.delete(answers.keys().next().value)
  job.done(said)
  told()
 }
 // A worker can't be stopped in the middle of a question, so the one that is busy with it goes
 function leave(seat){
  seat.gone=true;staff--;seat.worker.terminate()
  if(idle.includes(seat))idle.splice(idle.indexOf(seat),1)
 }
 function drop(job){
  tickets.drop(job.ticket);waiting.delete(job.key)
  if(job.seat)leave(job.seat)
  job.done([])
 }
 function join(){
  staff++
  try{
   const worker=spawn(),seat={worker,job:null,ready:false}
   worker.onmessage=({data})=>{
    if(!seat.ready){seat.ready=true;return}
    const {job}=seat,[ticket,said]=data
    // answers that come twice, or after their question was dropped, end here
    if(!tickets.settle(ticket))return
    seat.job=null;idle.push(seat);finish(job,said);work()
   }
   // A question that breaks a worker stays without an answer, and another worker takes over.
   // Where none ever starts, the page answers by itself
   worker.onerror=event=>{
    event?.preventDefault?.()
    if(seat.gone)return
    const {job}=seat
    leave(seat)
    if(!seat.ready){alone=true;if(job)job.seat=null}
    else if(job&&tickets.settle(job.ticket))finish(job,[])
    work()
   }
   worker.postMessage(compiled())
   idle.push(seat)
  }catch{staff--;alone=true}
 }
 function next(){
  let best
  for(const job of waiting.values())if(!job.seat&&(!best||job.rank<best.rank))best=job
  return best
 }
 function work(){
  while(!alone&&staff<size&&idle.length<1&&next())join()
  for(let job;idle.length&&(job=next());){
   const seat=idle.pop()
   job.seat=seat;seat.job=job
   seat.worker.postMessage([job.ticket,job.words])
  }
  if(alone&&!staff&&!work.turn&&next())work.turn=setTimeout(()=>{
   work.turn=0
   const job=next()
   if(job&&tickets.settle(job.ticket)){finish(job,ask(job.words));work()}
  })
 }
 // Makes room for a question by dropping the last of those that matter least, if they matter less
 function room(rank){
  if(waiting.size<ROOM)return true
  let last
  for(const job of waiting.values())if(job.rank>rank&&job.rank>=(last?.rank??0))last=job
  if(last)drop(last)
  return !!last
 }
 // What is known of a question, which otherwise joins the queue. A lower rank comes first
 function seek(words,rank=0){
  const key=words.join()
  if(answers.has(key))return answers.get(key)
  let job=waiting.get(key)
  if(job)job.rank=Math.min(job.rank,rank)
  else if(room(rank)){
   job={key,words,rank,seat:null,ticket:tickets.open()}
   job.promise=new Promise(done=>{job.done=done})
   waiting.set(key,job)
   work()
  }
 }
 return {
  seek,
  // An empty answer is no answer: the question was dropped, or it can't be answered
  wait(words,rank=0){
   const key=words.join()
   return seek(words,rank),waiting.get(key)?.promise??Promise.resolve(answers.get(key)??[])
  },
  // Forgets the questions of a floor that is over, also those that a worker is busy with
  clear(rank=0){
   for(const job of [...waiting.values()])if(job.rank>=rank)drop(job)
   work()
  },
  get busy(){return waiting.size}
 }
}
