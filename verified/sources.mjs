import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
const here=new URL('.',import.meta.url).pathname
// Each crate by its folder, in the order that they are built
export const crates=[['wheel','src'],['loot','loot/src'],['tell','tell/src'],['recipe','recipe/src'],['form','form/src'],['call','call/src'],['draws','draws/src'],['desk','desk/src'],['vault','vault/src'],['door','loot/door']]
// What moves on the page and when
export const flows=[['flow','flow/src'],['timing','flow/door']]
// What measures a page, which only its tests load
export const measures=[['look','look/src'],['sight','look/door']]
// What goes back in a recorded run, which the page never loads
export const histories=[['past','past/src'],['rewind','past/door']]
// What prices whole voyages, for tools and tests
export const labs=[['wheel','src'],['loot','loot/src'],['lab','lab/door']]
export const files=folder=>readdirSync(here+folder).filter(name=>/\.r[ts]$/.test(name)).sort().map(name=>[name,readFileSync(here+folder+'/'+name,'utf8')])
// Names the sources that a build was made from
export function mark(list=crates){
 const hash=createHash('sha256')
 for(const [,folder] of list)for(const [name,text] of files(folder))hash.update(folder+'/'+name+'\n'+text)
 return hash.digest('hex').slice(0,16)
}
const clause=/^\s*(?:requires|ensures|ghost)\b[^{\n]*\{/m
// Contracts and ghosts are for the proof checker, plain Rust is what remains without them
export function plain(text){
 for(let found;(found=clause.exec(text));){
  let depth=0,end=found.index+found[0].length-1
  do depth+=(text[end]==='{')-(text[end]==='}');while(depth&&++end)
  text=text.slice(0,found.index)+text.slice(end+1).replace(/^[,;]/,'')
 }
 return text.replace(/#!\[(?:targets\([^)]*\)|total)\]/g,'').replace(/#\[derive\(Drop\)\]\n/g,'')
}
