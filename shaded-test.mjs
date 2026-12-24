// The slots paint the shadow and glow of their icons themselves, and look like every other icon
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {bundled} from './bundled.mjs'
const {room,looks}=await bundled("export {room,looks} from './src/shaded.js'")
const css=['ui','deco','cards','blacktide'].map(name=>readFileSync(new URL('src/'+name+'.css',import.meta.url),'utf8')).join('\n').replace(/\/\*.*?\*\//gs,'')
const rules=[...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([,on,body])=>({on:on.trim(),body}))
const rule=on=>rules.findLast(r=>r.on===on)?.body??''

const drop=/drop-shadow\(0 ([.\d]+)(?:em)? ([.\d]+)em #([0-9a-f]{6})([0-9a-f]{2})\)/g
const want=[...rule('canvas.art').matchAll(drop)].map(([,down,spread,ink,alpha])=>({down:+down,spread:+spread,ink:'#'+ink,alpha:parseInt(alpha,16)/255}))
assert.equal(want.length,2,'an icon has a shadow and a glow')
assert.deepEqual(looks,want,'the painter uses the same ones')

const slot=rule('.slot.have .art')
assert.match(slot,/filter:none/,'no live filter on a moving icon')
const em=name=>+slot.match(new RegExp('(?:^|;)'+name+':(-?[.\\d]+)em'))?.[1]
assert.equal(em('width'),room);assert.equal(em('height'),room)
assert(Math.abs(em('margin')+(room-1)/2)<1e-9,'the icon keeps its size and its place')
const [shadow,glow]=want,edge=.015+(room-1)/2
assert(edge>=1.6*glow.spread&&edge>=shadow.down+2*shadow.spread,'both fit into the picture')

for(const {on,body} of rules.filter(r=>/\.slot[^,]*\.proc/.test(r.on)&&r.on!=='.slot.proc'))assert.match(body,/#0009158a/,on+' keeps the shadow of the slot')
assert.doesNotMatch(rule('.slot.have.grade'),/gradient/,'the glow follows the icon, the slot has no fake one')
console.log('Icons in the slots carry the shadow and glow of all icons without a filter')
