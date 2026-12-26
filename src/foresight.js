import {chart,entryWords,listWords,move,orders,read,readCards,readShares,readTies,recipe,sharesWords,tiesWords,write,fields} from './wire.js'
import {base,known,sheet} from './dealt.js'
// Asks the solver ahead for the next packs, the odds with each card and what cards do together
const zeros=names=>Object.fromEntries(names.map(name=>[name,0]))
const still={now:zeros(fields.moment),before:zeros(fields.moment),...zeros(fields.play)}
// The next run matters on every floor, all else only on the one that asked
const [FIRST,NOW,SOON,LATER,LAST]=[-1,0,1,2,3]
const COMMON=70,PACK=2,LAST_SITE=11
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
 // The cards of a pack depend on the floor's start and not on how it is played
 function packWords(r,least,rolled){
  return [orders.pack,...base(),least,rolled,...write({...r,stage:1,play:still,offers:rolled?r.offers:[],...zeros(fields.tail)})]
 }
 const chance=(entry,cards,rank)=>{
  const said=mind.seek(oddsWords(entry,cards),rank)
  return said&&(said[0]??null)
 }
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
  const {entry,cards,at}=table(s,r,id,own)
  return weigh(entry,cards,at,rank)
 }
 // The floor that a card is judged by, and the build with it
 const table=(s,r,id,own=s.cards.indexOf(id))=>({entry:r.stage===PACK?coming(s):r.entry,now:r.stage===PACK?still.now:r.play.now,cards:own<0?[...r.build,known(id)]:r.build,at:own<0?r.build.length:own})
 // What a card changes about each wedge, and how one landing of that pays
 function lens(s,id){
  const {entry,now,cards,at}=table(s,read(s.run),id)
  return {chart:chart(entry,now,cards,at),pays:view=>recipe(entry,now,cards,view)}
 }
 // What the card does together with each other one for the odds of this floor
 function ties(s,id,rank){
  const r=read(s.run),{entry,cards,at}=table(s,r,id),said=r.stage&&mind.seek(pairWords(entry,cards,at),rank)
  return said?readTies(said):undefined
 }
 const deal=seed=>[orders.deal,seed,...base()]
 return {
  insight,lens,ties,
  // The next pack as soon as it is known
  async pack(s){
   const r=read(s.run)
   return readCards(await mind.wait(packWords(r,sheet(s).rank,r.stage===PACK?r.rolled+1:0),NOW))
  },
  // Waits for all that the cards of an open pack show
  async figures(s){
   const {build}=read(s.run),entry=coming(s),hands=[blank,...s.choices.map(known)].map(card=>[...build,card])
   await Promise.all([...hands.map(cards=>oddsWords(entry,cards)),...hands.slice(1).map(cards=>worthWords(entry,cards))].map(words=>mind.wait(words,NOW)))
  },
  run:seed=>mind.wait(deal(seed),FIRST),
  // Everything that the player may want to see next, in the order in which it is needed
  prepare(s){
   const r=read(s.run)
   const entry=coming(s),open=r.stage===PACK,first=sheet(s).rank
   if(!r.stage||open)for(const id of s.choices)insight(s,id,NOW)
   if(!r.stage)return
   if(!open&&r.entry.site<LAST_SITE||open&&s.reroll)for(let least=first;least<=(open?first:has(r.build,'does',COMMON)?2:Math.min(3,first+2));least++){
    const said=mind.seek(packWords(r,least,open?r.rolled+1:0),SOON)
    if(!said)continue
    for(const card of readCards(said)){
     const cards=[...r.build,card]
     if(open||settled(cards))weigh(entry,cards,r.build.length,LATER)
    }
   }
   for(const id of s.cards)insight(s,id,LATER)
   for(const id of s.cards)ties(s,id,LAST)
  }
 }
}
