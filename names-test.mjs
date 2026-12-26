// The names that the rules give to cards: one owner each, short enough, and never tied to an effect
import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {nameWords,orders,readCards} from './src/wire.js'
const RUNS=150,base=ask(orders.base),letters=name=>name.toLowerCase().replace(/[^a-z]/g,'')
const pool=Array.from({length:75},(_,i)=>ask(orders.card,...base,900+i,i<72?i:28+i)).filter(w=>w.length).map(w=>readCards([1,...w])[0])
const call=(seed,card)=>String.fromCharCode(...ask(nameWords(seed,card)))
const all=[],pairs=[]
for(let seed=1;seed<=RUNS;seed++){
 const names=pool.map(card=>call(seed,card)),ends=new Map()
 assert(names.every(name=>/^[A-Z][A-Za-z '-]*[a-z]$/.test(name)&&name.length<=22),'seed='+seed+' names='+names.filter(name=>!/^[A-Z][A-Za-z '-]*[a-z]$/.test(name)||name.length>22))
 assert.equal(new Set(names.map(letters)).size,names.length,'seed='+seed+' has two cards of one name')
 // the order in which a page asks makes no difference
 if(seed%30===0)assert.deepEqual(pool.toReversed().map(card=>call(seed,card)).reverse(),names)
 for(const [i,name] of names.entries()){
  const end=name.split(' ').at(-1),half=letters(name).length/2
  assert(half%1||letters(name).slice(0,half)!==letters(name).slice(half),name+' says one word twice')
  // eleven packs and three playstyles show a player about 36 cards
  if((i*7+seed)%75<36)ends.set(end,(ends.get(end)??0)+1)
 }
 pairs.push([...ends.values()].reduce((n,k)=>n+k*(k-1)/2,0))
 all.push(...names)
}
const often=list=>{const n=new Map();for(const x of list)n.set(x,(n.get(x)??0)+1);return [...n].sort((a,b)=>b[1]-a[1])}
// a fixed table of names would give each card the same one in every run
for(const [i,card] of pool.entries()){
 const own=all.filter((_,at)=>at%pool.length===i),[[name,n]]=often(own)
 assert(n<=RUNS*.06,'card '+card.k+' is called '+name+' in '+n+' of '+RUNS+' runs')
}
const kind=name=>name.replace(/\b[A-Z][a-z]+(-[A-Za-z-]+)?\b/g,w=>/^(The|Under|Behind|Past|Beneath|Old|Madame|Captain|Little|Saint)$/.test(w)?w:'X').replace(/^(Under|Behind|Past|Beneath)/,'By').replace(/^(Old|Madame|Captain|Little|Saint)/,'Dear')
const kinds=often(all.map(kind)),middle=pairs.reduce((a,b)=>a+b)/RUNS
assert(kinds.filter(([,n])=>n>all.length*.02).length>=8,'kinds='+JSON.stringify(kinds))
assert(kinds[0][1]<all.length*.4,'kinds='+JSON.stringify(kinds))
assert(middle<2,'pairs that end alike='+middle)
for(const words of [nameWords(1,pool[0]).slice(0,-1),nameWords(1,pool[0]).with(3,9)])assert.equal(ask(words).length,0)
const [[top,times]]=often(all)
console.log('[names] names='+all.length+' different='+new Set(all).size+' kinds='+kinds.length+' alike='+middle.toFixed(1)+' most="'+top+'" times='+times)
