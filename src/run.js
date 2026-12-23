import {atSea,chartOf,charts,crossing,finalFloor,seaPack,treasures,plunder} from './blacktide.js'
export const suits=['Hearts','Diamonds','Spades']
const oldGoals=[500,925,1350,1775,2300,3000]
export const goals=[500,950,1400,1875,2425,3250]
export const targetFor=(s,i=s.floor)=>atSea(s)?charts[i].goal:(s.classic?[500,775,1050,1400,1850,2400]:s.rules===2?goals:oldGoals)[i]
export const styles=[
 {name:'Overdrive',art:'On Fire',tone:'#ff6422',desc:'Build heat with each match. Each adds 1× to the next match multiplier, up to three stacks.'},
 {name:'Prism',art:'Blue Ice',tone:'#03ceff',desc:'Land all three suits in any order for 22% of the floor target. Gold fills a missing suit. Repeat for another set.'},
 {name:'Burnout',art:'Sky High',tone:'#ff2766',desc:'Spend two spins at once for 2×. A lone spin pays 1.25×. You can still nudge after landing.'},
 {name:'Mirror',art:'Wild Card',tone:'#ab65ff',desc:'Switch your picked suit and match it to collect the opposite wedge’s face value plus 100 chips.'}
]
export function cost(s){return s.style===2?Math.min(s.left,2):1}
export function readyStyle(s){return s.phase==='ready'&&!s.prev}
export function setStyle(s,j){
 if(!readyStyle(s)||!Number.isInteger(j)||!styles[j])throw Error('Style locked')
 s.style=j
}
export const nums=[500,50,100,75,125,25,100,75,150,50,100,75,125,50,75,100]
export const symbol=i=>i===0?3:(i-1)%3
export const wrap=i=>(i+16)%16
export const gifts=[
 ['wild','Wild Card','All suits pay at least 1.5×. Matches keep their full bonus.','cards'],
 ['extra','Encore','Get one extra spin on every floor.','coin'],
 ['double','High Roller','Every matching suit pays 3× instead of 2×.','gem'],
 ['key','Skeleton Key','Get a second nudge on each floor.','key'],
 ['small','Bottoms Up','Numbers of 50 or less gain 100 before multipliers.','glass'],
 ['echo','Opening Act','The first spin of each floor pays twice.','star'],
 ['end','Final Call','Your last spin on each floor pays triple.','bell'],
 ['house','House Edge','Each spin scores 25 extra before multipliers.','chip'],
 ['hunt','Crown Jewel','Gold and its two neighbors pay triple.','crown'],
 ['hot','On Fire','Each match after the first in a streak pays another 2×.','fire'],
 ['velvet','Red Carpet','Add 100 to every heart before multipliers.','heart'],
 ['blue','Blue Ice','Diamonds always pay double on top of any boost.','diamond'],
 ['purple','Night Shift','Spades score 150 extra after multipliers.','spade'],
 ['seven','Lucky Seven','All 75s pay triple.','seven'],
 ['slide','Loaded Dice','Every nudged spin pays double.','dice'],
 ['vip','VIP Pass','Start each floor with 150 chips.','ticket'],
 ['change','Quick Change','Switch suits between spins to earn 60 extra chips.','bolt'],
 ['rise','Sky High','Numbers of 100 or more add 75 before multipliers.','rocket'],
 ['gravity','Gravity Well','Land on 25 or 50 to add both neighbors to the base payout.','rocket'],
 ['storm','Storm Cell','Each match adds 60 per earlier match this floor.','bolt'],
 ['replay','Déjà Vu','Repeat the last symbol to triple your payout.','cards'],
 ['twin','Crossfire','Every second spin adds the opposite number to the base.','dice'],
 ['rainbow','Color Rush','Each new suit per floor adds 100 chips. Gold counts too.','gem'],
 ['switch','Aftershock','A suit match after changing your pick pays another 2×.','fire'],
 ['cherry','Cherry Bomb','Hearts and diamonds add 60 chips each after multipliers.','cherry'],
 ['loop','Lucky Loop','Gold and the three wedges on each side add 65 to the base.','shoe'],
 ['clover','Four Leaf','Every fourth spin pays 4×. Nudges keep the spin number.','clover'],
 ['sand','Borrowed Time','With 1 or 2 spins left, add 125 before multipliers.','sand'],
 ['moon','Moonshot','Landing on 25 pays 12×. Landing on 50 pays 2×.','moon'],
 ['top','Top Spin','Keep your suit pick to add 55 before multipliers.','top'],
 ['magnet','Polar Pull','On a match, add the higher neighbor to the base payout.','magnet'],
 ['scarab','Sun Scarab','Gold pays 3×. Other numbers of 100 or more pay 2×.','scarab'],
 ['elixir','Double Dose','Your first two suit matches on each floor pay another 2×.','potion'],
 ['drum','Drum Roll','Add 25 to the base per earlier spin this floor.','drum'],
 ['oracle','Oracle','Two misses in a row triple the second. Gold is a miss.','eye'],
 ['eclipse','Eclipse','Spades pay 2×. After the goal, all spins pay 3× instead.','sun']
]
export const tiers=['Common','Rare','Epic','Legendary']
const grade=new Map([
 'house vip change hot seven purple rise replay storm cherry loop top',
 'wild key echo end hunt velvet rainbow twin switch clover drum',
 'extra double small blue gravity slide sand magnet elixir',
 'moon scarab oracle eclipse'
].flatMap((ids,grade)=>ids.split(' ').map(id=>[id,grade])))
export const collection=[...gifts,...treasures]
for(const [i,[id]] of treasures.entries())grade.set(id,[0,1,2,1,2,3,2,0,3][i])
export const rarity=id=>grade.get(id)
export const secured=s=>s.phase==='ready'&&s.left>0&&s.bank>=targetFor(s)
export const threshold=(s,rank)=>Math.ceil(targetFor(s)*(s.rules===2?[1,1.65,2.25]:[1,1.5,2])[rank])
export const guarantee=s=>s.bank>=threshold(s,2)?2:s.bank>=threshold(s,1)?1:0
// Each row starts with this floor's live hazards. Overtime adds further
// spaces. Keep gold, the current result and both exits from every skull clear.
const marks=[[13,5,10,3],[6,12,4,9],[2,7,11,14],[5,12,2,9,14],[7,14,4,10,2],[3,10,6,13,8]]
export function skulls(s){
 if(s.rules!==2)return []
 const chart=chartOf(s),slots=chart?.reefs??marks[s.floor],n=chart?.n??(s.floor>=4?2:1)
 const live=slots.slice(0,n)
 if(s.bank>=targetFor(s)){
  const at=s.prev?.skull?s.prev.before.idx:s.idx
  for(let j=n;j<slots.length&&live.length<n+(chart||s.floor>=3?2:1);j++)if(slots[j]!==at)live.push(slots[j])
 }
 return live
}
export const skullAt=(s,i)=>skulls(s).includes(i)
export const threatened=s=>s.phase==='escape'||s.phase==='chance'
function trapResult(s,i){
 return {points:0,hit:false,i,n:0,details:[],steps:[],boost:s.boost,nudged:false,base:0,mult:1,bonus:0,mask:s.mask,flash:'',link:'',cost:cost(s),skull:true}
}
export function cashOut(s){
 if(!secured(s))throw Error('Floor not secured')
 complete(s)
}
function complete(s){
 s.phase=finalFloor(s)?'won':crossing(s)?'passage':'clear'
 if(s.phase==='won')s.wins++
}
export const gift=id=>collection.find(x=>x[0]===id)
export function newRun(best=0,wins=0){
 return {stage:1,rules:2,style:0,heat:0,mask:0,seen:0,landed:-1,turn:0,floor:0,bank:0,total:0,boost:0,last:-1,rel:[],reroll:1,wins,best,idx:0,left:5,nudges:1,prev:null,hit:false,phase:'ready',choices:[],spins:0}
}
const extraSpin=s=>s.windfall?.kind==='spin'&&s.turn>=s.windfall.turn
export const turnCount=s=>5+Number(s.rel.includes('extra'))+Number(extraSpin(s))
// Roll independently of the wedge. Record the original turn so swapping the
// result preserves a free spin without applying the reward a second time.
function windfall(s,die){
 if(s.windfall||!Number.isInteger(die)||die<0||die>=32)return
 const kind=!s.left?'spin':die<18?'nudge':die<26?'spin':s.floor<5?'reroll':'nudge'
 s.windfall={kind,turn:s.turn}
 if(kind==='nudge')s.nudges++
 if(kind==='reroll')s.reroll++
}
const refund=s=>Number(extraSpin(s)&&s.windfall.turn===s.turn)
export const boostMult=s=>(s.rel.includes('double')?3:2)+(s.style===0?Math.min(s.heat,3):0)
export const faces=s=>chartOf(s)?.values??nums
export const opposite=(i,s={})=>faces(s)[wrap(i+8)]
export function styleStatus(s){
 if(s.style===0)return 'Heat '+Math.min(3,s.heat)+'/3 · '+boostMult(s)+'× match'
 if(s.style===1)return ['♥','♦','♠'].map((q,i)=>s.mask&(1<<i)?q:'○').join(' ')+' · +'+Math.round(targetFor(s)*.22)
 if(s.style===2)return s.left>1?'2 spins · 2×':'Final spin · 1.25×'
 return s.last<0?'Switch & match':s.last===s.boost?'Switch to arm':'Armed · match!'
}
export const fusions=[
 ['slide','key','Skeleton Crew','Nudges add 100 chips.'],
 ['rise','gravity','Black Hole','Every spin adds 55 to its base.'],
 ['double','hot','Supernova','Every match adds 150 chips.'],
 ['echo','end','Showtime','First and last spins add another 1.5×.'],
 ['change','switch','Arc Flash','Each switch adds 100 chips.'],
 ['blue','rainbow','Aurora','Every diamond adds another 1.5×.']
]
export const combos=(s,id)=>fusions.filter(([a,b])=>id?(a===id&&s.rel.includes(b))||(b===id&&s.rel.includes(a)):s.rel.includes(a)&&s.rel.includes(b))
export function evaluate(s,i,nudged=false){
 const h=key=>s.rel.includes(key),p=symbol(i),values=faces(s),n=values[i],hit=p===s.boost
 const face=j=>skullAt(s,wrap(j))?0:values[wrap(j)]
 let base=n, mult=1, bonus=0
 const details=[],steps=[]
 const costNow=cost(s),changed=s.last!==-1&&s.last!==s.boost
 let mask=s.mask,flash='',link=''
 function extra(k,a,id){bonus+=a;steps.push({op:'extra',amount:a,id});details.push(k+' +'+a)}
 if(atSea(s))plunder(s,i,{hit,changed,nudged,last:s.left===costNow,face,p,add,mul,extra})
 if(s.style===1){
  mask|=p===3?([1,2,4].find(bit=>!(bit&mask))||0):(1<<p)
  if(mask===7){extra('Prism',Math.round(targetFor(s)*.22),'prism');flash='Prism burst';mask=0}
 }
 if(s.style===2){mul('Burnout',costNow===2?2:1.25,'burnout');if(hit)flash='Burnout'}
 if(s.style===3&&hit&&changed){extra('Mirror',100+face(i+8),'mirror');flash='Mirror hit'}
 if(s.style===0&&hit&&s.heat>0)flash='Overdrive'
 if(h('cherry')&&p<2)extra('Cherry',60,'cherry')
 if(h('loop')&&(i<=3||i>=13))add('Loop',65,'loop')
 if(h('clover')&&(s.turn+1)%4===0)mul('Clover',4,'clover')
 if(h('sand')&&s.left<=2) add('Time',125,'sand')
 if(h('moon')&&n<=50)mul('Moonshot',n===25?12:2,'moon')
 if(h('top')&&s.last===s.boost)add('Top',55,'top')
 if(h('magnet')&&hit)add('Pull',Math.max(face(i-1),face(i+1)),'magnet')
 if(h('scarab')&&n>=100)mul('Scarab',p===3?3:2,'scarab')
 if(h('elixir')&&hit&&s.heat<2)mul('Dose',2,'elixir')
 if(h('drum')&&s.turn)add('Drum',25*s.turn,'drum')
 if(h('oracle')&&s.turn&&!hit&&!s.hit)mul('Oracle',3,'oracle')
 if(h('eclipse')&&(s.bank>=targetFor(s)||p===2))mul('Eclipse',s.bank>=targetFor(s)?3:2,'eclipse')
 if(h('gravity')&&n<=50)add('Gravity',face(i-1)+face(i+1),'gravity')
 if(h('storm')&&hit&&s.heat>0)extra('Storm',s.heat*60,'storm')
 if(h('replay')&&p===s.landed)mul('Replay',3,'replay')
 if(h('twin')&&s.turn%2===1&&face(i+8))add('Crossfire',face(i+8),'twin')
 if(h('rainbow')&&!(s.seen&(1<<p)))extra('Color',100,'rainbow')
 if(h('switch')&&hit&&changed)mul('Aftershock',2,'switch')
 function add(k,a,id){if(!a)return;base+=a;steps.push({op:'add',amount:a,id});details.push(k+' +'+a)}
 function mul(k,a,id){mult*=a;steps.push({op:'mul',amount:a,id});details.push(k+' ×'+a)}
 if(h('house'))add('House',25,'house')
 if(h('small')&&n<=50)add('Low',100,'small')
 if(h('rise')&&n>=100)add('High',75,'rise')
 if(h('velvet')&&p===0)add('Heart',100,'velvet')
 if(hit)mul('Match',boostMult(s),h('double')?'double':'match')
 else if(h('wild')&&p!==3)mul('Wild',1.5,'wild')
 if(h('echo')&&s.left===turnCount(s))mul('Opener',2,'echo')
 if(h('end')&&s.left===costNow)mul('Last',3,'end')
 if(h('hunt')&&(i<=1||i===15))mul('Crown',3,'hunt')
 if(h('hot')&&s.hit&&hit)mul('Streak',2,'hot')
 if(h('blue')&&p===1)mul('Ice',2,'blue')
 if(h('seven')&&n===75)mul('Lucky',3,'seven')
 if(h('slide')&&nudged)mul('Nudge',2,'slide')
 if(h('purple')&&p===2)extra('Spade',150,'purple')
 if(h('change')&&changed)extra('Switch',60,'change')
 for(const [pair,[a,b,name]] of fusions.entries()){
  if(!(h(a)&&h(b)))continue
  if(a==='slide'&&nudged)extra(name,100,'pair'+pair)
  else if(a==='rise')add(name,55,'pair'+pair)
  else if(a==='double'&&hit)extra(name,150,'pair'+pair)
  else if(a==='echo'&&(!s.turn||s.left===costNow))mul(name,1.5,'pair'+pair)
  else if(a==='change'&&changed)extra(name,100,'pair'+pair)
  else if(a==='blue'&&p===1)mul(name,1.5,'pair'+pair)
  else continue
  link=name
 }
 return {points:Math.round(base*mult)+bonus,hit,i,n,details,steps,boost:s.boost,nudged,base,mult,bonus,mask,flash,link,cost:costNow}
}
export function earn(s,i,nudge=false,die){
 if(!Number.isInteger(i)||i<0||i>15)throw Error('Bad wedge')
 if(nudge && (!canNudge(s)||![wrap(s.idx+1),wrap(s.idx-1)].includes(i)))throw Error('Invalid nudge')
 if(!nudge && (s.phase!=='ready'||s.left<1))throw Error('Spin unavailable')
 let prior=nudge?s.prev.before:{idx:s.idx,bank:s.bank,left:s.left,boost:s.boost,last:s.last,hit:s.hit,turn:s.turn,heat:s.heat,mask:s.mask,seen:s.seen,landed:s.landed}
 const danger=skullAt(s,i)
 if(nudge&&danger)throw Error('Cannot nudge into a skull')
 const r=danger?trapResult(s,i):evaluate({...s,...prior,prev:null},i,nudge)
 if(nudge&&(!isUseful(s,r.points-s.prev.points,prior.bank+r.points)))throw Error('Invalid swap')
 s.turn=prior.turn+1;s.heat=prior.heat+Number(r.hit);s.mask=r.mask;s.landed=symbol(i);s.seen=prior.seen|(1<<s.landed)
 if(nudge)s.nudges--
 else s.spins++
 s.idx=i;s.left=prior.left-r.cost;s.last=prior.boost;s.hit=r.hit
 s.bank=prior.bank+r.points;s.prev={...r,before:prior}
 if(!nudge&&!danger)windfall(s,die)
 s.left+=refund(s)
 if(danger){
   s.phase='escape'
   if(!canNudge(s)||![-1,1].some(d=>preview(s,d).valid))s.phase='lost'
 }else if(s.bank>=targetFor(s)){
   if(s.left)s.phase='ready'
   else complete(s)
 }else if(!s.left){
   s.phase='chance'
   if(!canNudge(s)||![1,-1].some(d=>preview(s,d).bank>=targetFor(s)))s.phase='lost'
 }else s.phase='ready'
 s.best=Math.max(s.best,s.total+s.bank)
 return r
}
function isUseful(s,delta,bank){return delta>0&&(s.left>0||bank>=targetFor(s))}
export function preview(s,d){
 if(!canNudge(s)||![-1,1].includes(d))throw Error('No nudge')
 const before=s.prev.before
 const i=wrap(s.idx+d),r=skullAt(s,i)?trapResult(s,i):evaluate({...s,...before,prev:null},i,true)
 const bank=before.bank+r.points,delta=r.points-s.prev.points
 return {...r,bank,delta,valid:!r.skull&&isUseful(s,delta,bank)}
}
export const canNudge=s=>!!(s.nudges&&s.prev&&!s.prev.nudged&&(threatened(s)||s.phase==='ready'))
export function draft(s,rng=Math.random){
 if(!['clear','passage','draft'].includes(s.phase)||finalFloor(s))throw Error('Draft unavailable')
 if(s.phase==='draft'){if(!s.reroll)throw Error('No reroll');s.reroll--}
 const available=([id])=>!s.rel.includes(id)&&!s.choices.includes(id)
 const pool=(seaPack(s)?treasures:gifts).filter(available).map(a=>a[0])
 // A late reroll can exhaust the nine treasures. Fill only the missing
 // slots (or guaranteed rarity) from unowned casino relics.
 const minimum=guarantee(s)
 if(seaPack(s)){
  const spare=gifts.filter(available).map(a=>a[0])
  if(!pool.some(id=>rarity(id)>=minimum))pool.push(spare.find(id=>rarity(id)>=minimum))
  while(pool.length<3){
   const id=spare[Math.floor(rng()*spare.length)]
   spare.splice(spare.indexOf(id),1)
   if(!pool.includes(id))pool.push(id)
  }
 }
 s.choices=[]
 const weights=[51,29,15,5],protectedIndex=Math.floor(rng()*3)
 for(let k=0;k<3;k++){
  const min=k===protectedIndex?minimum:0
  const reserve=seaPack(s)&&k<protectedIndex&&pool.filter(id=>rarity(id)>=minimum).length===1
  const options=reserve?pool.filter(id=>rarity(id)<minimum):pool
  const bins=tiers.map((_,grade)=>options.filter(id=>rarity(id)===grade))
  const allowed=weights.map((w,g)=>bins[g].length&&g>=min?w:0)
  let roll=rng()*allowed.reduce((a,b)=>a+b,0)
  const grade=allowed.findIndex(w=>(roll-=w)<0)
  const choices=bins[grade]||options
  const id=choices[Math.floor(rng()*choices.length)]
  s.choices.push(id);pool.splice(pool.indexOf(id),1)
 }
 s.phase='draft'
}
export function pick(s,id){
 if(s.phase!=='draft'||!s.choices.includes(id))throw Error('Unknown relic')
 if(crossing(s)){s.stage=2;s.floor=0;s.idx=0}
 else s.floor++
 s.rel.push(id);s.total+=s.bank;s.bank=s.rel.includes('vip')?150:0
 delete s.windfall
 s.rules=2;delete s.classic;s.turn=0;s.heat=0;s.mask=0;s.seen=0;s.landed=-1;s.prev=null;s.last=-1;s.hit=false;s.left=turnCount(s);s.nudges=1+Number(s.rel.includes('key'));s.choices=[];s.phase='ready'
}
// Settle on a separate copy before animation starts. The durable state never contains a pending bet.
export function resolveSpin(s,i,nudged=false,die){
 const next=structuredClone(s)
 earn(next,i,nudged,die)
 return next
}
export function recover(data){
 const input=data?.state
 if(!input)return newRun()
 const valid=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max
 const baseline=newRun(valid(input.best)?input.best:0,valid(input.wins)?input.wins:0)
 const s={...baseline,...input}
 if(input.rules===undefined&&(input.spins||input.floor||input.prev||s.phase!=='ready'))s.rules=1
 if(![1,2].includes(s.rules)||![1,2].includes(s.stage))return baseline
 if(atSea(s)&&(s.rules!==2||s.classic))return baseline
 if(s.windfall!==undefined){
  const w=s.windfall
  if(!w||!['spin','nudge','reroll'].includes(w.kind)||!valid(w.turn,1,6)||w.turn>s.turn||
    (w.kind==='reroll'&&s.floor===5)||!s.prev||(w.turn===s.turn&&s.prev.skull))return baseline
 }
 const validList=(a,k)=>Array.isArray(a)&&a.length===k&&new Set(a).size===k&&a.every(id=>!!gift(id))
 if(!valid(s.floor,0,5)||!valid(s.style,0,3)||!valid(s.idx,0,15)||!valid(s.boost,0,2)||!valid(s.last,-1,2)
  ||!validList(s.rel,s.floor+(atSea(s)?6:0))||!validList(s.choices,s.phase==='draft'?3:0)||s.choices.some(id=>s.rel.includes(id))
  ||!['ready','chance','escape','passage','draft','clear','won','lost'].includes(s.phase)
  ||s.rel.slice(0,5).some(id=>!gifts.some(g=>g[0]===id))
  ||(!seaPack(s)&&s.choices.some(id=>!gifts.some(g=>g[0]===id)))
  ||(crossing(s)&&s.choices.some(id=>!treasures.some(g=>g[0]===id)))
  ||(s.phase==='passage'&&!crossing(s))||(s.phase==='clear'&&s.floor===5)
  ||(s.phase==='draft'&&finalFloor(s))||(s.phase==='won'&&s.floor!==5)
  ||(atSea(s)&&!treasures.some(([id])=>id===s.rel[5]))
  ||!valid(s.left,0,turnCount(s))||!valid(s.nudges,0,1+Number(s.rel.includes('key'))+Number(s.windfall?.kind==='nudge'))
  ||!valid(s.mask,0,6)||!valid(s.seen,0,15)||!valid(s.landed,-1,3)||!valid(s.heat,0,6+Number(extraSpin(s)))||!valid(s.turn,0,6+Number(extraSpin(s)))
  ||!valid(s.reroll,0,1+(atSea(s)?5:0)+s.floor+Number(s.windfall?.kind==='reroll'))||![s.bank,s.total,s.best,s.wins,s.spins].every(n=>valid(n)))return baseline
 if(input.style===undefined){
  s.classic=!!(s.spins||s.floor);s.turn=turnCount(s)-s.left
  if(s.prev){
   s.landed=symbol(s.idx);s.seen=1<<s.landed
   s.prev.before={turn:Math.max(s.turn-1,0),heat:0,mask:0,seen:0,landed:-1,...s.prev.before}
  }
 }
 if((s.phase==='ready'&&s.left===0)||(s.phase==='chance'&&s.left!==0))return baseline
 if(s.prev){
  const b=s.prev.before
  if(!b||Object.keys(b).some(k=>!['idx','bank','left','boost','last','hit','turn','heat','mask','seen','landed'].includes(k))||!valid(b.bank)||!valid(b.left,1,6)||!valid(b.boost,0,2)||!valid(b.last,-1,2)||!valid(b.heat,0,5+Number(extraSpin(s)))||!valid(b.mask,0,6)
    ||!valid(b.seen,0,15)||!valid(b.landed,-1,3)||!valid(b.turn,0,5+Number(extraSpin(s)))||!valid(s.prev.points)||s.prev.points+b.bank!==s.bank)return baseline
  if(s.prev.base!==undefined||!s.classic){
   if(s.rules===2&&!valid(b.idx,0,15))return baseline
   const before={...s,...b,prev:null}
   const lethal=!s.prev.nudged&&skullAt(before,s.idx)
   if(!!s.prev.skull!==lethal||lethal&&!['escape','lost'].includes(s.phase))return baseline
   const recalc=lethal?trapResult(before,s.idx):evaluate(before,s.idx,s.prev.nudged)
   if(b.left-recalc.cost+refund(s)!==s.left||recalc.points!==s.prev.points||b.turn+1!==s.turn)return baseline
   s.prev={...recalc,before:b}
  }else s.prev={points:s.prev.points,n:faces(s)[s.idx],i:s.idx,nudged:!!s.prev.nudged,before:b,boost:b.boost,hit:!!s.prev.hit,details:[]}
 }
 // A v1.3 victory already credited the profile. Continue from that safe
 // harbor exactly once, preserving both the historical win and the build.
 if(s.phase==='won'&&!atSea(s)){
  if(input.stage!==undefined||s.bank<targetFor(s))return baseline
  s.phase='passage'
 }
 if(s.phase==='escape'&&!s.prev?.skull)return baseline
 if(threatened(s)&&(!canNudge(s)||![-1,1].some(d=>preview(s,d).valid)))s.phase='lost'
 return s
}
