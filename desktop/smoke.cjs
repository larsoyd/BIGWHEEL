// Test entry point only, never staged by the pack or play commands.
const {app} = require('electron')
app.setPath('appData',process.env.BW_TEST_DATA)
const timeout = setTimeout(()=>{console.error('No result from game');app.exit(1)},40000)
app.on('browser-window-created',(_,win)=>{
  const contents = win.webContents
  contents.on('render-process-gone',(_event,details)=>{console.error(details.reason);app.exit(1)})
  contents.on('console-message',details=>{
    const text = details.message
    if (details.level==='error') console.error(text)
    if (!text?.startsWith('PROBE ')) return
    const result = JSON.parse(text.slice(6))
    console.log(process.env.BW_TEST_PASS,result)
    clearTimeout(timeout)
    const ok = result.loaded && result.sandbox && result.sound && result.fonts &&
      result.stored===(process.env.BW_TEST_PASS==='read')
    if (!ok) app.exit(1)
    else win.close()
  })
})
require('./main.cjs')
