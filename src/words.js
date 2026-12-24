// Each fact as a subject with its number, and as a tail behind another subject
const facts=[
 ['Every spin',1,''],['Matches',2,'that match'],['Misses',2,'that miss'],['Gold',1,'on gold'],
 ['Hearts',2,'on hearts'],['Diamonds',2,'on diamonds'],['Spades',2,'on spades'],
 ['Numbers up to 50',2,'on 50 or less'],['75s',2,'on a 75'],['Numbers from 100 up',2,'on 100 or more'],
 ['Switching suits',1,'after a suit switch'],['Keeping your suit',1,'with the same pick again'],
 ['Your first spin',1,'on your first spin'],['Your last spin',1,'on your last spin'],['Your last two spins',2,'on your last two spins'],
 ['Every second spin',1,'on every second spin'],['Every third spin',1,'on every third spin'],
 ['Nudged spins',2,'after a nudge'],['Matches in a row',2,'in a row'],['Repeated suits',2,'when the suit repeats'],
 ['Suits new to this floor',2,'when the suit is new'],['Gold and its neighbors',2,'on or beside gold'],
 ['Spins above the target',2,'above the target'],['Wedges beside a skull',2,'beside a skull'],
 ['Spins with no nudges left',2,'with no nudges left'],['Spins below half the target',2,'below half the target'],
 ['Wedges facing a higher number',2,'facing a higher number'],['Spins right after a miss',2,'right after a miss'],
 ['Marked wedges',2,'on a marked wedge'],null,['The lone 25',1,'on the 25'],
 ['Wedges within 3 of gold',2,'within 3 of gold'],['Every fourth spin',1,'on every fourth spin'],
 ['Spins below the target',2,'below the target'],['Spins while your chips end in 00',2,'while your chips end in 00'],
 ['Spins before your second match',2,'before your second match'],['Completing all three suits',1,'when all three suits are in'],
 ['A skull that spares you',1,''],['Double spins',2,'on a double spin'],['A lone spin',1,'on a lone spin'],['50s',2,'on a 50'],
 ['Spins after the first',2,'after the first spin'],['The suit after your pick',1,'on the suit after your pick'],['Nudges off a skull',2,'when nudged off a skull']
]
// Which of two facts reads best as the subject
const order=[37,30,40,8,4,5,6,3,28,36,43,18,1,2,42,12,13,14,15,16,32,21,31,7,9,17,19,20,23,26,10,11,27,24,25,34,35,22,33,41,38,39,0]
const per={
 1:'per earlier spin',2:'per match so far',3:'per spin left',6:'per nudge you hold',7:'per skull on the wheel',
 8:'per suit seen this floor',9:'per step from gold',10:'per relic you own',11:'per quarter of the target you have',
 13:'per match so far, up to 3',16:'per cost you carry',17:'per floor cleared',18:'per reroll you hold',
 20:'per 100 chips you beat the last target by, up to 40',21:'per nudge saved from the last floor',22:'per spin saved from the last floor',
 23:'per gold hit this run, up to 40',24:'per skull escaped this run',25:'per nudge used this run, up to 40',26:'per match this run, up to 40'
}
const source={4:'the opposite number',5:'both neighbors',12:'their own number',14:'the higher neighbor'}
const suits=['gold','hearts','diamonds','spades'],loads=['','a chest','a cannon','a cutlass']
const fmt=new Intl.NumberFormat('en-US').format
const bits=needs=>facts.map((_,i)=>i).filter(i=>Math.floor(needs/2**i)%2)
const half=n=>n%2?(n>1?Math.floor(n/2):'')+'½':String(n/2)
const plural=(n,word)=>n+' '+word+(n===1?'':'s')

function subject(needs){
 const ids=bits(needs).sort((a,b)=>order.indexOf(a)-order.indexOf(b))
 const [name,number]=facts[ids[0]]
 return {text:[name,...ids.slice(1).filter(Boolean).map(i=>facts[i][2])].join(' '),plural:number===2}
}
const OPENS=2**29
const opening={
 4:n=>'Every floor starts with '+fmt(n*25)+' chips',5:()=>'One more nudge on every floor',6:()=>'One more spin on every floor',
 19:()=>'One more reroll on every floor',24:()=>'One nudge less on every floor',25:()=>'One spin less on every floor',
 32:n=>'Targets are '+n+'% lower',33:()=>'One skull less on every floor',34:()=>'One skull per floor only costs the spin',
 35:()=>'No extra skulls once you meet the target',36:()=>'Your last nudges turn into spins',37:()=>'Nudges can go two wedges',
 38:()=>'Nudged spins also keep their first payout',39:()=>'Your first spin lands twice and the better one counts',
 40:n=>'Wedges with a skull count as '+n*25+' for other wedges',
 47:()=>'Packs guarantee one rarity higher',48:()=>'Better packs come at 20% fewer chips',49:()=>'Packs hold one more card',
 50:()=>'Take two cards from the next pack',51:()=>'Epics and Legendaries come up twice as often',52:()=>'Hidden bonuses come twice as often',
 53:()=>'Hidden bonuses are always spins',54:()=>'A lost floor starts over, once per run',
 55:()=>'Also has the gains of the pick before it',56:()=>'The pick before it loses its cost',57:()=>'The pick before it works on every spin',
 64:n=>'Targets are '+n+'% higher',65:()=>'One more skull on every floor',66:()=>'Every turn of the wheel uses two spins',
 67:()=>'You can’t pick the same suit twice in a row',69:()=>'Packs hold one card less',70:()=>'No more Legendaries in packs',
 71:()=>'One reroll less on every floor',72:()=>'The pick before it stops working',
 80:n=>'All numbers move '+plural(n,'wedge')+' on, suits stay',81:()=>'Low numbers turn high and high ones low',
 82:n=>'Skulls move '+plural(n,'wedge')+' with every spin'
}
const told=new Set([...Array.from({length:30},(_,i)=>i+1),41,42,43,44,45,46,68])
// Whether there are words for an effect at all
export const legible=({needs,counts,does})=>needs===OPENS?does in opening:told.has(does)&&bits(needs).length>0&&bits(needs).every(i=>facts[i])&&(does===28?counts===15:!counts||counts in per||counts in source)
export function line({needs,counts,does,size}){
 if(opening[does]&&needs===OPENS)return opening[does](size)
 const s=subject(needs),v=(one,many)=>s.plural?many:one
 if(does===46)return s.text[0]==='E'?'You see where '+s.text.toLowerCase()+' stops before you pick':s.text+': you see where the wheel stops before you pick'
 const many=counts?' '+per[counts]:'',copy=source[counts],times=size>1?size+'× ':''
 const chips=fmt(size*25)
 const what={
  1:()=>copy?v('adds ','add ')+times+copy:v('pays ','pay ')+chips+' more'+many,
  2:()=>v('adds ','add ')+half(size)+' to the multiplier'+many,
  3:()=>counts?v('pays ','pay ')+(['','once','twice'][size]??size+' times')+' more'+many:v('pays','pay')+' ×'+(size+1),
  4:()=>copy?v('gives ','give ')+times+copy+' as bonus chips':v('gives ','give ')+chips+' bonus chips'+many,
  5:()=>v('gives','give')+' a nudge',6:()=>v('gives','give')+' a spin',
  7:()=>v('raises','raise')+' every number by '+chips+' for this floor',
  8:()=>v('makes','make')+' your next match pay ×'+(size+1),
  9:()=>v('counts','count')+' as an extra match',
  10:()=>v('puts','put')+' all skulls to sleep for one spin',
  11:()=>v('counts','count')+' as a match if that pays more',
  12:()=>v('moves','move')+' '+plural(size,'wedge')+' on if that pays more',
  13:()=>v('adds','add')+' '+size*10+'% to this floor’s chips',
  14:()=>v('pays','pay')+' at least '+chips,
  15:()=>v('rounds its payout','round their payout')+' up to the next '+fmt(size*50),
  16:()=>'also '+v('pays','pay')+' the wedge '+(size>8?16-size+' back':size+' further on'),
  17:()=>v('makes','make')+' every suit count as new again',
  18:()=>v('counts','count')+' twice toward every 2nd, 3rd and 4th spin',
  19:()=>v('gives','give')+' a reroll',
  20:()=>copy?v('loses ','lose ')+times+copy:v('pays ','pay ')+chips+' less'+many,
  21:()=>v('pays','pay')+' half',
  22:()=>v('costs ','cost ')+(copy?times+copy+' in chips':chips+' chips'+many),
  23:()=>v('costs','cost')+' '+size*10+'% of this floor’s chips',
  24:()=>v('costs','cost')+' a nudge',25:()=>v('costs','cost')+' one more spin',26:()=>v('resets','reset')+' your match count',
  27:()=>v('wakes','wake')+' one more skull for the next spin',
  28:()=>v('pays','pay')+' at most '+size*5+'% of the target',
  29:()=>v('doesn’t','don’t')+' count as a match',
  30:()=>v('lowers','lower')+' every number by '+chips+' for this floor',
  41:()=>'also '+v('counts','count')+' as '+suits[size-3],
  42:()=>v('is','are')+' worth at least '+chips,
  43:()=>v('carries ','carry ')+loads[size],
  44:()=>v('comes','come')+' up twice as often',
  45:()=>'never '+v('comes','come')+' up',
  68:()=>v('is','are')+' worth at most '+chips
 }[does]()
 return s.text+' '+what
}
export const kind=does=>does>=80?0:does>=20&&does<32||does>=64?-1:1
// A playstyle acts on the first relic where a relic acts on the pick before it
const firsts={55:'Also has the gains of your first relic',56:'Your first relic loses its cost',57:'Your first relic works on every spin',72:'Your first relic stops working'}
export const lines=(parts,style)=>parts.map(p=>({sign:kind(p.does),text:style&&firsts[p.does]||line(p)}))

const nouns=('Deck Medal Gem Key Cocktail Star Bell Chip Crown Flame Heart Sapphire Spade Seven Die Ticket Bolt Rocket Planet Storm Watch Bullseye Rainbow Heartbreak '+
 'Cherries Horseshoe Clover Hourglass Moon Top Magnet Scarab Potion Drum Eye Eclipse Doubloon Chest Cannon Compass Helm Pearl Cutlass Anchor Rum '+
 'Hat Champagne Ingot Microphone Limousine Chandelier Briefcase Roulette Trophy Spyglass Map Lantern Barrel Hook Galleon Parrot Flag Lifebuoy '+
 'Trident Conch Starfish Tentacle Lighthouse Coral Bottle Shark Whale').split(' ')
const moods=('Steady Perfect Crooked Golden Crimson Frosted Midnight Humble Lucky Towering Restless Loyal Early Final Twilight Twin Triple Tilted Blazing Echoing Pristine Royal '+
 'Greedy Haunted Reckless Desperate Jealous Vengeful Plundered Open Lonely Gilded Fourfold Hungry Polished Eager Rainbow Spared Heavy Lone Fifty Second Sly Fearless').split(' ')
const deeds={4:'Rich',5:'Nimble',6:'Endless',19:'Fickle',32:'Merciful',33:'Peaceful',34:'Blessed',35:'Safe',36:'Trading',37:'Long',38:'Stubborn',39:'Double',40:'Grave',
 47:'Fortunate',48:'Tempting',49:'Generous',50:'Grasping',51:'Noble',52:'Curious',53:'Tireless',54:'Undying',55:'Copied',56:'Forgiving',57:'Loose'}
const manners=[,'Grinder','Overdrive','Burnout','Hustle','Drifter','Marathon','Snowball','Slingshot','Fever','Lullaby','Impostor','Leapfrog','Banker','Safety Net','Rounder',
 'Double Dip','Fresh Start','Syncopator','Second Chance',,,,,,,,,,,,,'Shortcut','Calm Waters','Daredevil','Safe Harbor','Trader','Long Arm','Both Ways','Second Look','Grave Robber',
 'Painter','Counterfeiter','Smuggler','Loaded Wheel','Blacklist','Fortune Teller','High Roller','Bargain','Collector','Hoarder','Aristocrat','Explorer','Long Haul','Nine Lives','Copycat','Clean Slate','Free Spirit']
const mood=({needs,does})=>needs===OPENS?deeds[does]:moods[bits(needs).sort((a,b)=>order.indexOf(a)-order.indexOf(b))[0]]
// The effect gives the first word and the model the second, a playstyle is named after what it does
export function title({k,face,parts}){
 const [first]=parts
 if(k<100)return mood(first)+' '+(nouns[face]===mood(first)?'Arch':nouns[face])
 return first.needs===OPENS?manners[first.does]:mood(first)+' '+manners[first.does]
}
const picks=['Heart','Diamond','Spade'],timing=[12,13,14,15,16,32,41],MISSED=27
// What a card does to the one it acts on, as told of either, with its mark
const grips={55:['Its gains count twice','Copies this card’s gains','×2','gains'],56:['Loses its cost','Takes away this card’s cost','No','cost'],
 57:['Works on every spin','Makes this card work on every spin','Every','spin'],72:['Stops working','Keeps this card from working','Off','']}
// Relics act on the pick before them and playstyles on the first relic
const acting=(card,from,on)=>on===from-1||!from&&on===1?card.parts.find(p=>grips[p.does])?.does??0:0
// The act that the card at one place does to the other, below zero if the owned one does it
export const grip=(i,at,owned,card)=>acting(card,at,i)||0-acting(owned,i,at)
// What changes the floor itself, what waits for a later spin and what never touches a payout
const shapes=[29,40,41,42,43,44,45,66,67,68,80,81,82],lasting=[7,8,9,10,17,18,27,30],aside=[5,6,19,24,25,26]
const signed=(n,plus='')=>(n<0?'−':plus)+fmt(Math.abs(n))
// Whether a line can't have counted at a landing, as far as the landing shows
const idle=(p,t)=>[[1,!t.hit],[2,t.hit],[12,t.turn],[17,!t.nudged]].some(([fact,off])=>off&&bits(p.needs).includes(fact))
// The line of an owned relic that has to do with a landing. What paid there comes first
function telling(t,i,{k,parts}){
 const later=p=>t.before&&lasting.includes(p.does)
 const paid=p=>t.parts.some(e=>e.by===i&&e.does===p.does)&&!lasting.includes(p.does)&&!aside.includes(p.does)
 const worth=p=>(paid(p)?4:shapes.includes(p.does)||later(p)?2:0)+(kind(p.does)===Math.sign(t.all[0]-t.all[1]))-(idle(p,t)&&!later(p)?8:0)
 return lines(parts,k>99)[parts.reduce((best,p,n)=>worth(p)>worth(parts[best])?n:best,0)].text
}
function where(t,i,owned,card){
 const rules=[...owned.parts,...card.parts],asks=(facts,of=rules)=>of.some(p=>bits(p.needs).some(f=>facts.includes(f)))
 const ran=(c,mine)=>c.parts.filter(p=>t.parts.some(e=>(e.by===i)===mine&&e.does===p.does))
 const spin=asks([13],[...ran(owned,true),...ran(card,false)])?', last spin':asks(timing)||rules.some(p=>[1,3].includes(p.counts))?', spin '+(t.turn+1):''
 const ahead=t.before||(t.turn&&asks([MISSED])?2:0)
 const timingLabel=spin?spin[2].toUpperCase()+spin.slice(3)+' · ':''
 const match='Pick '+picks[t.pick].toLowerCase()+'s · '+(t.hit?'match':'miss')
 const example=timingLabel+match+' on '+fmt(t.face)+(t.nudged?' after a nudge':'')+['',', after a match',', after a miss'][ahead]
 const when=(t.hit?picks[t.pick]:'Miss')+' on '+fmt(t.face)+(t.nudged?', nudged':'')+spin+['',', after a match',', after a miss'][ahead]
 return {when,example}
}
const nudgy=p=>bits(p.needs).includes(17)||[6,25].includes(p.counts)||[36,37,38].includes(p.does)
// A landing says nothing about the number of nudges, which matters to a card that needs them
function nudges(owned,card){
 for(const [does,value,use,used] of [[5,1,'One more nudge to use it with','This card can use it'],[24,-1,'One nudge less to use it with','This card needs nudges']]){
  const gives=p=>p.does===does,most=own=>({way:value>0?'gain':'cost',value,sum:'',big:signed(value,'+'),small:'nudge',effect:lines(owned.parts,owned.k>99)[owned.parts.findIndex(own)].text})
  if(card.parts.some(gives)&&owned.parts.some(nudgy))return {...most(nudgy),when:use}
  if(owned.parts.some(gives)&&card.parts.some(nudgy))return {...most(gives),when:used}
 }
 return null
}
// What a card and an owned relic do for each other, or nothing if it is hardly more
// than the card does alone
export function pairing({i,up,down},owned,card,held=0){
 const [good,bad]=[up,down].map(t=>t&&t.gap*4>=Math.abs(t.after[0]-t.after[1])?t:null),t=(good?.gap??0)>=(bad?.gap??0)?good??bad:bad
 const act=grips[Math.abs(held)],told=act?.[held>0?0:1]
 if(t){
  const [paid,spared]=t.all.map(n=>n-t.bank),value=paid-spared
  return {way:value>0?'gain':'cost',value,effect:told??telling(t,i,owned),...where(t,i,owned,card),landing:t,without:signed(spared),withCard:signed(paid),sum:signed(paid)+' instead of '+signed(spared),big:signed(value,'+'),small:'chips'}
 }
 if(act){const off=Math.abs(held)===72;return {way:off?'cost':'gain',value:off?-1:1,effect:told,when:'',sum:'',big:act[2],small:act[3]}}
 return nudges(owned,card)
}
// A chance in millionths as a player reads it, and the change that a card brings
export function percent(n){
 const share=Math.abs(n)/1e4
 return n===1e6?'100%':share>=99.5?'99%':share>=10?Math.round(share)+'%':share>=.95?share.toFixed(1).replace('.0','')+'%':share>=.05?share.toFixed(1)+'%':n?'<0.1%':'0%'
}
export const change=n=>Math.abs(n)<500?'0%':(n<0?'−':'+')+percent(n)
