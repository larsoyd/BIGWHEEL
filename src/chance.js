import {ask} from './engine.js'
import {orders} from './wire.js'
// All that counts is drawn here, from the system's own source. What is only for show uses Math.random
const PATIENCE=64
const take=n=>crypto.getRandomValues(new Uint32Array(n))
// One of n numbers, each as likely as any other. A word that stands for none gives way to the next
export function chance(n){
 const words=[]
 while(words.length<PATIENCE){
  words.push(...take(1))
  const [k]=ask(orders.draw,1,n,words)
  if(k!==undefined)return k
 }
 throw Error('No fair number in '+PATIENCE+' words')
}
// The seed of a new run
export const fortune=()=>ask(orders.seed,...take(2))[0]
// A number from 0 up to 1, for the packs of runs from before there were seeds
export function fraction(){
 const [high,low]=take(2)
 return (high*2**21+(low>>>11))/2**53
}
