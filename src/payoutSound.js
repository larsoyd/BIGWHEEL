import {drawerTime,sounds} from './tally.js'
import {chainCues} from './chain.js'
import {novaTime} from './awardCues.js'
// All times relative to the instant the wheel lands. One clock for the chain and the bank.
export function payoutCues(plan,chain,show){
 const {kind,big,match,jackpot,choir,scratch}=show
 const start=chain.length,rate=plan.fast?1.37:1
 const list=chainCues(chain).map(event=>({...event,bank:'chain',gain:event.gain*.77}))
 const add=(bank,sample,when,gain,rate=1,pan=0)=>list.push({bank,sample,at:start+when,gain,rate,pan})
 if(kind!=='out'){
  // Use the lead's exact strike time. Its pitch can climb without shrinking the drum.
  const leads=list.filter(c=>c.lead)
  leads.forEach(({at},i)=>list.push({bank:'impact',sample:'punch',at,gain:.43+.062*Math.min(i,5),rate:1,pan:0}))
  const burst=novaTime(plan)
  if(Number.isFinite(burst)){
   add('impact','punch',0,.67)
   add('impact','nova',burst,1.03)
  }else if(big||kind==='royal')add('impact','vault',0,jackpot?.96:.72+.025*plan.rank)
  else add('impact',match?'punch':'key',0,match?.63:.34)
  // The last tick closes the drawer. Never run a sub hit on every coin.
  add('impact',big?'punch':'key',drawerTime(plan),.32+.049*plan.rank)
 }
 if(kind==='royal'&&choir){
  add('anthem',0,0,.49,rate);add('deck','rain',1.25/rate,.22,1.15)
 }else if(kind==='out'){
  add('deck','fail',0,.73,.77);add('deck','slam',0,.79,.69)
 }else if(match){
  add('match',0,0,.53,plan.fast?1.1:1)
  if(big){add('deck','rain',.32,.42,1.24);add('deck','slam',.58,.35,.97)}
 }else if(big){
  add('deck','jack',0,.61,jackpot?1:1.04)
  if(jackpot)add('deck','rain',.19,.4,.94)
 }else add('deck','small',0,.43,.92)
 if(kind==='royal'&&big)add('foil',jackpot?'hall':'claps',.132,jackpot?.369:.277)
 if(scratch)add('scratch',0,0,.5)
 for(const hit of sounds(plan))list.push({...hit,bank:'meter',gain:hit.gain*.66,at:start+hit.at})
 return list.sort((a,b)=>a.at-b.at)
}
export function envelope(length){
 return {attack:Math.min(.0011,length*.1),fade:Math.min(length*.24,length>.4?.133:.026)}
}
