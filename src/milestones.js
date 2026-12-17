// Plan against the floor balance, before any readout frames are sampled.
// A single tick can cross both thresholds. The surplus is final at the last tick.
export function milestones(old,goal,plan,preview=false){
 const end=old+plan.amount
 const marks=[]
 if(preview||end<goal||end<=old)return marks
 const gap=plan.fast?.46:.59
 if(old<goal){
  const at=plan.ticks.find(tick=>old+tick.value>=goal).at
  marks.push({kind:'clear',at,span:end>goal?Math.max(gap,plan.end-at):plan.fast?.76:1.04})
 }
 if(end>goal){
  marks.push({kind:'over',at:plan.end,excess:end-goal,repeat:old>goal,
   span:old>goal?.71:plan.fast?.81:1.06})
 }
 return marks
}

// Drain every crossed mark on a long frame or an early bank. Preserve the
// spacing between the two attacks even when the counter is fast-forwarded.
export function announce(a,time,now,fire){
 while(a.marks.length&&a.marks[0].at<=time){
  const cue=a.marks.shift()
  const delay=Math.max(0,(a.nextMark||0)-now)
  fire(cue,delay)
  a.nextMark=now+delay+cue.span
 }
}

// Resolve these against the displayed counter, not the already committed spin.
// If several thresholds share a tick or a slow frame, only strike the highest
// lamp. Reserve a short gap on either side of the main bell.
export const thresholds=[.25,.5,.75,.9]
export function contacts(old,goal,plan){
 const hit=portion=>plan.ticks.find(t=>old+t.value>=Math.ceil(goal*portion))?.at
 const end=hit(1)??Infinity
 let next=end
 const cues=[]
 for(let i=thresholds.length-1;i>=0;i--){
  if(old>=Math.ceil(goal*thresholds[i]))break
  const at=hit(thresholds[i])
  if(at===undefined||next-at<(next===end?.14:.095))continue
  cues.unshift({at,index:i})
  next=at
 }
 return cues
}
export function strike(queued,time,full,fire){
 let last
 while(queued.length&&queued[0].at<=time)last=queued.shift()
 if(last&&!full)fire(last.index)
}
