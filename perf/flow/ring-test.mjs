// The reader of landings tells every wedge of the printed wheel from its picture alone
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {nums} from '../../src/run.js'
import {step} from '../../src/motion.js'
import {PLATES,ring,sight,turned} from './ring.mjs'
const plate=await loadImage('art/rotor.webp'),size=950
function shown(place){
 const canvas=createCanvas(size,size),c=canvas.getContext('2d')
 c.fillStyle='#241040';c.fillRect(0,0,size,size)
 c.translate(size/2,size/2);c.rotate(-place*step);c.drawImage(plate,-size/2,-size/2,size,size)
 return ring(canvas,PLATES)
}
const still=shown(0)
let least=1
for(let i=0;i<16;i++){
 const now=shown(i),{at,lead}=sight(now,nums),{far,sure}=turned(still,now)
 assert.equal(at,i,'the numbers read '+at+' at '+i);assert(lead>.1&&sure>.1)
 assert(Math.abs((far-i+24)%16-8)<.01,'the angle reads '+far+' at '+i);least=Math.min(least,lead,sure)
 // with some numbers under skulls it still knows
 assert.equal(sight(now,nums,[2,7,11]).at,i);assert(Math.abs((turned(still,now,[2,7,11]).far-i+24)%16-8)<.01)
}
assert(Math.abs(turned(still,shown(5.2)).far-5.2)<.01,'a wheel that stands askew')
// a wheel whose numbers are printed one wedge on is not taken for the right one
assert.notEqual(sight(shown(4),nums.map((_,i)=>nums[(i+1)%16])).at,4)
console.log('[ring] least='+least.toFixed(2)+' ok')
