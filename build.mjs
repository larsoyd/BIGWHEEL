import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs'
const dest=process.argv[2]||'output',hosted=process.argv.includes('--site')
mkdirSync(dest,{recursive:true})
const media=hosted?'file':'dataurl'
// Route only third-party random calls to a scoped binding. The gameplay
// and legacy audio/FX modules are bundled exactly as before.
const scopedRandom={name:'visual-random',setup(api){
 api.onLoad({filter:/node_modules[\\/](three|three\.quarks|quarks\.core|postprocessing)[\\/].*\.js$/},({path})=>{
  const source=read(path,'utf8')
  if(!source.includes('Math.random()'))return
  return {contents:"import {cosmeticRandom} from "+JSON.stringify(import.meta.dirname+'/src/visualRandom.js')+";\n"+source.replaceAll('Math.random()','cosmeticRandom()')}
 })
}}
const js=await build({plugins:[scopedRandom],metafile:true,entryPoints:['src/main.js'],bundle:true,format:'iife',minify:true,write:hosted,assetNames:'[name]-[hash]',outfile:dest+'/game.js',loader:{'.bin':'binary','.vert':'text','.frag':'text','.webp':media,'.mp3':media},target:'es2022'})
const uri=(file,type)=>{
 if(!hosted)return 'data:'+type+';base64,'+read(file).toString('base64')
 const name=file.split('/').pop()
 copyFileSync(file,dest+'/'+name)
 return './'+name
}
const font=(name,w)=>uri('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+w+'-normal.woff2','font/woff2')
const style=read('src/ui.css','utf8').replace('SKYART',uri('art/promenade.webp','image/webp')).replace('BARLOW',font('barlow',700)).replaceAll('CONDENSED',font('barlow-condensed',700)).replace('READING',font('barlow-condensed',500)).replace('ANTON',font('anton',400))
const skins=(read('src/deco.css','utf8')+'\n'+read('src/blacktide.css','utf8')).replace(/SKIN_([a-z0-9]+)/g,(_,name)=>uri('art/'+name+'.webp','image/webp'))
let html=read('src/index.html','utf8').replace('STYLES',()=>style+'\n'+skins+'\n'+read('src/lobby.css','utf8')+'\n'+read('src/cards.css','utf8')+'\n'+read('src/ways.css','utf8')).replace('<script>@@APP@@</script>',()=>hosted?'<script defer src="./game.js"></script>':'<script>'+js.outputFiles[0].text.replaceAll('</script>','<\\/script>')+'</script>')
const deps=Object.keys(js.metafile.inputs)
if(deps.filter(p=>p.endsWith('/three/build/three.core.js')).length!==1)throw Error('Expected one Three runtime')
if(process.env.BW_META)write(process.env.BW_META,JSON.stringify(js.metafile,null,1))
const lic=['three','three.quarks','quarks.core','matter-js','postprocessing','@fontsource/anton','@fontsource/barlow','@fontsource/barlow-condensed'].map(id=>id+'\n'+read('node_modules/'+id+(id==='postprocessing'?'/LICENSE.md':'/LICENSE'),'utf8')).concat('bob\n'+read('forge/bob/LICENSE','utf8')).join('\n')
write(dest+'/index.html',html+'\n<!--\n'+lic.replaceAll('--','==')+'\n-->')
