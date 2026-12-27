import {chart,entryWords,listWords,move,orders,read,readCards,readShares,readTies,recipe,sharesWords,tiesWords,write,fields} from './wire.js'
import {base,known,routeWords,sheet,way,ways} from './dealt.js'
// Asks the solver ahead for the next packs, the odds with each card and what cards do together
const zeros=names=>Object.fromEntries(names.map(name=>[name,0]))
const still={now:zeros(fields.moment),before:zeros(fields.moment),...zeros(fields.play)}
// The next run matters on every floor, all else only on the one that asked
const [FIRST,NOW,SOON,LATER,LAST]=[-1,0,1,2,3]
const COMMON=70,PACK=2,ROUTE=3,LAST_SITE=11,DEALERS=[5,11]
// What a floor starts with only matters to rules that count it, so all else is left out of a question
const counted={rerolls:18,surplus:20,nudges:21,spins:22,golds:23,escapes:24,nudged:25,matches:26}
const has=(cards,name,n)=>cards.some(c=>c.parts.some(p=>p[name]===n))
const needed=(entry,cards)=>({...entry,held:0,scars:0,...Object.fromEntries(Object.entries(counted).map(([name,n])=>[name,has(cards,'counts',n)?entry[name]:0]))})
const leftovers=['surplus','nudges','spins','golds','escapes','nudged','matches','rerolls']
const settled=cards=>!leftovers.some(name=>has(cards,'counts',counted[name]))
const blank={k:0,rank:0,face:0,parts:[]}
const oddsWords=(entry,cards)=>[orders.odds,...entryWords(needed(entry,cards)),...listWords(cards)]
const pairWords=(entry,cards,at)=>tiesWords(needed(entry,cards),cards,at)
const worthWords=(entry,cards)=>sharesWords(needed(entry,cards),cards)

// The floor after this one, as a pack leaves it
export function coming(s){
 const said=move('next',s.run)
 return Object.fromEntries(fields.entry.map((name,i)=>[name,said[i]]))
}
export function foresight(mind){
 // A pack depends on how the floor began, and in a newer run on the ways after it
 function packWords(r,least,rolled,on){
  return [orders.pack,...base(),least,rolled,...write({...r,stage:1,play:still,offers:rolled?r.offers:[],...zeros(fields.tail),age:r.age}),...r.age?listWords(on):[]]
 }
 const chance=(entry,cards,rank)=>{
  const said=mind.seek(oddsWords(entry,cards),rank)
  return said&&(said[0]??null)
 }
 // Runs of an older make have no ways between their floors
 const winds=r=>!!r.age&&r.stage>0&&r.entry.site<LAST_SITE
 // The cards of the ways to the next floor. Undefined while they are being laid out
 function roads(s,rank=SOON){
  const said=mind.seek(routeWords(s),rank)
  return said&&readCards(said)
 }
 // A dealer who waits on the next floor counts for every card that is taken before it.
 // Which of two ways it will be is for the player to say, so they don't
 const meets=r=>winds(r)&&DEALERS.includes(r.entry.site+1)
 const guests=(s,r)=>r.stage===PACK&&meets(r)?roads(s,NOW):[]
 // Odds without and with a card, and what every card brings then. What nobody knows yet is undefined
 function weigh(entry,cards,at,rank){
  const now=chance(entry,cards.with(at,blank),rank),after=chance(entry,cards,rank)
  const said=mind.seek(worthWords(entry,cards),rank)
  return {now,after,at,worth:said&&readShares(said,cards.length)}
 }
 // A playstyle shows its worth on the third floor, since nearly everyone clears the first two
 function trial(r,id,rank){
  const entry=coming({run:write({...r,entry:{...r.entry,site:1}})})
  return {now:chance(entry,[blank],rank),after:chance(entry,[known(id)],rank)}
 }
 function insight(s,id,rank=NOW){
  const r=read(s.run),own=s.cards.indexOf(id)
  if(!r.stage)return trial(r,id,rank)
  if(known(id).group){
   const entry=coming(s),after=chance(entry,[...r.build,...known(id).group],rank)
   // nobody gets past a dealer, so there is nothing to compare with
   return meets(r)?{now:after,after,only:true}:{now:chance(entry,r.build,rank),after}
  }
  const {entry,cards,at,house}=table(s,r,id,own)
  return cards?{...weigh(entry,cards,at,rank),house}:{}
 }
 // The floor that a card is judged by, and the build with it
 function table(s,r,id,own=s.cards.indexOf(id)){
  const pack=r.stage===PACK,rules=pack?guests(s,r):r.house
  return {entry:pack?coming(s):r.entry,now:pack?still.now:r.play.now,at:own<0?r.build.length:own,
   cards:rules&&[...own<0?[...r.build,known(id)]:r.build,...rules],house:rules?.length?pack?ways(r.seed,r.entry.site+1,rules)[0]:s.house:''}
 }
 // What a card changes about each wedge, and how one landing of that pays
 function lens(s,id){
  const {entry,now,cards,at,house}=table(s,read(s.run),id)
  return cards?{chart:chart(entry,now,cards,at),pays:view=>recipe(entry,now,cards,view),house}:{}
 }
 // What the card does together with each other one for the odds of this floor
 function ties(s,id,rank){
  const r=read(s.run),{entry,cards,at}=table(s,r,id),said=r.stage&&cards&&mind.seek(pairWords(entry,cards,at),rank)
  return said?readTies(said):undefined
 }
 const deal=seed=>[orders.deal,seed,...base()]
 return {
  insight,lens,ties,
  // What lies ahead, one name for each way, or undefined as long as nobody knows
  ahead(s){
   const r=read(s.run)
   return winds(r)?roads(s)&&ways(r.seed,r.entry.site+1,roads(s)):[]
  },
  async roads(s){return readCards(await mind.wait(routeWords(s),NOW))},
  // The next pack as soon as it is known
  async pack(s){
   const r=read(s.run),on=r.age?readCards(await mind.wait(routeWords(s),NOW)):[]
   return readCards(await mind.wait(packWords(r,sheet(s).rank,r.stage===PACK?r.rolled+1:0,on),NOW))
  },
  // Waits for all that the cards of an open pack show
  async figures(s){
   const r=read(s.run),{build}=r,entry=coming(s)
   if(r.stage===ROUTE){
    await Promise.all([[],...s.choices.map(id=>known(id).group)].map(group=>mind.wait(oddsWords(entry,[...build,...group]),NOW)))
    return
   }
   const rules=meets(r)?readCards(await mind.wait(routeWords(s),NOW)):[],hands=[blank,...s.choices.map(known)].map(card=>[...build,card,...rules])
   await Promise.all([...hands.map(cards=>oddsWords(entry,cards)),...hands.slice(1).map(cards=>worthWords(entry,cards))].map(words=>mind.wait(words,NOW)))
  },
  run:seed=>mind.wait(deal(seed),FIRST),
  // Everything that the player may want to see next, in the order in which it is needed
  prepare(s){
   const r=read(s.run)
   const entry=coming(s),open=r.stage===PACK,first=sheet(s).rank
   if(!r.stage||open||r.stage===ROUTE)for(const id of s.choices)insight(s,id,NOW)
   if(!r.stage||r.stage===ROUTE)return
   const on=winds(r)?roads(s):[],rules=meets(r)?on:[]
   // the ways are known by now, so the odds of each with each card can be
   if(open&&on&&!meets(r)&&r.picks===1)for(const id of s.choices)for(const w of ways(r.seed,r.entry.site+1,on))chance(entry,[...r.build,known(id),...known(w).group],LATER)
   if(!open&&r.entry.site<LAST_SITE||open&&s.reroll)for(let least=first;least<=(open?first:has(r.build,'does',COMMON)?2:Math.min(3,first+2));least++){
    const said=on&&mind.seek(packWords(r,least,open?r.rolled+1:0,on),SOON)
    if(!said||!rules)continue
    for(const card of readCards(said)){
     const cards=[...r.build,card,...rules]
     if(open||settled(cards))weigh(entry,cards,r.build.length,LATER)
    }
   }
   for(const id of s.cards)insight(s,id,LATER)
   for(const id of s.cards)ties(s,id,LAST)
  }
 }
}
