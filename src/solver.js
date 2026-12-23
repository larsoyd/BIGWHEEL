import {ask,compiled,voice} from './engine.js'
// Questions that take long go to workers, so that the wheel never waits for an answer.
// This runs in each worker: the rules come first, then one question at a time
const listen=voice=>{
 let say
 onmessage=({data})=>{
  if(say)postMessage(say(data))
  else{say=voice(new WebAssembly.Instance(data));postMessage(0)}
 }
}
export const script='('+listen+')('+voice+')'
const cores=()=>Math.max(1,Math.min(8,(globalThis.navigator?.hardwareConcurrency??4)-2))
const hire=()=>new Worker(URL.createObjectURL(new Blob([script],{type:'text/javascript'})))
const KEEP=6000

export function solver({size=cores(),spawn=hire,told=()=>{}}={}){
 const answers=new Map(),waiting=new Map(),idle=[]
 let staff=0,alone=false
 function settle(job,said){
  waiting.delete(job.key)
  answers.set(job.key,said)
  // the oldest answers belong to floors that are long over
  if(answers.size>KEEP)answers.delete(answers.keys().next().value)
  job.done(said)
  told()
 }
 function join(){
  staff++
  try{
   const worker=spawn(),desk={worker,job:null,ready:false}
   worker.onmessage=({data})=>{
    if(!desk.ready){desk.ready=true;return}
    const {job}=desk
    desk.job=null;idle.push(desk);settle(job,data);work()
   }
   // A question that breaks a worker stays without an answer, and another worker takes over.
   // Where none ever starts, the page answers by itself
   worker.onerror=event=>{
    event?.preventDefault?.()
    if(desk.gone)return
    const {job}=desk
    desk.gone=true;staff--;worker.terminate()
    if(idle.includes(desk))idle.splice(idle.indexOf(desk),1)
    if(!desk.ready){alone=true;if(job)job.taken=false}
    else if(job)settle(job,[])
    work()
   }
   worker.postMessage(compiled())
   idle.push(desk)
  }catch{staff--;alone=true}
 }
 function next(){
  let best
  for(const job of waiting.values())if(!job.taken&&(!best||job.rank<best.rank))best=job
  return best
 }
 function work(){
  while(!alone&&staff<size&&idle.length<1&&next())join()
  for(let job;idle.length&&(job=next());){
   const desk=idle.pop()
   job.taken=true;desk.job=job
   desk.worker.postMessage(job.words)
  }
  if(alone&&!staff&&!work.turn&&next())work.turn=setTimeout(()=>{
   work.turn=0
   const job=next()
   if(job){settle(job,ask(job.words));work()}
  })
 }
 // What is known of a question, which otherwise joins the queue. A lower rank comes first
 function seek(words,rank=0){
  const key=words.join()
  if(answers.has(key))return answers.get(key)
  let job=waiting.get(key)
  if(job)job.rank=Math.min(job.rank,rank)
  else{
   job={key,words,rank,taken:false}
   job.promise=new Promise(done=>{job.done=done})
   waiting.set(key,job)
   work()
  }
 }
 return {
  seek,
  wait(words,rank=0){
   const key=words.join()
   return seek(words,rank),waiting.get(key)?.promise??Promise.resolve(answers.get(key))
  },
  // Forgets the questions that nobody has started on, for a floor that is over
  clear(rank=0){for(const [key,job] of waiting)if(!job.taken&&job.rank>=rank){waiting.delete(key);job.done([])}},
  get busy(){return waiting.size}
 }
}
