import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {REPORT,digest,voyage} from './plays.mjs'
// plays.json holds what the proved program reported, so this needs no proof tools
const {parts,digests}=JSON.parse(readFileSync(new URL('plays.json',import.meta.url)))
const part=process.argv[2],size=digests.length/parts
assert.ok(Number.isInteger(size)&&size>0,'plays.json is not in whole parts')
const wrong=[]
let moves=0
for(let i=part===undefined?0:part*size;i<(part===undefined?digests.length:(+part+1)*size);i++){
 const {states}=voyage(i)
 moves+=states.length/REPORT
 if(digest(states)!==digests[i])wrong.push(i)
}
assert.deepEqual(wrong,[],'voyages that no longer follow the proved rules, see verified/compare.mjs')
console.log('The game follows the proved rules in '+moves+' moves.')
