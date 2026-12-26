import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {entryWords,listWords,orders,readCards} from '../src/wire.js'
import {base,card,counted as ways,long,moves,rule,start} from './count.mjs'

// The odds that a player sees beside a plain count of all outcomes
const shown=run=>ask(orders.odds,entryWords(run.entry),listWords(run.build))[0]
const counted=(run,limit)=>{const [won,all]=ways(run,limit);return Number(won*1000000n/all)}

// Two spins instead of five keep a floor short enough to count
const short=card(1,rule(25,3)),plain=card(100,rule(1,1,2)),[HIT,MISS,SPADE,LAST,FLED]=[2,4,64,2**13,2**43]
const about={
 'a nudge past the wedge beside':[2,30,rule(37)],
 'a nudge that keeps the first payout':[2,30,rule(38)],
 'more nudges':[4,40,rule(5,2)],
 'a nudge that buys a spin':[2,40,rule(36)],
 'a skull that does no harm':[8,30,rule(34)],
 'fewer skulls':[9,40,rule(33,2)],
 'a payout for leaving a skull':[8,40,rule(3,4,FLED)],
 'the first spin landing twice':[1,20,rule(39)],
 'the last wedge seen ahead':[3,20,rule(46,1,LAST)],
 'a suit that cannot come twice':[1,15,rule(67)],
 'a wheel with uneven odds':[1,20,rule(44,1,SPADE)],
 'wedges that never come up':[1,20,rule(45,1,SPADE)],
 'a bank that grows':[2,30,rule(4,10),rule(13,5,HIT)],
 'a bank that shrinks':[2,30,rule(4,10),rule(23,5,MISS)],
 'a fine':[2,30,rule(4,10),rule(22,6,MISS)],
 'the wheel moving on':[2,30,rule(12,3,HIT)],
 'a second wedge that pays':[2,30,rule(16,2,HIT)]
}
for(const [name,[site,aim,...parts]] of Object.entries(about)){
 const run=start({site,aim,build:[plain,short,card(2,...parts)]}),odds=shown(run)
 assert.equal(odds,counted(run),'odds with '+name)
 assert.notEqual(odds,shown(start({site,aim,build:[plain,short,card(2,...parts.slice(0,-1))]})),name+' makes no difference')
}

// In older runs a nudge has to pay more than the landing that it leaves
const older=(...ks)=>ks.map(k=>readCards([1,...ask(orders.older,k)])[0])
for(const [site,aim,...ks] of [[3,775,45,3,20],[1,450,45,3,29],[1,375,46,3,9],[4,350,45,9,3],[5,900,47,3,20],[2,600,48,3,13]]){
 const run=start({old:1,site,aim,build:[...older(...ks),card(44,rule(25,3))]})
 assert.equal(shown(run),counted(run),'odds of an older run with '+ks)
}

// Relics as they are dealt, on floors that neither every nor no way of playing clears
const deal=(seed,k)=>{const words=ask(orders.card,base,seed,k);assert(words.length,'seed '+seed+' deals no card '+k);return readCards([1,...words])[0]}
const fit=run=>shown(run)>1e5&&shown(run)<9e5
let dealt=0,left=0
for(let seed=1;seed<=24;seed++){
 const build=[deal(seed,100+seed%6),short,deal(seed,3+seed%33),deal(seed,36+(seed*7+2)%30)]
 const run=Array.from({length:20},(_,i)=>start({site:1+seed%11,aim:12+4*i,build})).find(fit)
 try{
  if(run)assert.equal(shown(run),counted(run,3e4),'odds of a floor from seed '+seed)
  run?dealt++:left++
 }catch(e){if(e!==long)throw e;left++}
}
assert(dealt>15,'too few floors were counted: '+dealt)
console.log('[odds] effects='+Object.keys(about).length+' older=6 dealt='+dealt+' left='+left+' moves='+moves)
