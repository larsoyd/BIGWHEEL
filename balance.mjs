import {newRun,evaluate,earn,preview,canNudge,goals,pick,draft,wrap,nums,gifts} from './src/run.js'
let seed=12345678,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const N=4000
for(let st=0;st<=4;st++){
 const won=goals.map(()=>0)
 for(let j=0;j<N;j++){
 let s=newRun();s.style=st%4
 for(let n=0;n<50;n++){
 if(s.phase==='clear'||s.phase==='passage'){
 won[s.floor]++
 if(s.phase==='passage')break
 draft(s,rand)
 let priority='scarab oracle slide magnet gravity double elixir house extra drum echo end small moon rise blue top sand velvet seven key hunt purple hot wild vip change twin switch storm replay rainbow clover cherry loop eclipse'.split(' ')
 let choices=[...s.choices].sort((a,b)=>priority.indexOf(a)-priority.indexOf(b))
 pick(s,choices[0])
 if(st===4)s.style=s.rel.includes('echo')?2:1
 }
 if(s.phase==='lost')break
 s.boost=(s.style===3||s.rel.includes('change')||s.rel.includes('switch'))?(s.boost+1)%3:s.rel.includes('velvet')?0:s.rel.includes('blue')?1:1
 earn(s,Math.floor(rand()*16),false,Math.floor(rand()*256))
 if(canNudge(s)){
 let d=preview(s,1).delta>preview(s,-1).delta?1:-1,t=preview(s,d)
 if(s.phase==='escape'||t.valid&&(t.bank>=goals[s.floor]||t.delta>=(s.left<s.nudges?1:115)))earn(s,t.i,true)
 }
 }
 }
 console.log(st,won.map(v=>Math.round(v/N*1000)/10))
}
