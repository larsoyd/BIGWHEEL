// Faults that a player would see, each planted in a copy of the source. The gate has to name it
const flow='src/flow.js',shows="dress(node,Object.fromEntries(Object.entries(pose()).map(([lane,[place]])=>[lane,place])),home)"
// something else in one frame of each movement, the ninth
const once=(then,after='')=>[shows,"own.count=(own.count??0)+1;if(own.count===9){"+then+"}else{"+shows+(after&&";if(own.count===10){"+after+"}")+"}"]
export const planted=[
 {kind:'flash',file:flow,edits:[[shows,"own.count=(own.count??0)+1;"+shows+";if([9,10].includes(own.count))node.style?.setProperty('opacity',own.count-9)"]],scene:'hasty'},
 {kind:'vanish',file:flow,edits:[[" move(node,to,{...how,done:()=>node.remove()})"," node.remove()"]],scene:'twice'},
 {kind:'teleport',file:flow,edits:[[" nodes.forEach((node,i)=>settle(node,before[i],{...how,delay:delay(i)}))",""]],scene:'hasty'},
 {kind:'speed',file:flow,edits:[["[place,speed,force]=first,","[place]=first,speed=0,force=0,"],["curve(to[lane],first,","curve(to[lane],[place,0,0],"]],scene:'hasty'},
 {kind:'reset',file:flow,edits:[once("dress(node,Object.fromEntries(Object.keys(lanes).map(lane=>[lane,lane==='seen'?pose().seen[0]:rest[lane]??0])),false)")],scene:'take'},
 {kind:'layer',file:flow,edits:[[shows,"own.count=(own.count??0)+1;"+shows+";if([9,10].includes(own.count))node.style?.setProperty('z-index',own.count===9?-1:'')"]],scene:'take'},
 {kind:'under',file:'src/ui.css',edits:[["#carry{position:absolute;inset:0;z-index:7;","#carry{position:absolute;inset:0;z-index:5;"]],scene:'take'},
 {kind:'stall',file:'src/main.js',edits:[[" flow.frame(ms)\n"," if((frame.count=(frame.count??0)+1)%30>3)flow.frame(ms)\n"]],scene:'hasty'},
 {kind:'pop',file:'src/glide.js',edits:[["flow.move(node,{seen:1},{from:{seen:0},span:time*.62,delay:time*.16})",""]],scene:'pages'},
 {kind:'pop',file:'src/lobby.css',edits:[["#game[data-lobby] :is(#award,#secret){transition",":is(#award,#secret){transition"]],scene:'bonus'},
 {kind:'size',file:'src/glide.js',edits:[["sheet.append(old)\n    frame(from,to,moving)","sheet.append(old)\n    frame(to,to,{})"]],scene:'pages'},
 {kind:'blank',file:'src/prizes.js',edits:[["   if(node.lastPaint===pose)continue\n","   if(node.lastPaint===pose||node.lastPaint===undefined&&(node.asked=(node.asked??0)+1)<12)continue\n"]],scene:'pages'},
 {kind:'drift',file:'src/audio.js',edits:[["deck('pin'+((j*7+offset)%10),t+s,","deck('pin'+((j*7+offset)%10),t+s*1.03,"]]}
]
