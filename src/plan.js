// Describe triggers, not card names. The same model can have different rules each run.
import {known,sheet} from './dealt.js'
const has=(p,n)=>Math.floor(p.needs/2**n)%2===1
const suits=['hearts','diamonds','spades']
const cap=t=>t[0].toUpperCase()+t.slice(1)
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
const entries=ids=>ids.flatMap(id=>{
 const c=known(id)
 return c.parts.map((p,i)=>({...p,...c.lines[i],id}))
})
function active(ids){
 const all=entries(ids),off=new Set(),free=new Set()
 for(const p of all.slice().reverse()){
  if(off.has(p.id))continue
  const at=ids.indexOf(p.id),target=ids[at?at-1:1]
  if(p.does===72)off.add(target)
  if(p.does===56)free.add(target)
 }
 return all.filter(p=>!off.has(p.id)&&!(p.sign<0&&free.has(p.id)))
}
const overlap=(a,b)=>[17,10,11,36,18,4,5,6,7,8,9,12,13,14,15,16,32,1,2,3,27,28].find(n=>has(a,n)&&has(b,n))
const benefits=list=>list.filter(p=>p.sign>0)
const priority=p=>p.does===47?5:p.does===13?4:p.counts===26||has(p,17)||has(p,10)||has(p,11)?3:p.needs===2**29?1:2
const best=list=>list.slice().sort((a,b)=>priority(b)-priority(a))[0]
export function role(id){
 const p=best(benefits(entries([id])))
 return p?focus(p):'Change the wheel'
}
function tactic(p){
 if(p.needs===2**29&&p.does===39)return 'Your first spin gets two tries. You keep the better result.'
 if(p.does===4&&p.counts===26&&p.needs===2**12)return 'Each match you make builds up the opening bonus on future floors.'
 if(p.does===13&&p.needs===2**7)return 'Aim for 50 or less once you have chips in the bank.'
 if(p.does===13&&p.needs===2**1)return 'Build a bank first. Matches then earn more as your bank grows.'
 if(p.does===13&&p.needs===2**2)return 'Even a miss pays extra once you have chips in the bank.'
 if(p.does===13&&p.needs===2**2+2**35)return 'Early misses grow your bank until you make your second match.'
 if(p.does===1&&p.needs===2**17+2&&!p.counts)return 'Use a nudge to turn a miss into a match for extra chips.'
 if(p.does===15&&p.needs===2**26)return 'Look across the wheel. Land opposite a higher number to round up your payout.'
 if(p.does===47)return 'You get better relic choices after clearing a floor.'
 if(p.does===41&&p.needs===2**7&&p.size>=4&&p.size<=6)return 'Pick '+suits[p.size-4]+' to match wedges worth 50 or less too.'
 return p.text+'.'
}
export function plan(s){
 const all=active(s.cards),good=benefits(all)
 const low=good.find(p=>p.does===13&&p.needs===128)
 const suit=good.find(p=>p.does===13&&[16,32,64].includes(p.needs))
 const paired=good.find(p=>good.some(q=>q.id!==p.id&&overlap(p,q)))
 const main=paired??best(good)
 if(!main)return ''
 let title=focus(main),tip=tactic(main)
 if(low&&suit){
  const name=suits[Math.log2(suit.needs)-4]
  title=cap(name)+' & low numbers'
  tip='Look for a '+name.slice(0,-1)+' worth 50 or less. Both bonuses grow your bank. The more chips you have, the more they add.'
 }else if(paired){
  const partner=good.find(q=>q.id!==paired.id&&overlap(paired,q))
  tip=tactic(paired)+' '+tactic(partner)
 }else{
  const second=best(good.filter(p=>p!==main&&p.id!==main.id))
  if(second)tip+=' '+tactic(second)
 }
 const risk=all.find(p=>p.does===28&&has(p,17)&&good.some(q=>has(q,17)))??all.find(p=>p.sign<0)
 let next=''
 if(s.phase==='ready'){
  const open=sheet(s).suits.map((v,i)=>({...v,i})).filter(v=>v.open)
  const top=open.filter(v=>v.pays===Math.max(...open.map(o=>o.pays)))
  if(top.length===1&&open.length>1)next='<span><b>Best average this spin</b> '+cap(suits[top[0].i])+'</span>'
 }
 return '<div class="runPlan"><div><b>Your build</b> '+title+'</div><div>'+tip+'</div><div>'+(risk?'<span><b>Watch out</b> '+(risk.does===28&&risk.needs===2**17?'Even a big win is capped if you nudge.':risk.text+'.')+'</span>':'')+next+'</div></div>'
}
export function previewPlan(s,id){
 const list=active([...s.cards,id]),own=list.filter(p=>p.id===id),good=benefits(own)
 const other=benefits(list.filter(p=>p.id!==id))
 const lead=best(good)
 if(!lead)return ''
 const risk=own.find(p=>p.sign<0),partner=other.find(q=>overlap(lead,q))
 const previous=known(s.cards.at(-1))
 const relation={55:'Copies the bonuses of ',56:'Removes the cost of ',57:'Makes every spin trigger ',72:'Disables '}
 const link=own.find(p=>relation[p.does])
 const fit=link&&link!==lead?relation[link.does]+previous.name+'.':partner?known(partner.id).name+' · '+(partner.needs===128&&partner.does===13?'Those low numbers also grow your bank.':tactic(partner)):good.length>1?tactic(good.find(p=>p!==lead)):''
 return '<div class="offerPlan"><b>'+focus(lead)+'</b>'+tactic(lead)+(fit?'<div>'+fit+'</div>':'')+(risk&&risk!==link?'<div class="risk">'+risk.text+'.</div>':'')+'</div>'
}
