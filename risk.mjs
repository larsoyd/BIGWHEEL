import * as g from './src/run.js'
const N=Number(process.argv[2]||10000)
const priority='pearl rum north gun chest blade helm anchor coin scarab oracle slide magnet gravity double elixir extra drum echo end small moon rise blue top sand velvet seven key hunt purple hot wild vip change twin switch storm replay rainbow clover cherry loop eclipse house'.split(' ')
// Greed plays all spins. Cash banks immediately. Reserve holds nudges for large gains.
// Push only risks overtime with a spare nudge. Casual takes the first relic.
for(const ai of ['greed','cash','reserve','push','casual']){
 let seed=673,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),floors=Array(12).fill(0),bust=0,escape=0,offers=0,epic=0,turns=0
 for(let i=0;i<N;i++){
  const s=g.newRun()
  for(let k=0;k<140;k++){
   if(s.phase==='lost'){bust+=Number(!!s.prev.skull);break}
   if(g.secured(s)&&(ai==='reserve'||ai==='cash'||ai==='push'&&(!s.nudges||s.floor===5||g.guarantee(s)>=2)))g.cashOut(s)
   if(['clear','passage','won'].includes(s.phase)){
    floors[s.floor+(s.stage===2?6:0)]++
    if(s.phase==='won')break
    g.draft(s,rand)
    const item=ai==='casual'?s.choices[0]:priority.find(id=>s.choices.includes(id))
    offers++;epic+=Number(g.rarity(item)>=2);g.pick(s,item)
   }
   s.boost=ai==='casual'?0:s.rel.includes('change')||s.rel.includes('switch')?(s.boost+1)%3:s.rel.includes('velvet')?0:1
   g.earn(s,Math.floor(rand()*16),false,Math.floor(rand()*256));turns++
   if(g.canNudge(s)){
    const t=[g.preview(s,1),g.preview(s,-1)].filter(q=>q.valid).sort((a,b)=>b.delta-a.delta)[0]
    if(!t)continue
    if(s.phase==='escape')escape++
    if(s.phase!=='ready'||(['reserve','push'].includes(ai)?(t.bank>=g.targetFor(s)||t.delta>=300||s.left<s.nudges):ai==='casual'||t.bank>=g.targetFor(s)||t.delta>=(s.left<s.nudges?1:115)))g.earn(s,t.i,true)
   }
  }
 }
 console.log(ai, floors.map(n=>Math.round(n/N*1000)/10).join(' '),'skulls',bust,'saved',escape,'epic picks',Math.round(100*epic/offers),'spins',Math.round(turns/N*10)/10)
}
