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
