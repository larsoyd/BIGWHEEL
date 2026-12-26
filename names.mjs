// Reads a name back into the words that it was made of
import {readFileSync} from 'node:fs'
const at=name=>new URL('./verified/'+name,import.meta.url),lexicon=readFileSync(at('call/src/lexicon.rt'),'utf8')
export const sights=[...readFileSync(at('form/src/sight.rt'),'utf8').matchAll(/^pub const (\w+): u64/gm)].map(m=>m[1])
const body=name=>lexicon.split('pub const '+name+':')[1].split('= [')[1].split('];')[0]
const list=name=>new Map([...body(name).matchAll(/\("([^"]+)", (\w+), [^,]+, ([^)]+)\)/g)].map(([,word,kind,shows])=>[word,{word,kind,shows:shows.match(/(?<=s::)\w+/g)??[]}]))
const plain=name=>body(name).match(/(?<=")[^",]+(?=")/g)
const nouns=list('NOUNS'),looks=list('LOOKS'),heads=list('HEADS'),tails=list('TAILS'),orders=[...list('ORDERS').keys()]
const ways=list('WAYS'),people=new Set(plain('PEOPLE')),titles=plain('TITLES'),where=plain('WHERE')
const known=word=>nouns.get(word)??(people.has(word)?{word,kind:'PERSON',shows:[]}:null)
// Every way to read it, with the word that says what the relic is. A few have two
export function readings(name,whole=known){
 const out=[],tell=(noun,...others)=>{if(noun&&others.every(Boolean))out.push({noun,words:[noun,...others]})}
 const cut=(link,run)=>{for(let i=name.indexOf(link);i>0;i=name.indexOf(link,i+1))run(name.slice(0,i),name.slice(i+link.length))}
 tell(whole(name))
 for(const start of where)if(name.startsWith(start))tell(whole(name.slice(start.length)))
 for(const start of titles)if(name.startsWith(start)&&people.has(name.slice(start.length)))tell(whole(name.slice(start.length)))
 cut(' the ',(a,b)=>{if(orders.includes(a))tell(whole(b))})
 cut("'s ",(a,b)=>tell(whole(b),whole(a)))
 for(const link of [' of the ',' of ',' and '])cut(link,(a,b)=>tell(whole(a),whole(b)))
 cut(' ',(a,b)=>{tell(whole(b),looks.get(a));tell(whole(b),whole(a))})
 if(!name.includes(' '))for(const [head] of heads)if(name.startsWith(head))tell(tails.get(name.slice(head.length)))
 return out
}
// The same for a route, which ends in a way, and for a dealer with a trade or a head
export function routes(name){
 const way=word=>ways.get(word)??known(word)
 return readings(name,way).filter(({noun,words})=>ways.has(noun.word)||noun.kind==='PLACE'||name.includes(' of ')&&words.some(w=>ways.has(w.word)))
}
export function dealers(name){
 const out=[],tell=(...words)=>{if(words.every(Boolean))out.push({noun:words[0],words})},[a,b]=name.split(' the ')
 for(const title of titles)if(name.startsWith(title))tell(nouns.get(name.slice(title.length)))
 if(b)tell(nouns.get(b),known(a))
 for(const person of people)if(name.startsWith(person+' '))tell(nouns.get(name.slice(person.length+1)))
 if(name.startsWith('The '))for(let i=name.indexOf(' ',4);i>0;i=name.indexOf(' ',i+1))tell(nouns.get(name.slice(i+1)),looks.get(name.slice(4,i)))
 return out
}
// What a reading speaks of and the model lacks. A beast that no model can show may only own something
export const absent=({noun,words},there)=>words.filter(w=>w.shows.length?!w.shows.some(x=>there.includes(x)):w.kind==='THING'&&!looks.has(w.word)||w.kind==='BEAST'&&w===noun).map(w=>w.word)
