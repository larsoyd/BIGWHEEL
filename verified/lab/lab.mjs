// Asks the rules what a whole floor is worth to a run, with every nudge, risk and hidden bonus
import {voice} from '../../src/engine.js'
import {cells,entryWords,fields,listWords} from '../../src/wire.js'
import rules from './rules.js'

export const ONE=2**40
export const ROOM=2**24
const PRICE=50
let tell
export const lab=(...words)=>{
 tell??=voice(new WebAssembly.Instance(new WebAssembly.Module(Buffer.from(rules,'base64url'))))
 return tell(words.flat())
}
export const won={marks:[0,0],plain:[ONE,ONE,ONE],found:[ONE,ONE,ONE],lost:0,chip:0}
// What best play makes of a floor, as a share of ONE that is rounded down or up. Without room for
// all moments of a floor there is no answer
export function side(up,entry,build,prize=won,{room=ROOM,now,found=0}={}){
 const {marks,plain,found:gift,lost=0,chip=0}=prize
 const [kind,worth,pages]=lab(PRICE,entryWords(entry),listWords(build),marks,plain,gift,lost,chip,+up,room,...now?[1,cells(fields.moment,now),found]:[0])
 return kind===1?{worth,pages}:{refused:kind===3?'unavailable':'invalid'}
}
export function price(entry,build,prize,how){
 const low=side(false,entry,build,prize,how)
 if(low.refused)return {kind:low.refused}
 const high=side(true,entry,build,prize,how)
 return {kind:low.worth===high.worth?'exact':'bounded',low:low.worth,high:high.worth,pages:low.pages}
}
