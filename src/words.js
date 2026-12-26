import {ask} from './engine.js'
import {glyphOf} from './glyphs.js'
import {orders} from './wire.js'
// An effect is told twice: a few words that sum it up, and a sentence that explains it.
// The proved rules say which facts it names and which number it prints, here are the words
const facts=[
 // at the start of a sentence, behind another fact, and as wedges of the wheel
 ['on every spin'],['when you match'],['when you miss'],['when you land on gold','on gold','gold wedges'],
 ['when you land on hearts','on hearts','heart wedges'],['when you land on diamonds','on diamonds','diamond wedges'],['when you land on spades','on spades','spade wedges'],
 ['when you land on a number up to 50','with a number up to 50','wedges with a number up to 50'],['when you land on the number 75','with the number 75','wedges with the number 75'],
 ['when you land on 100 or more','with 100 or more','wedges with 100 or more'],
 ['when you pick another suit than last spin','if you switched suits'],['when you pick the same suit as last spin','if you picked the same suit again'],
 ['on the first spin'],['on the last spin'],['on the last 2 spins'],['on every 2nd spin'],['on every 3rd spin'],
 ['when you nudge','after a nudge'],['when you match twice in a row','if you match twice in a row'],
 ['when you land on the same suit as last spin','on the same suit as last spin'],['when you land on a suit new to this floor','on a suit new to this floor'],
 ['when you land on gold or next to it','within 1 wedge of gold','gold and the wedges next to it'],['once you have enough chips'],['when you land next to a skull','next to a skull','wedges next to a skull'],
 ['while you have no nudges left','if you have no nudges left'],['while you have under half the chips you need'],
 ['when you land opposite a higher number','opposite a higher number','wedges opposite a higher number'],['on the spin after a miss'],
 ['when you land on a chest, cannon or cutlass','with a chest, cannon or cutlass','wedges with a chest, cannon or cutlass'],['on every floor'],
 ['when you land on the number 25','with the number 25','wedges with the number 25'],['when you land within 3 wedges of gold','within 3 wedges of gold','gold and the 3 wedges on each side'],
 ['on every 4th spin'],['until you have enough chips'],['while your chips end in 00'],['before your 2nd match on this floor'],
 ['when the last of the 3 suits comes up','as the last of the 3 suits comes up'],['when a skull spares you'],['on a turn that uses 2 spins'],['with only 1 spin left'],
 ['when you land on the number 50','with the number 50','wedges with the number 50'],['on any spin after the first','after the first spin'],
 ['when you land one suit past your pick (♥→♦→♠→♥)','one suit past your pick (♥→♦→♠→♥)'],['when you nudge off a skull','after nudging off a skull'],
 ['when you open the valve','with the valve open'],['at full pressure'],['on the last step of the contract'],['with crates in the hold'],['with an empty hold'],
 ['when the dealer plays move 1','while the dealer plays move 1'],['when the dealer plays move 2','while the dealer plays move 2'],['when the dealer plays move 3','while the dealer plays move 3'],['when the dealer is out of coins','while the dealer is out of coins']
]
const LAND='when you land '
// What a summary is about, and which of these are a single thing
const topics=['Every spin','Matches','Misses','Gold','Hearts','Diamonds','Spades','Low numbers','The number 75','High numbers','Switching suits','Keeping your suit','The first spin','The last spin','The last 2 spins',
 'Every 2nd spin','Every 3rd spin','Nudging','Match streaks','Repeated suits','New suits','Wedges near gold','Leftover spins','Wedges near skulls','Spins without nudges','Comebacks','Facing a higher number','Spins after a miss',
 'Bonus wedges',,'The number 25','Wedges near gold','Every 4th spin','Unfinished floors','Chips ending in 00','A slow start','Seeing all 3 suits','Escaping a skull','Double turns','A lone last spin','The number 50','Later spins',
 'The suit after yours','Dodging a skull','Opening the valve','Full pressure','The last contract step','A loaded hold','An empty hold','The dealer’s 1st move','The dealer’s 2nd move','The dealer’s 3rd move','A dealer without coins']
const single=new Set([0,3,8,10,11,12,13,15,16,17,26,30,32,35,36,37,39,40,42,43,44,45,46,47,48,49,50,51,52])
// Which of its facts a card is named after
const order=[37,30,40,8,4,5,6,3,28,36,43,18,1,2,42,12,13,14,15,16,32,21,31,7,9,17,19,20,23,26,10,11,27,24,25,34,35,22,33,41,38,39,44,45,46,47,48,49,50,51,52,0]
const per={
 1:'for each earlier spin on this floor',2:'for each match so far this floor',3:'for each spin you have left',6:'for each nudge you have left',7:'for each skull on the wheel',
 8:'for each different suit so far this floor',9:'for each step away from gold',10:'for each relic you own',11:'for each 25% of the needed chips you have',
 13:'for each match so far this floor, max 3',16:'for each red line on your relics',17:'for each floor cleared',18:'for each reroll you have left',
 20:'for each 100 chips above what the last floor needed, max 40',21:'for each nudge you saved last floor',22:'for each spin you saved last floor',
 23:'for each gold hit this run, max 40',24:'for each skull escaped this run',25:'for each nudge used this run, max 40',26:'for each match this run, max 40',
 27:'for each point of pressure',28:'for each crate in the hold',29:'for each coin that the dealer has'
}
// The same as a subject: skulls boost hearts
const units={1:'Past spins',2:'Past matches',3:'Spins left',6:'Nudges left',7:'Skulls',8:'Different suits',9:'Steps from gold',10:'Relics',11:'Collected chips',13:'Past matches',16:'Red lines',17:'Cleared floors',
 18:'Rerolls left',20:'Spare chips',21:'Saved nudges',22:'Saved spins',23:'Gold hits',24:'Escaped skulls',25:'Used nudges',26:'Past matches',27:'Pressure',28:'Crates',29:'The dealer’s coins'}
const source={4:'the number across the wheel',5:'both numbers beside the wedge',12:'the wedge’s own number',14:'the higher number beside the wedge'}
const added={4:'add the opposite number',5:'add both neighbors',12:'add up twice',14:'add the higher neighbor'}
const suits=['gold','hearts','diamonds','spades'],loads=[,['chest','gives 250 chips'],['cannon','adds the opposite number'],['cutlass','doubles a match']]
const fmt=new Intl.NumberFormat('en-US').format
const bits=needs=>facts.map((_,i)=>i).filter(i=>Math.floor(needs/2**i)%2)
const half=n=>n%2?(n>1?Math.floor(n/2):'')+'½':String(n/2)
const plural=(n,word)=>n+' '+word+(n===1?'':'s')
const OPENED=29,OPENS=2**OPENED,LID=28,PEEK=46
const often=n=>n===1?'':n===2?'twice ':n+' times '
// What holds for a whole floor or for the run. A name stands in for {relic}
const moved=(k,n)=>'The dealer can play move '+k+' for '+plural(n,'coin')+' and shows it one spin ahead'
const always={
 4:n=>['Start with '+fmt(n)+' chips','Every floor starts with '+fmt(n)+' chips already won'],
 5:()=>['An extra nudge','You get one more nudge on every floor'],24:()=>['One nudge less','You get one nudge less on every floor'],
 6:()=>['An extra spin','You get one more spin on every floor'],25:()=>['One spin less','You get one spin less on every floor'],
 19:()=>['An extra reroll','You get one more reroll on every floor, to swap a pack'],71:()=>['One reroll less','You get one reroll less on every floor'],
 32:n=>['Floors are easier','You need '+n+'% fewer chips to clear a floor'],64:n=>['Floors are harder','You need '+n+'% more chips to clear a floor'],
 33:()=>['Fewer skulls','Every floor has one skull less on the wheel'],65:()=>['More skulls','Every floor has one skull more on the wheel'],
 34:()=>['Survive a skull','Once per floor, hitting a skull costs you that spin and not the run'],35:()=>['No extra skulls','The skulls that show up once you have enough chips stay away'],
 36:()=>['Nudges become spins','If you run out of spins without enough chips, a nudge that you still have becomes a spin'],37:()=>['Longer nudges','A nudge can move the wheel by one wedge or by two'],
 38:()=>['Nudges pay twice','When you nudge, both wedges pay: the one before the nudge and the one after it'],39:()=>['Two first spins','The first spin of a floor lands twice and the better one counts'],
 40:n=>['Skulls are worth '+fmt(n),'When a relic uses the number of another wedge, a skull there counts as '+fmt(n)],
 47:()=>['Better guarantee','The card that each pack guarantees is one rarity higher'],48:()=>['Better packs sooner','You need 20% fewer chips to be offered a better pack'],
 49:()=>['Bigger packs','Every pack has one card more to pick from'],69:()=>['Smaller packs','Every pack has one card less to pick from'],50:()=>['Take 2 cards','You may keep two cards from the next pack'],
 51:()=>['More rare cards','Epic and Legendary cards show up twice as often in packs'],70:()=>['No more Legendaries','Packs never hold a Legendary card again'],
 52:()=>['More surprises','Surprise bonuses turn up twice as often'],53:()=>['Surprises are spins','A surprise bonus is always a spin, never a nudge or a reroll'],
 54:()=>['A second chance','Once per run, a floor that you lose starts over'],
 55:()=>['Copies {relic}','This card also does every good thing that {relic} does'],56:()=>['{relic} costs nothing','{relic} keeps its good effects and loses its red one'],
 57:()=>['{relic} always works','{relic} works on every spin, whatever it asks for'],72:()=>['{relic} stops working','{relic} does nothing any more'],
 66:()=>['Turns cost 2 spins','Every turn of the wheel uses up two spins'],67:()=>['No suit twice in a row','You can’t pick the suit that you picked on the last spin'],
 73:n=>['A dealer with '+plural(n,'coin'),'The dealer starts with '+plural(n,'coin')+' and pays for each move with them'],
 74:n=>['Move 1 costs '+n,moved(1,n)],75:n=>['Move 2 costs '+n,moved(2,n)],76:n=>['Move 3 costs '+n,moved(3,n)],
 77:n=>[['Biggest move first','The dealer plays move 3 if the coins last for it, or else move 2 or move 1'],['Smallest move first','The dealer plays move 1 if the coins last for it, or else move 2 or move 3'],
  ['Moves in turn','The dealer goes through the moves in turn and skips those that the coins don’t last for'],['Saves up for the end','The dealer waits for the last 3 spins and then plays the highest move that the coins last for']][n],
 97:n=>['Start with '+plural(n,'crate'),'Every floor loads '+plural(n,'crate')+' into the hold as it opens'],
 78:n=>['A contract of '+plural(n,'step'),'The contract has '+plural(n,'step')+' and starts over once you complete it'],
 80:n=>['Numbers move','Every number sits '+plural(n,'wedge')+' further on, the suits stay where they are'],81:()=>['High and low swap','High numbers become low and low numbers become high'],
 82:n=>['Skulls move','The skulls move '+plural(n,'wedge')+' around the wheel on every spin']
}
// What changes the wedges themselves
const wedges={
 41:n=>['are also '+suits[n-3],'count as '+suits[n-3]+' too'],42:n=>['are worth more','are worth at least '+fmt(n)],68:n=>['are worth less','are worth at most '+fmt(n)],
 43:n=>['have a '+loads[n][0],'have a '+loads[n].join(', which ')],44:()=>['come up more often','come up twice as often'],45:()=>['are never hit','can’t come up']
}
const landing={
 1:(n,copy)=>copy?['',copy+(copy.includes('both')?' are':' is')+' added to the wedge’s number']:['are worth '+fmt(n)+' more','the wedge’s number is '+fmt(n)+' higher'],
 2:n=>['raise the multiplier','the payout multiplier is '+half(n)+' higher'],
 3:(n,copy,each)=>['pay '+({2:'double',3:'triple'}[n]??n+' times over'),each?'the spin pays '+plural(n,'extra time'):'the spin pays '+n+' times as much'],
 4:(n,copy)=>copy?['give extra chips','you also win '+copy+' in chips']:['give '+fmt(n)+' chips','you win '+fmt(n)+' extra chips'],
 5:()=>['give a nudge','you get an extra nudge'],6:()=>['give a spin','you get an extra spin'],19:()=>['give a reroll','you get an extra reroll to swap a pack'],
 7:(n,copy,each)=>['raise all numbers','every number on the wheel is '+fmt(n)+' higher '+(each?each+', ':'')+'for the rest of this floor'],30:n=>['lower all numbers','every number on the wheel is '+fmt(n)+' lower for the rest of this floor'],
 8:n=>['boost the next match','your next match pays '+n+' times as much'],9:()=>['add an extra match','your match count goes up by one more'],
 10:()=>['make the next spin safe','the next spin has no skulls'],27:()=>['add a skull','the next spin has one skull more'],
 11:()=>['can count as a match','it counts as a match if that pays more'],29:()=>['do not count as a match','it doesn’t count as a match'],
 12:n=>['can roll further','the wheel moves '+plural(n,'wedge')+' further if that pays more'],
 13:(n,copy,each)=>['grow your chips','the chips you have on this floor grow by '+n+'%'+(each?' '+each+', at most 100%':'')],23:n=>['shrink your chips','the chips you have on this floor shrink by '+n+'%'],
 14:(n,copy,each)=>['pay at least '+fmt(n),each?'you win at least '+fmt(n)+' chips '+each:'you win '+fmt(n)+' chips or more'],15:n=>['round up the payout','the payout is rounded up to the next full '+fmt(n)],
 16:(n,copy,each,back)=>['pay a second wedge','you are also paid for the wedge '+plural(n,'place')+(back?' back':' further on')],
 17:()=>['make all suits new','every suit counts as new to this floor again'],18:()=>['count as 2 spins','it counts as two spins toward every 2nd, 3rd and 4th spin'],
 20:(n,copy)=>copy?['are worth less',copy+(copy.includes('both')?' are':' is')+' taken off the wedge’s number']:['are worth '+fmt(n)+' less','the wedge’s number is '+fmt(n)+' lower'],21:()=>['pay half','the spin pays half'],
 22:(n,copy)=>['cost '+(copy?'':fmt(n)+' ')+'chips','you lose '+(copy?copy+' in':fmt(n))+' chips'],24:()=>['cost a nudge','you lose a nudge'],25:()=>['cost a spin','you lose one more spin'],
 26:()=>['reset your matches','your match count goes back to 0'],28:n=>['have a limit','you win at most '+n+'% of the chips that this floor needs'],
 96:n=>['build up pressure','the pressure rises by '+n],100:n=>['let off pressure','the pressure falls by '+n+' and gives you nothing'],
 97:n=>['load crates','you load '+plural(n,'crate')],101:n=>['lose crates','you lose '+plural(n,'crate')],
 98:n=>['cost the dealer coins','the dealer loses '+plural(n,'coin')],102:n=>['give the dealer coins','the dealer gets '+plural(n,'coin')],
 99:n=>['advance the contract','the contract moves on by '+plural(n,'step')],103:n=>['set the contract back','the contract goes back by '+plural(n,'step')]
}
const verbs={are:'is',have:'has',do:'does',can:'can'}
const agrees=text=>text.replace(/^\w+/,word=>verbs[word]??word+'s')
const lower=text=>text[0].toLowerCase()+text.slice(1),upper=text=>text[0].toUpperCase()+text.slice(1)
// An effect that asks for two things holds for some of the spins that its summary is about
function topic([first,second]){
 if(second===undefined)return topics[first]
 if(first===44||second===44)return 'Some openings'
 return first===1&&second>2&&second<7?['Gold','Heart','Diamond','Spade'][second-3]+' matches':first&&first<7&&first!==3?'Some '+lower(topics[first]):'Some spins'
}
// The moment in words. After a match or a miss a place follows without its verb
function moment(told){
 const [first,...rest]=told.length>1&&told[0]===44?[...told.slice(1),44]:told
 const verb=first===1||first===2
 return [facts[first][0],...rest.map((k,i)=>verb&&!i&&facts[k][0].startsWith(LAND)?facts[k][0].slice(LAND.length):facts[k][1]??facts[k][0])].join(' ')
}
const ways=[0,1,-1]
export function line({needs,counts,does,size}){
 const [way,,,shown,back,...told]=ask(orders.tell,needs,counts,does,size)
 if(!told.length)return null
 const sign=ways[way],floor=told.includes(OPENED),each=per[counts],copy=source[counts]&&often(shown)+source[counts]
 if(floor&&told.length===1&&always[does]){const [head,say]=always[does](shown);return {sign,head,say:(say+'.').split(/(?<=,) /)}}
 if(floor||!told.every(k=>facts[k])||counts&&!each&&!copy&&does!==LID)return null
 const about=topic(told),short=text=>about+' '+(told.length===1&&single.has(told[0])?agrees(text):text)
 if(does===PEEK)return {sign,head:'See the result first',say:[upper(moment(told))+',','you see where the wheel stops before you pick a suit.']}
 if(wedges[does]){
  const [head,say]=wedges[does](shown),named=told[0]===0?'all wedges':told.every(k=>facts[k][2])&&[facts[told[0]][2],...told.slice(1).map(k=>facts[k][1])].join(' ')
  return {sign,head:short(head),say:named?[upper(named)+' '+say+'.']:[upper(moment(told))+',','the wedge '+agrees(say)+'.']}
 }
 if(!landing[does])return null
 const [head,say]=landing[does](shown,copy,each,back)
 return {sign,head:each?units[counts]+(sign<0?' weaken':' boost')+(counts===27?'s ':' ')+lower(about):short(copy&&does===1?added[counts]:head),say:[upper(moment(told))+',',say+(each&&!say.includes(each)?' '+each:'')+'.']}
}
// Whether there are words for an effect at all
export const legible=part=>line(part)!==null
// A playstyle acts on the first relic where a relic acts on the pick before it
export function named(text,other,style){
 const name=other||(style?'your first relic':'the relic before it')
 return text.replace(/^\{relic\}/,upper(name)).replace('{relic}',name)
}
// The rules of one floor speak of it alone, and what they do to a pack holds for the next one
const here=text=>text.replace(/^Every floor /,'This floor ').replace(/ on every floor/,' on this floor').replace(' to clear a floor',' to clear this floor')
 .replace(/^Every pack has/,'The next pack has').replace('that each pack guarantees','that the next pack guarantees').replace(' as often in packs',' as often in the next pack').replace('to be offered a better pack','for a better next pack')
export const lines=(parts,style,floor)=>parts.map(p=>{
 const {sign,head,say}=line(p),told=floor?say.map(here):say
 return {sign,icon:glyphOf(p.does),head:floor?head.replace(/^Floors are/,'This floor is'):head,say:told,text:named(told.join(' '),'',style)}
})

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
// A chance in millionths as a player reads it, and the change that a card brings
export function percent(n){
 const share=Math.abs(n)/1e4
 return n===1e6?'100%':share>=99.5?'99%':share>=10?Math.round(share)+'%':share>=.95?share.toFixed(1).replace('.0','')+'%':share>=.05?share.toFixed(1)+'%':n?'<0.1%':'0%'
}
export const change=n=>Math.abs(n)<500?'0%':(n<0?'−':'+')+percent(n)
