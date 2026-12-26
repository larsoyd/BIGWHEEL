// The names that the rules give to cards: one owner each, short enough, and never tied to an effect
import assert from 'node:assert/strict'
import {ask} from './src/engine.js'
import {nameWords,orders,readCards,seenWords} from './src/wire.js'
import {absent,readings,sights} from './names.mjs'
const RUNS=150,base=ask(orders.base),letters=name=>name.toLowerCase().replace(/[^a-z]/g,'')
const pool=Array.from({length:75},(_,i)=>ask(i%2?orders.cast:orders.card,...base,900+i,i<72?i:28+i)).filter(w=>w.length).map(w=>readCards([1,...w])[0])
const call=(seed,card)=>String.fromCharCode(...ask(nameWords(seed,card)))
const marks=(low,high)=>sights.filter((_,i)=>[low,high][i>>5]/2**(i%32)%2>=1)
// A flame on a rocket or a heart in a pan is only a detail of the thing
const details=['FLAME','JEWEL','HEART','STAR','COIN','WINGS']
const shown=(seed,card)=>{
 const w=ask(seenWords(seed,card)),lead=marks(w[0],w[1]),body=lead.filter(mark=>!details.includes(mark))
 return {there:[...lead,...marks(w[2],w[3])],main:body.length?body:lead}
}
const all=[],pairs=[],wrong=[],beside=[]
let claimed=0,doubtful=0
for(let seed=1;seed<=RUNS;seed++){
 const names=pool.map(card=>call(seed,card)),ends=new Map()
 for(const [i,name] of names.entries()){
  const {there,main}=shown(seed,pool[i]),read=readings(name)
  assert(read.length,name+' is made of no known words')
  doubtful+=new Set(read.map(way=>way.noun.word)).size>1
  claimed+=read[0].noun.shows.length>0
  if(read.every(way=>way.noun.shows.length&&!way.noun.shows.some(mark=>main.includes(mark))))beside.push(name+' on '+main)
  if(read.every(way=>absent(way,there).length))wrong.push(name+' ('+absent(read[0],there)+' on '+there+')')
 }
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
assert.equal(wrong.length,0,wrong.length+' of '+all.length+' names claim a thing that is not there, as '+wrong.slice(0,5).join('; '))
assert.equal(beside.length,0,beside.length+' names call a relic by a detail of it, as '+beside.slice(0,5).join('; '))
assert(doubtful<all.length*.01,'names that can be read in two ways='+doubtful)
assert(claimed>all.length*.2,'names that say what the card is='+claimed)
const kind=name=>{const [{noun,words}]=readings(name);return [noun.kind,...words.slice(1).map(w=>w.kind),name.match(/ (of the|of|and|the) |'s /)?.[0].trim()??(name.includes(' ')?'':'one')].join(' ')}
const kinds=often(all.map(kind)),middle=pairs.reduce((a,b)=>a+b)/RUNS
assert(kinds.filter(([,n])=>n>all.length*.02).length>=8,'kinds='+JSON.stringify(kinds))
assert(kinds[0][1]<all.length*.4,'kinds='+JSON.stringify(kinds))
assert(middle<2,'pairs that end alike='+middle)
for(const words of [nameWords(1,pool[0]).slice(0,-1),nameWords(1,pool[0]).with(3,9)])assert.equal(ask(words).length,0)
const [[top,times]]=often(all)
console.log('[names] names='+all.length+' different='+new Set(all).size+' kinds='+kinds.length+' alike='+middle.toFixed(1)+' claimed='+claimed+' doubtful='+doubtful+' most="'+top+'" times='+times)
