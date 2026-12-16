// Included only in the isolated native smoke-test build.
;(async()=>{
  try {
    await document.fonts.ready
    const stored = localStorage.getItem('desktop-test')==='first'
    localStorage.setItem('desktop-test','first')
    const bytes = await (await fetch('./BUTTON_AUDIO')).arrayBuffer()
    const ctx = new OfflineAudioContext(2,44100,44100)
    const clip = await ctx.decodeAudioData(bytes)
    console.log('PROBE '+JSON.stringify({
      loaded:location.protocol==='game:' && !!document.querySelector('.billboard .launch') && !!document.querySelector('#wheel canvas, #wheel img'),
      sandbox:typeof require==='undefined' && typeof process==='undefined',
      fonts:document.fonts.check('24px Head') && document.fonts.check('20px Tall'),
      sound:clip.duration>0,stored
    }))
  }catch(error){console.log('PROBE '+JSON.stringify({error:error.message}))}
})()
