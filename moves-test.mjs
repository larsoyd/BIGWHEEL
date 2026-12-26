// Nothing in the source changes the page unless it is settled how the change is shown
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {places,torn,unsettled} from './perf/flow/moves.mjs'
const source=Object.fromEntries(readdirSync('src').filter(name=>name.endsWith('.js')).map(name=>[name,readFileSync('src/'+name,'utf8')])),register=readFileSync('perf/flow/moves.txt','utf8')
assert.deepEqual(unsettled(source,register),[])
// each kind of change is found, whatever it is written on
const found={"if(a(b))$('x').hidden=!c":"$('x').hidden=","for(const n of all(1))n.remove()":'n.remove(',"node.style.opacity=.5":'node.style.opacity=',"row.children[i-1].innerHTML+=a":'row.children[i-1].innerHTML+=',"x.classList.toggle('on',y)":"x.classList.toggle('on'","a?.style.setProperty('--z',1)":"a?.style.setProperty('--z'",
 "p.replaceChildren(...q)":'p.replaceChildren(',"el.animate([],1)":'el.animate(',"game.dataset.page=name":'game.dataset.page=',"mesh.visible=on":'mesh.visible=',"setTimeout(go,3)":'setTimeout('}
for(const [line,place] of Object.entries(found))assert.deepEqual(places(line),[place],line)
for(const line of ["if(a.hidden===b)c()","// n.remove()","import {a} from './b.js'","const x=node.hidden","flow.after(a,b)","if(n.className=='x')y()"])assert.deepEqual(places(line),[],line)
// a new change, one more of a known kind, one that went and a cut that gives no reason
const planted=(name,more)=>unsettled({...source,[name]:source[name]+more},register)
assert.deepEqual(planted('hud.js',"\n$('x').hidden=true"),["unsettled hud.js $('x').hidden= x1 settled=0"]);assert.equal(planted('main.js',"\n $('modal').hidden=true").length,1)
assert.deepEqual(unsettled({...source,'tokens.js':''},register).map(line=>line.split(' ')[0]),['gone','gone','gone'])
for(const line of ['cut     a.hidden=','cut     a.hidden= · it looks fine','moved   a.hidden='])assert.match(unsettled({'x.js':'a.hidden=1'},'# x.js\n'+line)[0],/^unclear x\.js/)
assert.deepEqual(unsettled({'x.js':'a.hidden=1'},'# x.js\ncut     a.hidden= · the graphics card is gone'),[])
// What a style still shows for a while after it was hidden keeps its place until it is gone
const sheet=readdirSync('src').filter(name=>name.endsWith('.css')).map(name=>readFileSync('src/'+name,'utf8')).join('\n')
assert.deepEqual(torn(sheet),[]);assert.deepEqual(torn(sheet+'\n@media(width>9px){#secret:not([hidden]){top:0}}'),['#secret top'])
assert.deepEqual(torn('#a,.b #c{transition:opacity 1s,display 1s allow-discrete} #c:not([hidden]){color:red;display:grid;left:1em;width:2em} #d:not([hidden]){top:0}'),['#c left','#c width'])
assert.deepEqual(torn('#a{transition:display 1s allow-discrete} /* #a:not([hidden]) */ #b{top:0}'),[])
const ways=register.split('\n').filter(line=>line&&!line.startsWith('#')).map(line=>line.split(' ')[0]),count=way=>ways.filter(own=>own===way).length
console.log('[moves] places='+ways.length+' engine='+count('engine')+' browser='+count('browser')+' cuts='+count('cut')+' ok')
