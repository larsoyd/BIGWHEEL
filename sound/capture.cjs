// Run with the project's Electron binary, from the project root. No game hooks.
const {app,BrowserWindow}=require('electron')
const {build}=require('esbuild')
const fs=require('node:fs')
const path=require('node:path')
const {tmpdir}=require('node:os')
const tmp=fs.mkdtempSync(path.join(tmpdir(),'bw-mix-'))
app.setPath('userData',tmp)
const muted=process.argv.includes("--muted")
const soak=process.argv.includes('--soak')
const [root,out]=process.argv.slice(-2).map(p=>path.resolve(p))
fs.mkdirSync(out,{recursive:true})

async function render(){
 const page=path.join(tmp,'index.html')
 fs.writeFileSync(page,`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; media-src data:; connect-src data:"><script src="capture.js"></script>`)
 const main=fs.readFileSync(path.join(root,'src/main.js'),'utf8')
 const legacyLanding=main.includes("sound('land',")
 await build({define:{forceMute:String(muted),legacyLanding:String(legacyLanding)},stdin:{contents:fs.readFileSync(path.join(__dirname,'scenes.js'),'utf8'),resolveDir:root},
  loader:{'.mp3':'dataurl'},bundle:true,outfile:path.join(tmp,'capture.js')})
 const win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true}})
 for(const sea of [false,true])for(const pass of (soak?[0,1,2,3,4,5]:[false,true])){
  await win.loadFile(page)
  const run=s=>win.webContents.executeJavaScript(s)
  const music=soak||pass
  const name=(sea?'blacktide':'neon')+(soak?'-floor'+pass:music?'-music':'-dry')
  const info=await run('captureMix('+sea+','+music+','+(soak?pass:-1)+')')
  fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(info,null,1))
  const fd=fs.openSync(path.join(out,name+'.f32'),'w')
  try{
   for(let i=0;i<info.frames;i+=131072){
    const bytes=await run('readBlock('+i+',131072)')
    fs.writeFileSync(fd,Buffer.from(bytes,'base64'))
   }
  }finally{fs.closeSync(fd)}
  console.log(name,info.frames,'frames, peak compressor reduction',info.reduction,'dB')
 }
 win.destroy()
}
app.whenReady().then(render).then(()=>app.exit(0),err=>{console.error(err);app.exit(1)})
app.on('quit',()=>fs.rmSync(tmp,{recursive:true,force:true}))
