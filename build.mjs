import {build} from 'esbuild'
import {readFileSync as read, writeFileSync as write,copyFileSync,mkdirSync} from 'node:fs'
const dest=process.argv[2]||'output',hosted=process.argv.includes('--site')
mkdirSync(dest,{recursive:true})
const media=hosted?'file':'dataurl'
const js=await build({entryPoints:['src/main.js'],bundle:true,format:'iife',minify:true,write:hosted,assetNames:'[name]-[hash]',outfile:dest+'/game.js',loader:{'.bin':'binary','.vert':'text','.frag':'text','.webp':media,'.mp3':media},target:'es2022'})
const uri=(file,type)=>{
 if(!hosted)return 'data:'+type+';base64,'+read(file).toString('base64')
 const name=file.split('/').pop()
 copyFileSync(file,dest+'/'+name)
 return './'+name
}
const font=(name,w)=>uri('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+w+'-normal.woff2','font/woff2')
const style=read('src/ui.css','utf8').replace('SKYART',uri('art/promenade.webp','image/webp')).replace('BARLOW',font('barlow',700)).replace('CONDENSED',font('barlow-condensed',700)).replace('ANTON',font('anton',400))
const skins=read('src/deco.css','utf8').replace(/SKIN_([a-z0-9]+)/g,(_,name)=>uri('art/'+name+'.webp','image/webp'))
let html=read('src/index.html','utf8').replace('STYLES',()=>style+'\n'+skins+'\n'+read('src/lobby.css','utf8')).replace('<script>@@APP@@</script>',()=>hosted?'<script defer src="./game.js"></script>':'<script>'+js.outputFiles[0].text.replaceAll('</script>','<\\/script>')+'</script>')
const lic=['three','@fontsource/anton','@fontsource/barlow','@fontsource/barlow-condensed'].map(id=>read('node_modules/'+id+'/LICENSE','utf8')).join('\n')
write(dest+'/index.html',html+'\n<!--\n'+lic.replaceAll('--','==')+'\n-->')
