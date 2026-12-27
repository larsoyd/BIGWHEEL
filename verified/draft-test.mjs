import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {listWords,move,orders,phases,read,readCards,readPack,write} from '../src/wire.js'
import {base} from './count.mjs'
import {check,led,sure,tally,ways} from './packs.mjs'

// The packs of whole runs, each checked for what it says of its cards
const part=+(process.argv[2]??0),seed=[2100,2105,2137,2211][part>>1],CLEAR=phases.indexOf('clear')
let state=seed*1e4
const roll=n=>(state=(state*1103515245+12345)%2**31,Math.floor(state/2**31*n))
{
 let run=sure(ask(orders.sail,seed,base),'no run')
 run=sure(move('take',write(run),{a:roll(3)}),'no playstyle')
 for(let site=0;site<11;site++){
  const name='the pack of seed '+seed+' after floor '+(site+1),least=roll(3)*(roll(2)),plain={...run,play:Object.fromEntries(Object.keys(run.play).map(k=>[k,typeof run.play[k]==='object'?{}:0]))}
  const deal=(rolled,shown)=>readPack(ask(orders.pack,base,least,rolled,write({...plain,offers:shown}),ways(seed,site+1))).cards
  let cards=site%2===part%2?check(plain,least,0,[],name):deal(0,[])
  // how the floor before was played makes no difference
  if(site===4+part%2)assert.deepEqual(readPack(ask(orders.pack,base,least,0,write({...run,offers:[],play:{...run.play,now:{...run.play.now,hold:6,left:2,bank:77}}}),ways(seed,site+1))).cards,cards,name+' depends on the play')
  if((site+(part>>1))%5===2)cards=site%2===part%2?check(plain,least,1,cards,name+', rerolled'):deal(1,cards)
  Object.assign(run.play,{phase:CLEAR,rest:0});Object.assign(run.play.now,{left:0,nudges:0,hold:0});run.play.now.bank=run.play.before.bank=9000
  run=sure(move('offer',write(run),{cards:listWords(cards)}),name+' can’t be laid out')
  for(run.picks=1;run.stage===2;)run=sure(move('take',write(run),{a:roll(run.offers.length)}),name+' can’t be taken from')
  const roads=readCards(ways(seed,site+1))
  run=sure(move('take',write(sure(move('offer',write(run),{cards:listWords(roads)}),'no way on')),{a:0}),'no way is open')
 }
}
console.log('[draft] part='+part+' '+Object.entries(tally).map(e=>e.join('=')).join(' ')+' aims='+led.join('/'))
