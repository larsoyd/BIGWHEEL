import {newRun,setStyle} from './run.js'

// Older saves have no "started" flag. A blank save can also be created by
// toggling sound on the title screen, before the player commits to a run.
export function isActive(state,started){
 return !['won','lost'].includes(state.phase)&&
  !!(started||state.spins||state.floor||state.prev||state.phase!=='ready')
}

export function startRun(previous,choice){
 const next=newRun(previous.best,previous.wins)
 setStyle(next,choice)
 return next
}

// Practice is always an ephemeral run. Use a plausible carry and the actual
// floor rules, including Encore and Skeleton Key, with no score preloaded.
export function practiceRun(floor=0){
 if(!Number.isInteger(floor)||floor<0||floor>5)throw RangeError('Invalid practice floor')
 const rel=['extra','key','double','echo','scarab','coin','gun','helm','blade','anchor','pearl'].slice(0,6+floor)
 return {...newRun(),stage:2,floor,rel,left:6,nudges:2}
}
