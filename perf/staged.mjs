// Dealt runs in the middle of the game, for checks that need a certain floor or certain relics
import {ask} from '../src/engine.js'
import {base,deal} from '../src/dealt.js'
import {cashOut,launch,pick,recover,secured,shove,preview} from '../src/run.js'
import {orders,read,readCards,write} from '../src/wire.js'
const OPENS=2**29
export const rule=(does,size=1,needs=OPENS)=>({needs,counts:0,does,size})
// A relic made by hand. The place in the deck gives it its model
export const relic=(k,...parts)=>({k,rank:0,face:k,parts})
export const dealtRelic=(seed,k)=>readCards([1,...ask(orders.card,base(),seed,k)])[0]
// Opens a floor, counted from 1 up to 11, with these relics on board
export function aboard(seed,site,relics,more={}){
 const blank=read(deal(seed).run),run=write({...blank,stage:2,build:[blank.offers[0],...relics.slice(0,-1)],offers:relics.slice(-1),picks:1,entry:{...blank.entry,site:site-1},...more})
 const s=recover({state:{rules:4,run,met:[],boost:0,best:0,wins:0}})
 if(s.phase!=='draft')throw Error('The rules refuse this run: seed '+seed+' floor '+site)
 pick(s,s.choices[0])
 return s
}
const spins=s=>Array.from({length:32},(_,w)=>launch(s,n=>n===256?255:w%n)),alive=s=>s.phase!=='lost'
// Plays the floor with the best of all wedges on every spin, and leaves it once the target is met
export function cleared(s){
 for(let i=0;i<40&&!secured(s);i++){
  if(s.phase!=='ready'){s=shove(s,[-1,1].find(d=>preview(s,d).valid));continue}
  s=spins(s).sort((a,b)=>alive(b)-alive(a)||b.bank-a.bank)[0]
 }
 if(!secured(s))throw Error('Could not clear floor '+(s.floor+1))
 cashOut(s)
 return s
}
// Plays the best spins until one more reaches the target, and tells which
export function closing(s){
 for(let i=0;i<40;i++){
  if(s.phase!=='ready'){s=shove(s,[-1,1].find(d=>preview(s,d).valid));continue}
  const end=spins(s).find(end=>alive(end)&&secured(end))
  if(end)return {run:s,stop:end.idx}
  s=spins(s).filter(alive).sort((a,b)=>b.bank-a.bank)[0]
 }
 throw Error('Could not come close to the target of floor '+(s.floor+1))
}
// Plays it with the worst ones, until it is over
const worst=s=>s.phase==='ready'?spins(s).sort((a,b)=>alive(a)-alive(b)||a.bank-b.bank)[0]:shove(s,[-1,1].sort((a,b)=>preview(s,a).bank-preview(s,b).bank).find(d=>preview(s,d).valid))
export function lost(s){
 for(let i=0;i<40&&alive(s);i++)s=worst(s)
 if(alive(s))throw Error('Could not lose floor '+(s.floor+1))
 return s
}
// Plays the poorest spins until one more ends the run without a skull, and tells which
export function doomed(s){
 for(let i=0;i<40;i++){
  const end=s.phase==='ready'&&spins(s).find(end=>!alive(end)&&!end.prev.skull)
  if(end)return {run:s,stop:end.idx}
  s=spins(s).filter(alive).sort((a,b)=>a.bank-b.bank).find(next=>next.phase==='ready')
  if(!s)break
 }
 throw Error('Could not play up to the last spin')
}
