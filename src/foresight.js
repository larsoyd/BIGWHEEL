import {entryWords,listWords,move,orders,read,readCards,readTies,tiesWords,write,fields} from './wire.js'
import {base,known,sheet} from './dealt.js'
// Asks the solver ahead for the next packs, the odds with each card and what cards do together
const zeros=names=>Object.fromEntries(names.map(name=>[name,0]))
const still={now:zeros(fields.moment),before:zeros(fields.moment),...zeros(fields.play)}
const [NOW,SOON,LATER,LAST]=[0,1,2,3]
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

// The offer preview and its payout replay must use the same next floor.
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
 // Odds without and with a card, and each pair that it makes. What nobody knows yet is undefined
 function weigh(entry,cards,at,rank){
  const now=chance(entry,cards.with(at,blank),rank),after=chance(entry,cards,rank)
  const said=mind.seek(pairWords(entry,cards,at),rank+1)
  return {now,after,ties:said&&readTies(said)}
 }
 // A playstyle shows its worth on the third floor, since nearly everyone clears the first two
 function trial(r,id,rank){
  const entry=coming({run:write({...r,entry:{...r.entry,site:1}})})
  return {now:chance(entry,[blank],rank),after:chance(entry,[known(id)],rank)}
 }
 function insight(s,id,rank=NOW){
  const r=read(s.run),own=s.cards.indexOf(id)
  if(!r.stage)return trial(r,id,rank)
  const cards=own<0?[...r.build,known(id)]:r.build
  return weigh(r.stage===PACK?coming(s):r.entry,cards,own<0?r.build.length:own,rank)
 }
 const deal=seed=>[orders.deal,seed,...base()]
 return {
  insight,
  // The next pack as soon as it is known
  async pack(s){
   const r=read(s.run)
   return readCards(await mind.wait(packWords(r,sheet(s).rank,r.stage===PACK?r.rolled+1:0),NOW))
  },
  // Waits for all that the first card of an open pack shows, and for the odds of the others
  async figures(s){
   const {build}=read(s.run),entry=coming(s),hands=[blank,...s.choices.map(known)].map(card=>[...build,card])
   await Promise.all([...hands.map(cards=>oddsWords(entry,cards)),pairWords(entry,hands[1],build.length)].map(words=>mind.wait(words,NOW)))
  },
  run:seed=>mind.wait(deal(seed),NOW),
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
   for(const id of s.cards)insight(s,id,LAST)
  }
 }
}
