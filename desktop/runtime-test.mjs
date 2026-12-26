import assert from 'node:assert/strict'
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises'
import path from 'node:path'
import {tmpdir} from 'node:os'
import policy from './policy.cjs'

const {assetHandler,validateGame,shortcut,origin} = policy
const game = JSON.parse(await readFile(new URL('./game.json',import.meta.url)))
assert.deepEqual(validateGame(game),game)
for (const bad of [{id:'../test'},{width:-1},{height:1.2},{executable:'A/B'},
  {name:'t:est'},{version:'1'},{externalLinks:['file:///etc']},{externalLinks:['https://abc@example.org/']}]) {
  assert.throws(()=>validateGame({...game,...bad}))
}
assert.throws(()=>assetHandler('.',[]),/Missing index/)
for (const item of ['../test','a/../../b','C:/secret','x\\y','a//b','.secret']) {
  assert.throws(()=>assetHandler('.',['index.html',item]),/Invalid asset/)
}
const temp = await mkdtemp(path.join(tmpdir(),'game-host-'))
try {
  await writeFile(path.join(temp,'index.html'),'ready')
  await writeFile(path.join(temp,'wheel mix.mp3'),'clip')
  await writeFile(path.join(temp,'extra.js'),'not in manifest')
  const respond = assetHandler(temp,['index.html','wheel mix.mp3','missing.js'])
  const get = (url,method='GET')=>respond({url,method})
  const page = await get(origin)
  assert.equal(await page.text(),'ready')
  assert.match(page.headers.get('Content-Security-Policy'),/script-src 'self' 'wasm-unsafe-eval';/)
  assert.equal(page.headers.get('X-Content-Type-Options'),'nosniff')
  const audio = await get(origin+'wheel%20mix.mp3?q=2')
  assert.equal(audio.headers.get('Content-Type'),'audio/mpeg')
  assert.equal(await audio.text(),'clip')
  assert.equal((await get(origin,'HEAD')).body,null)
  for (const suffix of ['missing.js','extra.js','..%2Fsecret','%5Cfile','a.mp3']) {
    assert.equal((await get(origin+suffix)).status,404)
  }
  assert.equal((await get(origin+'%zz')).status,400)
  for (const url of ['game://local.attacker/','game://local@other/','https://local/']) {
    assert.equal((await get(url)).status,403)
  }
  assert.equal((await get(origin,'POST')).status,405)
  assert.equal((await get(origin+'keep','POST')).status,405)
  let kept = 0
  const keeps = assetHandler(temp,['index.html'],()=>{kept++})
  assert.equal((await keeps({url:origin+'keep',method:'POST'})).status,204)
  for (const [url,method] of [['keep','GET'],['keep?x','POST'],['','POST'],['keep/','POST']]) await keeps({url:origin+url,method})
  assert.equal(kept,1)
} finally {
  await rm(temp,{recursive:true,force:true})
}
const key = (key,props={})=>shortcut({type:'keyDown',key,...props})
assert.equal(key('F11'),'fullscreen')
assert.equal(key('Enter',{alt:true}),'fullscreen')
assert.equal(key('Enter'),undefined)
assert.equal(key('F11',{isAutoRepeat:true}),undefined)
assert.equal(key('Q',{control:true}),'quit')
assert.equal(key('q',{meta:true}),'quit')
assert.equal(key('q'),undefined)
console.log('Desktop manifest, local assets, content policy and shortcuts passed')
