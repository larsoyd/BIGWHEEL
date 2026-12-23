import {newRun,earn,preview,canNudge,goals,pick,draft} from './src/run.js'
// Each part takes up the one random stream where the part before it stops
const parts=[['casual',12345678],['casual',1554985150],['strategic',660372783],['strategic',715556991]]
const N=10000,priority='scarab oracle slide magnet gravity double elixir house extra drum echo end small moon rise blue top sand velvet seven key hunt purple hot wild vip change twin switch storm replay rainbow clover cherry loop eclipse'.split(' ')
function play([strategy,seed]){
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const survived=goals.map(()=>0)
 for(let run=0;run<N;run++){
  const s=newRun()
  s.style=run%4
  for(let n=0;n<60;n++){
   if(s.phase==='clear'||s.phase==='passage'){
    survived[s.floor]++
    if(s.phase==='passage')break
    draft(s,rand)
    const choices=[...s.choices].sort((a,b)=>priority.indexOf(a)-priority.indexOf(b))
    pick(s,strategy==='casual'?s.choices[0]:choices[0])
   }
   if(s.phase==='lost')break
   if(strategy==='strategic'){
    s.boost=s.rel.includes('velvet')?0:s.rel.includes('blue')?1:s.rel.includes('change')?(s.boost+1)%3:1
   }
   earn(s,Math.floor(rand()*16))
   if(canNudge(s)){
    const d=preview(s,1).delta>preview(s,-1).delta?1:-1,t=preview(s,d)
    if(s.phase==='escape'||t.valid&&(t.bank>=goals[s.floor]||t.delta>=(strategy==='casual'?1:s.left<s.nudges?1:115)))earn(s,t.i,true)
   }
   if(n===59)throw Error('stuck')
  }
 }
 console.log(strategy,survived.join(' '),'of',N,'next seed',seed)
}
const part=process.argv[2]
for(const p of part===undefined?parts:[parts[part]])play(p)
