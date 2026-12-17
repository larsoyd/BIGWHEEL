// Floor numbers are local to each stage. Each chart carries its own dial,
// initial reefs (first n), overtime reserves, and marked treasure wedges.
export const charts=[
 {name:'Smuggler’s Bay',goal:4100,n:2,reefs:[5,12,3,9,14],
  values:[750,75,175,50,150,100,125,75,225,50,100,200,75,100,25,150],
  cache:[1,8,14],cannon:[],saber:[]},
 {name:'Cannon Cay',goal:5250,n:2,reefs:[3,11,6,9,14],
  values:[750,150,25,125,75,175,50,225,100,125,50,150,100,75,200,75],
  cache:[4],cannon:[2,8,13],saber:[]},
 {name:'Cutlass Reef',goal:6750,n:2,reefs:[7,13,2,5,10],
  values:[750,100,75,150,50,125,175,75,200,125,75,25,150,100,175,50],
  cache:[11],cannon:[4],saber:[1,6,14]},
 {name:'Gallows Reach',goal:8600,n:3,reefs:[2,6,14,4,9,12],
  values:[750,175,75,150,100,50,125,175,75,125,25,200,150,75,100,125],
  cache:[5,10],cannon:[8],saber:[3,13]},
 {name:'Maelstrom',goal:11000,n:3,reefs:[4,9,13,2,7,11],
  values:[750,75,100,25,150,75,225,100,50,150,175,50,100,75,150,125],
  cache:[1],cannon:[3,8,14],saber:[5,12]},
 {name:'Kraken’s Maw',kraken:true,goal:14500,n:3,reefs:[3,7,12,5,9,14],
  values:[1000,125,75,200,225,50,150,100,75,125,25,175,75,100,150,100],
  cache:[10],cannon:[2,8],saber:[1,6,11,15]}
]
export const treasures=[
 ['coin','Doubloon','Add 100 to the base of every gold or marked slice.'],
 ['chest','Dead Man’s Chest','On your first and last spins, collect 500 extra chips.'],
 ['gun','Broadside','Add the opposite value on every suit match.'],
 ['north','True North','Gold and its two neighbors pay another 2×.'],
 ['helm','Helmsman','Every nudge adds 200 before multipliers.'],
 ['pearl','Kraken Pearl','After the first spin, each new suit pays another 2×.'],
 ['blade','Cutlass','Switch your pick to add 125 before multipliers.'],
 ['anchor','Sea Anchor','Keep your previous pick to collect 300 extra chips.'],
 ['rum','Red Rum','Every miss, including gold, pays another 1.5×.']
]
export const atSea=s=>s.stage===2
export const crossing=s=>!atSea(s)&&s.floor===5
export const finalFloor=s=>atSea(s)&&s.floor===5
export const seaPack=s=>atSea(s)||crossing(s)
export const chartOf=s=>atSea(s)?charts[s.floor]:null
export function markAt(chart,i){
 if(!chart)return ''
 if(chart.cache.includes(i))return 'cache'
 if(chart.cannon.includes(i))return 'cannon'
 if(chart.saber.includes(i))return 'saber'
 return ''
}
export const marksAtSea=[
 ['cache','Chest','+250 chips',1],
 ['cannon','Cannon','Add opposite',2],
 ['saber','Cutlass','2× on match',6]
]
export function plunder(s,i,{hit,changed,nudged,last,face,p,add,mul,extra}){
 const has=id=>s.rel.includes(id)
 const mark=markAt(chartOf(s),i)
 if(mark==='cache')extra('Chest',250,'cache')
 if(mark==='cannon')add('Cannon',face(i+8),'cannon')
 if(mark==='saber'&&hit)mul('Cutlass',2,'saber')
 if(has('coin')&&(mark||!i))add('Doubloon',100,'coin')
 if(has('chest')&&(!s.turn||last))extra('Chest',500,'chest')
 if(has('gun')&&hit)add('Broadside',face(i+8),'gun')
 if(has('north')&&(i<=1||i===15))mul('North',2,'north')
 if(has('helm')&&nudged)add('Helm',200,'helm')
 if(has('pearl')&&s.turn&&p!==3&&!(s.seen&(1<<p)))mul('Pearl',2,'pearl')
 if(has('blade')&&changed)add('Cutlass',125,'blade')
 if(has('anchor')&&s.last===s.boost)extra('Anchor',300,'anchor')
 if(has('rum')&&!hit)mul('Rum',1.5,'rum')
}
