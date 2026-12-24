// Loads modules of the page in Node, bundled as the page gets them but without the pictures
import {build} from 'esbuild'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
export async function bundled(contents){
 const {outputFiles}=await build({stdin:{contents,resolveDir:import.meta.dirname},bundle:true,write:false,format:'esm',target:'es2022',
  loader:{'.bin':'binary','.vert':'text','.frag':'text','.webp':'empty'}})
 // from a file, so that an error shows one line of it and not all
 const dir=mkdtempSync(join(tmpdir(),'bigwheel-')),file=join(dir,'page.mjs')
 try{
  writeFileSync(file,outputFiles[0].text)
  return await import(pathToFileURL(file))
 }finally{rmSync(dir,{recursive:true,force:true})}
}
