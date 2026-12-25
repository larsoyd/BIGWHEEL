// Describe triggers, not card names. The same model can have different rules each run.
import {known} from './dealt.js'
const has=(p,n)=>Math.floor(p.needs/2**n)%2===1
const suits=['hearts','diamonds','spades']
const roles={5:'Earn nudges',6:'Earn extra spins',7:'Raise wheel values',8:'Charge your next match',9:'Build up matches',10:'Put skulls to sleep',11:'Get more matches',12:'Move to a better wedge',13:'Grow your bank',14:'Protect low payouts',15:'Round up payouts',16:'Score a second wedge',17:'Reset suit bonuses',18:'Speed up timed bonuses',19:'Earn rerolls',32:'Lower the target',33:'Remove a skull',34:'Survive a skull',35:'Keep skulls off the wheel',36:'Trade nudges for spins',37:'Reach farther with nudges',38:'Keep both payouts',39:'Get a second opening roll',40:'Give skulls a value',41:'Add a suit to wedges',42:'Raise low wedges',43:'Add treasure',44:'Change the odds',45:'Remove wedges',46:'See the next landing',47:'Get rarer offers',48:'Earn better packs sooner',49:'Get more choices',50:'Take two relics',51:'Find rarer cards',52:'Find hidden bonuses',53:'Turn bonuses into spins',54:'Retry a lost floor',55:'Copy bonuses',56:'Cancel a downside',57:'Trigger on every spin'}
function focus(p){
 const suit=suits.find((_,i)=>has(p,i+4))
 if(p.counts===26&&has(p,12))return 'Build a bigger opening bonus'
 if(p.does===41&&p.size>=4&&p.size<=6)return 'Match more '+suits[p.size-4]
 if(has(p,17))return 'Make nudges pay'
 if(has(p,10))return 'Switch suits'
 if(has(p,11))return 'Repeat a suit'
 if(has(p,36))return 'Collect all three suits'
 if(has(p,18))return 'Chain matches'
 if(has(p,2))return 'Earn chips on misses'
 if(has(p,12))return 'Boost the first spin'
 if(has(p,13)||has(p,15))return 'Finish strong'
 if(suit)return 'Reward '+suit
 if(has(p,7)||has(p,30)||has(p,40))return 'Boost low numbers'
 if(has(p,1))return 'Boost matches'
 if(p.counts===6)return 'Save nudges'
 return roles[p.does]??([2,3].includes(p.does)?'Multiply payouts':'Earn bonus chips')
}
const priority=p=>p.does===47?5:p.does===13?4:p.counts===26||has(p,17)||has(p,10)||has(p,11)?3:p.needs===2**29?1:2
const best=list=>list.slice().sort((a,b)=>priority(b)-priority(a))[0]
export function role(id){
 const {parts,lines}=known(id),p=best(parts.filter((_,i)=>lines[i].sign>0))
 return p?focus(p):'Change the wheel'
}
