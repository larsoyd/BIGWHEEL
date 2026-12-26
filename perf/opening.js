// Loaded ahead of every probe in a disposable site. It decides where the wheel stops and starts a run
(()=>{
 const $=s=>document.querySelector(s),original=crypto.getRandomValues.bind(crypto),later=setTimeout.bind(window)
 // the first spins of this playstyle pay what is printed on the wheel
 const SEED=14,STYLE='2u_e'
 const dealt=()=>JSON.parse(localStorage.getItem('BigWheel.Neon.3')??'{}').state?.rules>=3
 let draws=[]
 crypto.getRandomValues=a=>{
  if(a instanceof Uint32Array&&a.length===2)a.set([Math.floor((SEED-1)/2**18),(SEED-1)%2**18*2**14])
  else if(!draws.length)original(a)
  else a.set(draws.splice(0,a.length))
  return a
 }
 window.opening={
  // a dealt run draws a second wedge for relics that land twice
  stop(wedge,die=255){draws=dealt()?[wedge,wedge,die]:[wedge,die]},
  get taken(){return !draws.length},
  // goes on with a saved run, or picks a playstyle for a new one. Older versions start at once
  async begin(style=STYLE){
   if($('[data-door=resume]'))return $('[data-door=resume]').click()
   $('[data-door=choose]')?.click()
   const own=()=>$('[data-action="pick-'+style+'"],[data-action^="pick-'+style+'_"]')
   for(let i=0;$('[data-door=start]').disabled&&!own();i++){
    if(i>3000)throw Error('No playstyles to pick from')
    await new Promise(done=>later(done,5))
   }
   if(own()){
    dispatchEvent(new KeyboardEvent('keydown',{key:' '}))
    own().click()
   }
   $('[data-door=start]').click()
  }
 }
})()
