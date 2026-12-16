import {sounds} from './tally.js'
import {chainCues} from './chain.js'
// All times relative to the instant the wheel lands. One clock for the chain and the bank.
export function payoutCues(plan,chain,show){
 const {kind,big,match,jackpot,choir,scratch}=show
 const start=chain.length,rate=plan.fast?1.37:1
 const list=chainCues(chain).map(event=>({...event,bank:'chain'}))
 const add=(bank,sample,when,gain,rate=1,pan=0)=>list.push({bank,sample,at:start+when,gain,rate,pan})
 if(kind==='royal'&&choir){
  add('anthem',0,0,.62,rate);add('deck','rain',1.25/rate,.27,1.39)
 }else if(kind==='out'){
  add('deck','fail',0,.73,.77);add('deck','slam',0,.79,.69)
 }else if(match){
  add('match',0,0,.65,plan.fast?1.15:1)
  if(big){add('deck','rain',.32,.42,1.24);add('deck','slam',.58,.35,.97)}
 }else if(big){
  add('deck','jack',0,.78,jackpot?1:1.04)
  if(jackpot)add('deck','rain',.19,.4,.94)
 }else add('deck','small',0,.53,.97)
 if(kind==='royal'&&big)add('foil',jackpot?'hall':'claps',.132,jackpot?.369:.277)
 if(scratch)add('scratch',0,0,.5)
 for(const hit of sounds(plan))list.push({...hit,bank:'meter',gain:hit.gain*.84,at:start+hit.at})
 return list.sort((a,b)=>a.at-b.at)
}
export function envelope(length){
 return {attack:Math.min(.0011,length*.1),fade:Math.min(length*.24,length>.4?.133:.026)}
}
