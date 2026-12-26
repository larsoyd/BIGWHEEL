import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {files} from '../verified/sources.mjs'
const here=new URL('.',import.meta.url).pathname
// The proved crate that says what a recipe may be
export const crate='recipe'
// Names the sources that a build was made from
export function mark(){
 const hash=createHash('sha256'),add=(name,text)=>hash.update(name+'\n'+text)
 for(const folder of ['bob','src','.'])for(const name of readdirSync(here+folder).sort())if(/\.(r[ts]|py)$/.test(name))add(folder+'/'+name,readFileSync(here+folder+'/'+name,'utf8'))
 for(const [name,text] of files(crate+'/src'))add(crate+'/'+name,text)
 return hash.digest('hex').slice(0,16)
}
