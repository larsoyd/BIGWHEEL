import assert from 'node:assert/strict'
import {ask} from '../src/engine.js'
import {fields,move,orders,read,readCards,report,story,write} from '../src/wire.js'

// Every number that a run holds or shows, and the effects that are there to change it
const facts={always:0,match:1,miss:2,gold:3,heart:4,low:7,first:12,opens:29,valve:44}
const on=(...names)=>names.reduce((sum,name)=>sum+2**facts[name],0)
const part=(does,size=1,needs=on('always'),counts=0)=>({needs,counts,does,size})
const opens=(does,size=1)=>part(does,size,on('opens'))
const acts={
 add:[part(1),['points','base']],plus:[part(2),['points','plus']],times:[part(3),['points','times']],extra:[part(4),['points','extras']],
 startChips:[opens(4),['now.bank']],nudge:[part(5),['now.nudges']],startNudge:[opens(5),['now.nudges','held']],spin:[part(6),['now.left']],startSpin:[opens(6),['now.left']],
 grow:[part(7),['now.grow']],charge:[part(8),['now.charge']],heat:[part(9),['now.heat']],lull:[part(10),['now.lull','skulls']],
 match:[part(11),['hit']],hop:[part(12,5),['wedge']],yield:[part(13),['now.bank']],least:[part(14,20),['points']],round:[part(15,12),['points']],
 also:[part(16,3),['also','points']],renew:[part(17),['now.seen']],tick:[part(18),['now.beat']],reroll:[part(19),['rerolls']],startReroll:[opens(19),['entry.rerolls','rerolls']],
 lose:[part(20),['points','base']],halve:[part(21),['points','halves']],fine:[part(22),['now.bank']],tithe:[part(23,3),['now.bank']],
 snag:[part(24),['now.nudges']],slip:[part(25),['now.left']],cool:[part(26),['now.heat']],alert:[part(27),['now.alert','skulls']],
 lid:[part(28,1,on('always'),15),['points']],blur:[part(29,1,on('match')),['hit']],rust:[part(30),['now.rust']],
 ease:[opens(32,20),['goal','next']],calm:[opens(33),['skulls']],ward:[opens(34),['now.ward','rest']],haven:[opens(35),['skulls']],trade:[opens(36),['now.left']],
 reach:[opens(37),['reach','nudges']],both:[opens(38),['terms','nudges']],twice:[opens(39),['terms','wedge']],bones:[opens(40,9),['facing']],
 dye:[part(41,3,on('heart')),['kinds']],mint:[part(42,9,on('low')),['faces']],stow:[part(43,2,on('heart')),['marks']],
 load:[part(44,1,on('heart')),['odds','parts']],shun:[part(45,1,on('gold')),['odds','parts']],peek:[part(46,1,on('first')),['veiled','fate']],
 luck:[opens(47),['rank']],lure:[opens(48),['rare','epic']],cards:[opens(49),['width','offered']],picks:[opens(50),['picks']],
 favor:[opens(51),['ranks']],find:[opens(52),['found']],kind:[opens(53),['found']],life:[opens(54),['lives']],
 copy:[opens(55),['copied']],bless:[opens(56),['blessed']],loose:[opens(57),['loosened']],
 raise:[opens(64,20),['goal','next']],reef:[opens(65),['skulls']],pace:[opens(66),['pace','now.left']],bar:[opens(67),['terms','suits']],
 clip:[part(68,2,on('gold')),['faces']],thin:[opens(69),['width','offered']],dross:[opens(70),['ranks']],spend:[opens(71),['entry.rerolls']],mute:[opens(72),['muted']],
 turn:[opens(80,3),['faces']],flip:[opens(81),['faces']],drift:[opens(82),['skulls']],
 fill:[part(96),['now.steam']],stock:[part(97),['now.hold']],drain:[part(98),['now.purse','now.tell']],stride:[part(99),['now.quest']],
 leak:[part(100),['now.steam']],spill:[part(101),['now.hold']],fund:[part(102),['now.purse']],balk:[part(103),['now.quest']],
 valve:[part(1,1,on('valve')),['valves']],stake:[opens(73,3),['stake','now.purse']],cost:[opens(75,2),['moves','now.tell']],temper:[opens(77),['temper','now.tell']],steps:[opens(78,2),['steps','now.quest']]
}
// Numbers that follow from the player, the dice or the count of floors, and are nobody's to change
const beyond={
 'now.turn':'counts the spins',pick:'the choice of the player',right:'the choice of the player',pushed:'the choice of the player',origin:'where the last spin ended',
 fell:'the dice',foundTurn:'the turn of a find',phase:'follows from chips, spins and skulls',stood:'follows from the landing',shut:'follows from the skulls',first:'the payout before a nudge',
 'entry.site':'floors and their scenery are fixed','entry.old':'runs of older versions','entry.aim':'the table of targets','entry.mild':'runs of older versions',
 'entry.held':'counts the relics','entry.scars':'counts the costs','entry.surplus':'follows from the chips','entry.nudges':'follows from the nudges','entry.spins':'follows from the spins',
 'entry.golds':'history','entry.escapes':'history','entry.nudged':'history','entry.matches':'history','entry.hold':'follows from the crates',age:'floors of older runs have no rules',rolled:'counts the rerolls of a pack',
 total:'a record of all chips',spins:'a record of all spins',golds:'history',escapes:'history',nudged:'history',matches:'history',extra:'shown as picks',
 'now.last':'remembers the pick','now.hit':'remembers the match','now.landed':'remembers the suit','now.lamps':'remembers the suits','now.keep':'keeps a skull off the wheel’s own wedge'
}
const dice=seed=>n=>{
 seed=seed+0x6d2b79f5|0
 let t=Math.imul(seed^seed>>>15,1|seed)
 t=t+Math.imul(t^t>>>7,61|t)^t
 return ((t^t>>>14)>>>0)%n
}
const card=(k,parts,rank=1)=>({k,rank,face:k%45,parts})
// A rule for every kind of memory, so that a change of it can be seen
const listeners=[card(1,[part(1,1,on('always'),2),part(1,1,on('always'),8),part(1,1,2**16)]),card(2,[part(1,1,2**36),part(4,1,2**19),part(1,1,2**10)])]
// and one for the gauges, with a dealer who can pay for two of his moves and a contract of four steps
const gauges=[card(4,[opens(73,5),opens(74,3),opens(75,1),opens(78,4)]),card(5,[part(96,2,on('miss')),part(97,2,on('gold')),part(99,1,on('match')),part(102,1,on('miss'))]),
 card(6,[part(1,1,on('always'),27),part(4,1,on('always'),28),part(1,1,2**49),part(1,1,on('always'),29)])]
const fresh=ask(orders.deal,7,1431386,1655487)
function open(build,site){
 const run=read(fresh)
 run.offers=[build[0]];run.picks=1
 let words=move('take',write(run))
 for(const next of build.slice(1)){
  const at=read(words)
  at.stage=2;at.offers=[next];at.picks=1;at.entry.site=Math.max(0,site-1);at.play.now.left=0;at.rerolls=1
  words=move('take',write(at))
 }
 return words
}
const flat=words=>{
 const r=read(words),out={}
 for(const k of fields.moment)out['now.'+k]=r.play.now[k]
 for(const k of fields.play)out[k]=r.play[k]
 for(const k of fields.entry)out['entry.'+k]=r.entry[k]
 for(const k of fields.tail)if(!(k in out))out[k]=r[k]
 return {...out,...report(words),...story(words)}
}
const differ=(a,b)=>JSON.stringify(a)!==JSON.stringify(b)
const changed=new Map()
function seen(act,name){
 if(!changed.has(name))changed.set(name,new Set())
 changed.get(name).add(act)
}
const roll=dice(5)
let games=0
for(const [act,[rule]] of Object.entries(acts)){
 const cost=part(20,2),guarded=part(3,2,2**9)
 for(let g=0;g<60;g++,games++){
  const site=g%12,lone=[card(100,[part(1,1)]),listeners[0],card(3,[guarded,cost]),card(9,[rule]),listeners[1],...gauges]
  const plain=lone.map(c=>c.k===9?card(9,[]):c)
  let a=open(lone,site),b=open(plain,site)
  assert(a.length&&b.length,act+' could not open floor '+site)
  for(let n=0;n<7;n++){
   const x=flat(a),y=flat(b)
   for(const name of Object.keys(x))if(differ(x[name],y[name]))seen(act,name)
   if(!n||!g%3){
    const [p,q]=[a,b].map(words=>{const s=story(words);return s&&{points:s.points,parts:s.parts.filter(r=>r.by===2)}})
    if(p&&differ(p,q))seen(act,'other')
   }
   const pick=roll(6),dies=[roll(65536),roll(65536),roll(4)?255:roll(256)]
   const go=words=>{
    const r=read(words),s=report(words)
    if(r.play.phase>2)return words
    if(s.veiled){words=move('look',words,{a:dies[0]});if(read(words).play.fate)seen(act,'fate')}
    const pushes=s.nudges.findIndex(k=>k.open)
    if(r.play.phase||pushes>=0&&dies[1]%3===0)return move('nudge',words,{a:pushes%2,b:1+(pushes>>1)})
    for(const suit of [pick,pick%3,(pick+1)%3]){const next=move('spin',words,{a:dies[0],b:dies[1],die:dies[2],pick:suit});if(next.length)return next}
    return []
   }
   a=go(a);b=go(b)
   assert(a.length&&b.length,act+' has no move')
  }
 }
 // What other relics become beside this one
 const lone=[card(100,[part(1,1)]),card(3,[guarded,cost]),card(9,[rule])],spun=[]
 for(const build of [lone,[lone[0],lone[1],card(9,[])]])for(let wedge=0;wedge<16;wedge++)spun.push(ask(orders.guess,wedge,0,255,0,open(build,3)))
 for(let i=0;i<16;i++){
  const rows=[spun[i],spun[i+16]].map(words=>{const out=[];for(let j=16;j<words.length;j+=3)out.push(words.slice(j,j+3).join());return out})
  const mine=(list,by)=>list.filter(r=>r.startsWith(by+','))
  if(rule.does===55&&mine(rows[0],2).length)seen(act,'copied')
  if(rule.does===56&&mine(rows[0],1).some(r=>r.startsWith('1,20'))<mine(rows[1],1).some(r=>r.startsWith('1,20')))seen(act,'blessed')
  if(rule.does===57&&mine(rows[0],1).length>mine(rows[1],1).length)seen(act,'loosened')
  if(rule.does===72&&!mine(rows[0],1).length&&mine(rows[1],1).length)seen(act,'muted')
 }
 // Packs, for the effects that only show there
 if([47,48,49,50,51,69,70].includes(rule.does))for(let seed=0;seed<40;seed++){
  const [p,q]=[lone,[lone[0],lone[1],card(9,[])]].map(build=>{const r=read(open(build,1));r.seed=seed;r.entry.old=1;return readCards(ask(orders.pack,1431386,1655487,0,0,write(r)))})
  if(p.length!==q.length)seen(act,'offered')
  if(differ(p.map(c=>c.rank),q.map(c=>c.rank)))seen(act,'ranks')
 }
}
const missing=[]
for(const [act,[,names]] of Object.entries(acts))for(const name of names)if(!changed.get(name)?.has(act))missing.push(act+' does not change '+name)
assert.deepEqual(missing,[],'effects that do nothing where they should')
const aimed=new Set(Object.values(acts).flatMap(([,names])=>names))
const all=[...fields.moment.map(k=>'now.'+k),...fields.play,...fields.entry.map(k=>'entry.'+k),...fields.tail,...Object.keys(report(open([card(100,[])],0)))]
const open_=all.filter(name=>!aimed.has(name)&&!(name in beyond))
assert.deepEqual(open_,[],'values that no effect is there to change')
for(const name in beyond)assert(!aimed.has(name),name+' is said to be out of reach')
console.log('[reach] effects='+Object.keys(acts).length+' values='+all.length+' changed='+aimed.size+' beyond='+Object.keys(beyond).length+' games='+games)
